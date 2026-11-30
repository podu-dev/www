import { describe, expect, it, vi } from 'vitest';
import { fetchCheck, invalidReason, nameTemplate, normaliseName, showTakenHint, suggestionPieces, toResult } from '@/lib/checker';

const DASH = 'https://dash.podu.dev';

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });

describe('normaliseName', () => {
  it('lower-cases and keeps only a-z, 0-9 and hyphens', () => {
    expect(normaliseName('Al ice_.Dev-1!')).toBe('alicedev-1');
  });
});

describe('toResult', () => {
  it('maps the 200 answers, keeping the name', () => {
    expect(toResult('a', 200, { status: 'free' })).toEqual({ kind: 'free', name: 'a' });
    expect(toResult('a', 200, { status: 'taken', message: 'Taken.' })).toEqual({ kind: 'taken', name: 'a' });
    expect(toResult('ab', 200, { status: 'request', message: 'On request.' })).toEqual({ kind: 'request', name: 'ab', message: 'On request.' });
    expect(toResult('www', 200, { status: 'reserved', message: 'R.' })).toEqual({ kind: 'reserved', name: 'www', message: 'R.' });
    expect(toResult('-a', 200, { status: 'invalid', message: 'I.' })).toEqual({ kind: 'invalid', name: '-a', message: 'I.' });
  });

  it('a 429 (or another 4xx) with an error shows that error', () => {
    expect(toResult('a', 429, { error: 'Too many checks.' })).toEqual({ kind: 'error', message: 'Too many checks.' });
    expect(toResult('a', 400, { error: 'Enter a name.' })).toEqual({ kind: 'error', message: 'Enter a name.' });
  });

  it('a 5xx, an error without words, or an answer it does not understand is unreachable', () => {
    expect(toResult('a', 500, { error: 'Something went wrong.' })).toEqual({ kind: 'unreachable', name: 'a' });
    expect(toResult('a', 502, null)).toEqual({ kind: 'unreachable', name: 'a' });
    expect(toResult('a', 429, {})).toEqual({ kind: 'unreachable', name: 'a' });
    expect(toResult('a', 200, null)).toEqual({ kind: 'unreachable', name: 'a' });
    expect(toResult('a', 200, 'free')).toEqual({ kind: 'unreachable', name: 'a' });
    expect(toResult('a', 200, { status: 'request' })).toEqual({ kind: 'unreachable', name: 'a' });
    expect(toResult('a', 200, { status: 'reserved', message: '' })).toEqual({ kind: 'unreachable', name: 'a' });
    expect(toResult('a', 200, { status: 'odd' })).toEqual({ kind: 'unreachable', name: 'a' });
  });
});

