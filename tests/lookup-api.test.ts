import { describe, expect, it, vi } from 'vitest';
import { fetchLookup, parseLookup } from '@/lib/lookup-api';

const UNREACHABLE = { kind: 'unreachable' };
const pod = {
  name: 'alice',
  owner: 'alice-gh',
  status: 'live',
  records: { '@': { CNAME: 'alice.github.io' } },
  claimedAt: '2026-11-15T10:00:00.000Z',
  lastScan: { at: '2026-11-16T10:00:00.000Z', clean: true },
  history: [{ action: 'claimed', at: '2026-11-15T10:00:00.000Z', by: 'alice-gh' }],
  verification: [{ name: '_vercel.podu.dev', value: 'vc-domain-verify=alice.podu.dev,abc' }],
};

describe('parseLookup', () => {
  it('reads a found pod', () => {
    expect(parseLookup(200, { name: 'alice', pod })).toEqual({ kind: 'pod', name: 'alice', pod });
  });

  it('reads the owner provider when the dashboard sends it, and a pod without it (an older dashboard)', () => {
    for (const ownerProvider of ['github', 'gitlab', 'google']) {
      const p = { ...pod, ownerProvider };
      expect(parseLookup(200, { name: 'alice', pod: p })).toEqual({ kind: 'pod', name: 'alice', pod: p });
    }
  });

  it('reads a pod with no scan, no history and no verification', () => {
    const p = { ...pod, status: 'setting-up', lastScan: null, history: [], verification: [] };
    expect(parseLookup(200, { name: 'alice', pod: p })).toEqual({ kind: 'pod', name: 'alice', pod: p });
  });

  it('reads a checker answer', () => {
    expect(parseLookup(200, { name: 'bob', check: { status: 'free' } })).toEqual({ kind: 'check', name: 'bob', check: { status: 'free' } });
    expect(parseLookup(200, { name: 'admin', check: { status: 'reserved', message: 'Reserved.' } })).toEqual({
      kind: 'check',
      name: 'admin',
      check: { status: 'reserved', message: 'Reserved.' },
    });
  });

  it('shows the words of a refused request (4xx), with a retry only where asking again can help (429, 408)', () => {
    expect(parseLookup(429, { error: 'Too many lookups. Try again in a minute.' })).toEqual({
      kind: 'error',
      message: 'Too many lookups. Try again in a minute.',
      retry: true,
    });
    expect(parseLookup(408, { error: 'That took too long.' })).toEqual({ kind: 'error', message: 'That took too long.', retry: true });
    expect(parseLookup(400, { error: 'Type a name to look up.' })).toEqual({ kind: 'error', message: 'Type a name to look up.', retry: false });
    expect(parseLookup(404, { error: 'Not here.' })).toEqual({ kind: 'error', message: 'Not here.', retry: false });
  });

  it('reads any 5xx, and a refusal without words, as unreachable (as the home name check does)', () => {
    expect(parseLookup(500, { error: 'Something went wrong. Please try again.' })).toEqual(UNREACHABLE);
    expect(parseLookup(502, null)).toEqual(UNREACHABLE);
    expect(parseLookup(503, { name: 'alice', pod })).toEqual(UNREACHABLE);
    expect(parseLookup(429, null)).toEqual(UNREACHABLE);
    expect(parseLookup(400, { error: '' })).toEqual(UNREACHABLE);
    expect(parseLookup(400, { error: 7 })).toEqual(UNREACHABLE);
    expect(parseLookup(302, { name: 'alice', pod })).toEqual(UNREACHABLE);
  });

  it('treats any unexpected 200 body as unreachable', () => {
    const bad: unknown[] = [
      null,
      'x',
      {},
      { name: 'a' },
      { name: 1, check: { status: 'free' } },
      { name: 'a', check: { status: 'maybe' } },
      { name: 'a', check: { status: 'taken', message: 5 } },
      // request / reserved / invalid always carry a message from the dashboard
      { name: 'a', check: { status: 'request' } },
      { name: 'a', check: { status: 'reserved', message: '' } },
      { name: 'a', check: { status: 'invalid' } },
      { name: 'a', pod: { ...pod, status: 'gone' } },
      { name: 'a', pod: { ...pod, owner: 7 } },
      { name: 'a', pod: { ...pod, ownerProvider: 7 } },
      { name: 'a', pod: { ...pod, records: [] } },
      { name: 'a', pod: { ...pod, history: [{ action: 'eaten', at: 'x', by: 'y' }] } },
      { name: 'a', pod: { ...pod, lastScan: { at: 1, clean: true } } },
      { name: 'a', pod: { ...pod, verification: [{ name: 'x' }] } },
    ];
    for (const body of bad) expect(parseLookup(200, body), JSON.stringify(body)).toEqual(UNREACHABLE);
  });
});

describe('fetchLookup', () => {
  const DASH = 'https://dash.podu.dev';
  const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });
  const token = () => Promise.resolve('tok');

  it('POSTs the name as typed and a fresh Turnstile token as JSON, without credentials', async () => {
    const f = vi.fn().mockResolvedValue(json({ name: 'alice', check: { status: 'free' } }));
    const ctrl = new AbortController();
    expect(await fetchLookup(DASH, 'Alice.podu.dev', ctrl.signal, token, f)).toEqual({ kind: 'check', name: 'alice', check: { status: 'free' } });
    expect(f).toHaveBeenCalledWith(`${DASH}/api/lookup`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'Alice.podu.dev', token: 'tok' }),
      signal: ctrl.signal,
      credentials: 'omit',
    });
  });

  it('a refused token and a 429 show their words; a network failure is unreachable', async () => {
    const f = vi
      .fn()
      .mockResolvedValueOnce(json({ error: "We couldn't confirm this request came from www.podu.dev. Reload the page and try again." }, 403))
      .mockResolvedValueOnce(json({ error: 'Too many lookups. Wait a minute and try again.' }, 429))
      .mockRejectedValueOnce(new TypeError('Failed to fetch'));
    const s = () => new AbortController().signal;
    expect(await fetchLookup(DASH, 'a', s(), token, f)).toEqual({ kind: 'error', message: "We couldn't confirm this request came from www.podu.dev. Reload the page and try again.", retry: false });
    expect(await fetchLookup(DASH, 'a', s(), token, f)).toEqual({ kind: 'error', message: 'Too many lookups. Wait a minute and try again.', retry: true });
    expect(await fetchLookup(DASH, 'a', s(), token, f)).toEqual({ kind: 'unreachable' });
  });

  it('an aborted lookup answers null', async () => {
    const ctrl = new AbortController();
    const f = vi.fn();
    expect(await fetchLookup(DASH, 'a', ctrl.signal, () => (ctrl.abort(), Promise.resolve('t')), f)).toBeNull();
    expect(f).not.toHaveBeenCalled();
  });
});
