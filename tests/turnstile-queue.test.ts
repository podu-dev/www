import { afterEach, describe, expect, it, vi } from 'vitest';
import { fetchCheck } from '@/lib/checker';
import { createTokenSource, type TurnstileApi, type TurnstileRenderOptions } from '@/lib/turnstile';

/** A widget whose every run answers `t<n>` after one second. */
function slowWidget() {
  let opts: TurnstileRenderOptions | null = null;
  let n = 0;
  const api: TurnstileApi = {
    render: (_el, o) => {
      opts = o;
      return 'w1';
    },
    execute: vi.fn(() => {
      n += 1;
      const c = n;
      setTimeout(() => opts!.callback(`t${c}`), 1000);
    }),
    reset: vi.fn(),
    remove: vi.fn(),
  };
  return api;
}

const source = (api: TurnstileApi) =>
  createTokenSource({ siteKey: '1x00000000000000000000AA', action: 'check', container: () => ({}) as HTMLElement, load: async () => api });

afterEach(() => {
  vi.useRealTimers();
});

describe('superseded requests', () => {
  it('a check aborted while it waits its turn does not run Turnstile, so the latest check waits only for the run in progress', async () => {
    vi.useFakeTimers();
    const api = slowWidget();
    const src = source(api);
    const fetchImpl = vi.fn(async () => new Response(JSON.stringify({ status: 'free' }), { status: 200 }));
    const sent: number[] = [];
    // Typing "a", "al", "ali": each debounce fires a check, the previous one is aborted (as name-checker does).
    const c1 = new AbortController();
    void fetchCheck('https://dash.podu.dev', 'a', c1.signal, src.token, fetchImpl);
    await vi.advanceTimersByTimeAsync(400);
    c1.abort();
    const c2 = new AbortController();
    void fetchCheck('https://dash.podu.dev', 'al', c2.signal, src.token, fetchImpl);
    await vi.advanceTimersByTimeAsync(400);
    c2.abort();
    const c3 = new AbortController();
    const t0 = Date.now();
    const last = fetchCheck('https://dash.podu.dev', 'ali', c3.signal, src.token, fetchImpl).then((r) => {
      sent.push(Date.now() - t0);
      return r;
    });
    await vi.advanceTimersByTimeAsync(5000);
    expect(await last).toEqual({ kind: 'free', name: 'ali' });
    // The in-progress run (started for "a") finishes 200 ms after "ali" asks; then "ali" gets its own one-second run.
    expect(sent[0]).toBeLessThanOrEqual(1200);
    expect(api.execute).toHaveBeenCalledTimes(2);
    // Only the latest check reached the dashboard, with the second run's token.
    expect(fetchImpl).toHaveBeenCalledTimes(1);
    expect(JSON.parse((fetchImpl.mock.calls[0] as unknown as [string, RequestInit])[1].body as string)).toEqual({ name: 'ali', token: 't2' });
  });

  it('token(signal): a request aborted before its turn gets "" without running the widget; the run in progress still finishes', async () => {
    vi.useFakeTimers();
    const api = slowWidget();
    const src = source(api);
    const first = new AbortController();
    const a = src.token(first.signal);
    await vi.advanceTimersByTimeAsync(10);
    first.abort();
    const gone = new AbortController();
    gone.abort();
    // Aborted before asking: answered at once.
    expect(await src.token(gone.signal)).toBe('');
    // Aborted while it waits behind the run in progress: skipped when its turn comes.
    const waiting = new AbortController();
    const b = src.token(waiting.signal);
    await vi.advanceTimersByTimeAsync(10);
    waiting.abort();
    await vi.advanceTimersByTimeAsync(2000);
    expect(await a).toBe('t1');
    expect(await b).toBe('');
    expect(api.execute).toHaveBeenCalledTimes(1);
    // No signal: as before.
    const c = src.token();
    await vi.advanceTimersByTimeAsync(1000);
    expect(await c).toBe('t2');
  });
});