describe('fetchCheck', () => {
  const token = () => Promise.resolve('tok');

  it('POSTs the name and a fresh Turnstile token as JSON, without credentials, with the abort signal', async () => {
    const f = vi.fn().mockResolvedValue(json({ status: 'free' }));
    const ctrl = new AbortController();
    expect(await fetchCheck(DASH, 'alice-dev', ctrl.signal, token, f)).toEqual({ kind: 'free', name: 'alice-dev' });
    expect(f).toHaveBeenCalledWith(`${DASH}/api/check`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'alice-dev', token: 'tok' }),
      signal: ctrl.signal,
      credentials: 'omit',
    });
  });

  it('asks for a new token on every check', async () => {
    const f = vi.fn().mockImplementation(() => Promise.resolve(json({ status: 'taken', message: 'T.' })));
    let n = 0;
    const counting = () => Promise.resolve(`t${++n}`);
    await fetchCheck(DASH, 'a', new AbortController().signal, counting, f);
    await fetchCheck(DASH, 'a', new AbortController().signal, counting, f);
    expect(JSON.parse(f.mock.calls[0][1].body).token).toBe('t1');
    expect(JSON.parse(f.mock.calls[1][1].body).token).toBe('t2');
  });

  it('a network failure (also a blocked origin: no CORS headers) is unreachable', async () => {
    const f = vi.fn().mockRejectedValue(new TypeError('Failed to fetch'));
    expect(await fetchCheck(DASH, 'a', new AbortController().signal, token, f)).toEqual({ kind: 'unreachable', name: 'a' });
  });

  it('a 500 and a non-JSON body are unreachable', async () => {
    const f = vi.fn().mockResolvedValueOnce(json({ error: 'Boom.' }, 500)).mockResolvedValueOnce(new Response('<html>Bad Gateway</html>', { status: 200 }));
    expect(await fetchCheck(DASH, 'a', new AbortController().signal, token, f)).toEqual({ kind: 'unreachable', name: 'a' });
    expect(await fetchCheck(DASH, 'a', new AbortController().signal, token, f)).toEqual({ kind: 'unreachable', name: 'a' });
  });

  it('a 429 and a refused Turnstile token show the dashboard\'s words', async () => {
    const refused = "We couldn't confirm this request came from www.podu.dev. Reload the page and try again.";
    const f = vi
      .fn()
      .mockResolvedValueOnce(json({ error: 'Too many checks. Wait a minute and try again.' }, 429))
      .mockResolvedValueOnce(json({ error: refused }, 403));
    expect(await fetchCheck(DASH, 'a', new AbortController().signal, token, f)).toEqual({ kind: 'error', message: 'Too many checks. Wait a minute and try again.' });
    expect(await fetchCheck(DASH, 'a', new AbortController().signal, token, f)).toEqual({ kind: 'error', message: refused });
  });

  it('a 503 is unreachable (try again)', async () => {
    const f = vi.fn().mockResolvedValue(json({ error: 'Try again in a moment.' }, 503));
    expect(await fetchCheck(DASH, 'a', new AbortController().signal, token, f)).toEqual({ kind: 'unreachable', name: 'a' });
  });

  it('a check aborted while its token is on the way sends nothing and answers null', async () => {
    const ctrl = new AbortController();
    const f = vi.fn();
    const slow = () => {
      ctrl.abort();
      return Promise.resolve('tok');
    };
    expect(await fetchCheck(DASH, 'a', ctrl.signal, slow, f)).toBeNull();
    expect(f).not.toHaveBeenCalled();
  });

  it('an aborted check answers null, whether the fetch rejects or resolves late', async () => {
    const ctrl = new AbortController();
    const rejects = vi.fn().mockImplementation(() => {
      ctrl.abort();
      return Promise.reject(new DOMException('Aborted', 'AbortError'));
    });
    expect(await fetchCheck(DASH, 'a', ctrl.signal, token, rejects)).toBeNull();
    const late = new AbortController();
    const resolves = vi.fn().mockImplementation(() => {
      late.abort();
      return Promise.resolve(json({ status: 'taken' }));
    });
    expect(await fetchCheck(DASH, 'a', late.signal, token, resolves)).toBeNull();
  });
});

describe('invalidReason', () => {
  it('one character is short; a hyphen at either end is hyphen; anything else has no reason of its own', () => {
    expect(invalidReason('a')).toBe('short');
    expect(invalidReason('-')).toBe('short');
    expect(invalidReason('-ab')).toBe('hyphen');
    expect(invalidReason('ab-')).toBe('hyphen');
    expect(invalidReason('a--b')).toBeNull();
    expect(invalidReason('x'.repeat(64))).toBeNull();
  });
});

describe('showTakenHint', () => {
  it('shows the variation hint only up to 59 characters, so name-dev stays within 63', () => {
    expect(showTakenHint('x'.repeat(59))).toBe(true);
    expect(showTakenHint('x'.repeat(60))).toBe(false);
  });
});

describe('nameTemplate', () => {
  it('splits a template around each {name}, keeping the address or the variation joined to the name', () => {
    expect(nameTemplate('Checking {name}.podu.dev…', 'alice')).toEqual([
      { kind: 'text', text: 'Checking ' },
      { kind: 'name', name: 'alice', rest: '.podu.dev' },
      { kind: 'text', text: '…' },
    ]);
    expect(nameTemplate('Try a variation, like {name}-dev or {name}app.', 'bo')).toEqual([
      { kind: 'text', text: 'Try a variation, like ' },
      { kind: 'name', name: 'bo', rest: '-dev' },
      { kind: 'text', text: ' or ' },
      { kind: 'name', name: 'bo', rest: 'app' },
      { kind: 'text', text: '.' },
    ]);
  });

  it('leaves a template without {name} as text', () => {
    expect(nameTemplate('Hello.', 'a')).toEqual([{ kind: 'text', text: 'Hello.' }]);
  });
});

describe('suggestionPieces', () => {
  it('splits a suggestion after each hyphen of the name; the last name segment and what follows stay one piece', () => {
    expect(suggestionPieces('taken-my-portfolio', '-dev')).toEqual({ head: ['taken-', 'my-'], tail: 'portfolio-dev' });
    expect(suggestionPieces('taken-my-portfolio', 'app')).toEqual({ head: ['taken-', 'my-'], tail: 'portfolioapp' });
    expect(suggestionPieces('abcdefgh', '-dev')).toEqual({ head: [], tail: 'abcdefgh-dev' });
  });

  it('never changes the text', () => {
    const { head, tail } = suggestionPieces('a-b-c-123-x', 'app');
    expect([...head, tail].join('')).toBe('a-b-c-123-xapp');
  });
});
