import { describe, expect, it, vi } from 'vitest';
import { fetchTransparency, monthLabel, parseTransparency, reasonLabel, TRANSPARENCY_TIMEOUT_MS } from '@/lib/transparency-api';

const ok = (months: unknown) => ({ months, generatedAt: '2026-11-24T10:00:00.000Z' });

describe('monthLabel', () => {
  it('names the month in UTC, in English', () => {
    expect(monthLabel('2026-11')).toBe('November 2026');
    expect(monthLabel('2027-01')).toBe('January 2027');
    expect(monthLabel('2026-12')).toBe('December 2026');
  });

  it('keeps a year below 100 as it is (Date.UTC would read 0050 as 1950)', () => {
    expect(monthLabel('0050-01')).toBe('January 50');
  });
});

describe('reasonLabel', () => {
  it('labels every known reason code and reads anything else as Other', () => {
    expect(
      ['report', 'admin', 'ban', 'safe_browsing', 'dangling', 'inactive', 'unpointed', 'other'].map(reasonLabel),
    ).toEqual([
      'Abuse report',
      'Podu decision',
      'Account banned',
      'Flagged as unsafe',
      'Host no longer answers',
      'Owner inactive',
      'Not pointed within 14 days',
      'Other',
    ]);
    expect(reasonLabel('spam')).toBe('Other');
    expect(reasonLabel('__proto__')).toBe('Other');
    expect(reasonLabel('toString')).toBe('Other');
  });
});

describe('parseTransparency', () => {
  it('reads the months newest first, with totals and labelled reasons in a fixed order', () => {
    const out = parseTransparency(
      200,
      ok({
        '2026-10': { release: { unpointed: 2 } },
        '2026-11': { takedown: { report: 2, admin: 1 }, release: { dangling: 1, unpointed: 3 } },
      }),
    );
    expect(out).toEqual({
      kind: 'ok',
      months: [
        {
          month: '2026-11',
          label: 'November 2026',
          takedown: { total: 3, reasons: [{ label: 'Abuse report', count: 2 }, { label: 'Podu decision', count: 1 }] },
          release: { total: 4, reasons: [{ label: 'Host no longer answers', count: 1 }, { label: 'Not pointed within 14 days', count: 3 }] },
        },
        {
          month: '2026-10',
          label: 'October 2026',
          takedown: { total: 0, reasons: [] },
          release: { total: 2, reasons: [{ label: 'Not pointed within 14 days', count: 2 }] },
        },
      ],
    });
  });

  it('adds unknown reason codes to Other, listed last', () => {
    const out = parseTransparency(200, ok({ '2026-11': { takedown: { spam: 2, other: 1, report: 1 } } }));
    expect(out.kind === 'ok' && out.months[0].takedown).toEqual({
      total: 4,
      reasons: [{ label: 'Abuse report', count: 1 }, { label: 'Other', count: 3 }],
    });
  });

  it('reads an empty months object as empty', () => {
    expect(parseTransparency(200, ok({}))).toEqual({ kind: 'empty' });
  });

  it('reads an error status, a bad shape or bad counts as an error', () => {
    expect(parseTransparency(503, { error: 'Try again in a moment.' })).toEqual({ kind: 'error' });
    expect(parseTransparency(404, ok({}))).toEqual({ kind: 'error' });
    expect(parseTransparency(200, null)).toEqual({ kind: 'error' });
    expect(parseTransparency(200, { months: [] })).toEqual({ kind: 'error' });
    expect(parseTransparency(200, ok({ November: { takedown: { report: 1 } } }))).toEqual({ kind: 'error' });
    expect(parseTransparency(200, ok({ '2026-13': { takedown: { report: 1 } } }))).toEqual({ kind: 'error' });
    expect(parseTransparency(200, ok({ '2026-11': { takedown: { report: -1 } } }))).toEqual({ kind: 'error' });
    expect(parseTransparency(200, ok({ '2026-11': { takedown: { report: 1.5 } } }))).toEqual({ kind: 'error' });
    expect(parseTransparency(200, ok({ '2026-11': { takedown: { report: '1' } } }))).toEqual({ kind: 'error' });
    expect(parseTransparency(200, ok({ '2026-11': { takedown: [1] } }))).toEqual({ kind: 'error' });
    expect(parseTransparency(200, ok({ '2026-11': null }))).toEqual({ kind: 'error' });
  });

  it('ignores actions it does not know', () => {
    const out = parseTransparency(200, ok({ '2026-11': { takedown: { report: 1 }, restore: { admin: 5 } } }));
    expect(out.kind === 'ok' && out.months[0]).toMatchObject({ takedown: { total: 1 }, release: { total: 0 } });
  });
});

describe('fetchTransparency', () => {
  const json = (body: unknown, status = 200) => Promise.resolve(new Response(JSON.stringify(body), { status }));

  it('asks with a plain GET, no credentials, and parses the answer', async () => {
    const f = vi.fn(() => json(ok({})));
    await expect(fetchTransparency('https://dash.podu.dev', new AbortController().signal, f)).resolves.toEqual({ kind: 'empty' });
    expect(f).toHaveBeenCalledWith('https://dash.podu.dev/api/transparency', expect.objectContaining({ method: 'GET', credentials: 'omit' }));
  });

  it('reads a failed fetch or unreadable JSON as an error', async () => {
    await expect(fetchTransparency('https://d', new AbortController().signal, () => Promise.reject(new TypeError('offline')))).resolves.toEqual({ kind: 'error' });
    const bad = () => Promise.resolve(new Response('<html>', { status: 200 }));
    await expect(fetchTransparency('https://d', new AbortController().signal, bad)).resolves.toEqual({ kind: 'error' });
  });

  it('gives up after the timeout', async () => {
    vi.useFakeTimers();
    try {
      const hang = (_: unknown, init?: RequestInit) =>
        new Promise<Response>((_, reject) => init?.signal?.addEventListener('abort', () => reject(new DOMException('aborted', 'AbortError'))));
      const p = fetchTransparency('https://d', new AbortController().signal, hang as typeof fetch);
      await vi.advanceTimersByTimeAsync(TRANSPARENCY_TIMEOUT_MS);
      await expect(p).resolves.toEqual({ kind: 'error' });
      expect(TRANSPARENCY_TIMEOUT_MS).toBe(8000);
    } finally {
      vi.useRealTimers();
    }
  });

  it('answers null when the caller aborts (the page went away)', async () => {
    const ctl = new AbortController();
    const hang = (_: unknown, init?: RequestInit) =>
      new Promise<Response>((_, reject) => init?.signal?.addEventListener('abort', () => reject(new DOMException('aborted', 'AbortError'))));
    const p = fetchTransparency('https://d', ctl.signal, hang as typeof fetch);
    ctl.abort();
    await expect(p).resolves.toBeNull();
  });
});
