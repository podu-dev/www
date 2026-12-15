import { afterEach, describe, expect, it, vi } from 'vitest';
import { createTokenSource, type TurnstileApi, type TurnstileRenderOptions } from '@/lib/turnstile';

const PASS = '1x00000000000000000000AA';
const el = {} as HTMLElement;

/** A fake window.turnstile: records render options; `execute` answers through the rendered callbacks. */
function fakeApi(answer: (opts: TurnstileRenderOptions, n: number) => void = (o, n) => o.callback(`token-${n}`)) {
  let opts: TurnstileRenderOptions | null = null;
  let n = 0;
  const api = {
    render: vi.fn((_el: HTMLElement, o: TurnstileRenderOptions) => {
      opts = o;
      return 'w1';
    }),
    execute: vi.fn(() => {
      n += 1;
      const count = n;
      queueMicrotask(() => answer(opts!, count));
    }),
    reset: vi.fn(),
    remove: vi.fn(),
  } satisfies TurnstileApi;
  return { api, options: () => opts! };
}

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe('createTokenSource', () => {
  it('sends an empty token without loading anything when the site key is unset', async () => {
    const load = vi.fn();
    const src = createTokenSource({ siteKey: '', action: 'check', container: () => el, load });
    expect(await src.token()).toBe('');
    expect(load).not.toHaveBeenCalled();
  });

  it('renders one invisible, execute-on-demand widget with the action and no form field, then executes it', async () => {
    const { api, options } = fakeApi();
    const src = createTokenSource({ siteKey: PASS, action: 'lookup', container: () => el, load: async () => api });
    expect(await src.token()).toBe('token-1');
    expect(api.render).toHaveBeenCalledTimes(1);
    expect(api.render.mock.calls[0][0]).toBe(el);
    expect(options()).toMatchObject({
      sitekey: PASS,
      action: 'lookup',
      execution: 'execute',
      appearance: 'interaction-only',
      'response-field': false,
      retry: 'never',
    });
    expect(api.execute).toHaveBeenCalledWith('w1');
    expect(api.reset).not.toHaveBeenCalled();
  });

  it('gets a fresh token for every request: tokens are single-use, so the widget is reset before the next run', async () => {
    const { api } = fakeApi();
    const src = createTokenSource({ siteKey: PASS, action: 'check', container: () => el, load: async () => api });
    expect(await src.token()).toBe('token-1');
    expect(await src.token()).toBe('token-2');
    expect(api.render).toHaveBeenCalledTimes(1);
    expect(api.reset).toHaveBeenCalledTimes(1);
    expect(api.reset).toHaveBeenCalledWith('w1');
    expect(api.execute).toHaveBeenCalledTimes(2);
  });

  it('runs requests one after another, so two quick requests never share a token', async () => {
    const { api } = fakeApi();
    const src = createTokenSource({ siteKey: PASS, action: 'check', container: () => el, load: async () => api });
    const [a, b] = await Promise.all([src.token(), src.token()]);
    expect([a, b]).toEqual(['token-1', 'token-2']);
  });

  it('a widget error, a challenge timeout or no answer at all gives an empty token (the dashboard then says why)', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const err = fakeApi((o) => o['error-callback']('300030'));
    expect(await createTokenSource({ siteKey: PASS, action: 'check', container: () => el, load: async () => err.api }).token()).toBe('');
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('300030'));
    const timeout = fakeApi((o) => o['timeout-callback']());
    expect(await createTokenSource({ siteKey: PASS, action: 'check', container: () => el, load: async () => timeout.api }).token()).toBe('');

    vi.useFakeTimers();
    const silent = fakeApi(() => {});
    const pending = createTokenSource({ siteKey: PASS, action: 'check', container: () => el, load: async () => silent.api, timeoutMs: 1000 }).token();
    await vi.advanceTimersByTimeAsync(1000);
    expect(await pending).toBe('');
  });

  it('a script that did not load, a missing container or a throwing render gives an empty token', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    expect(await createTokenSource({ siteKey: PASS, action: 'check', container: () => el, load: async () => null }).token()).toBe('');
    const { api } = fakeApi();
    expect(await createTokenSource({ siteKey: PASS, action: 'check', container: () => null, load: async () => api }).token()).toBe('');
    const throwing = { ...api, render: vi.fn(() => { throw new Error('bad sitekey'); }) };
    expect(await createTokenSource({ siteKey: PASS, action: 'check', container: () => el, load: async () => throwing }).token()).toBe('');
  });

  it('remove() takes the widget away; the next request renders a new one', async () => {
    const { api } = fakeApi();
    const src = createTokenSource({ siteKey: PASS, action: 'check', container: () => el, load: async () => api });
    await src.token();
    src.remove();
    expect(api.remove).toHaveBeenCalledWith('w1');
    await src.token();
    expect(api.render).toHaveBeenCalledTimes(2);
    expect(api.reset).not.toHaveBeenCalled();
  });
});
