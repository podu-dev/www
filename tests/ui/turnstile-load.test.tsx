import { afterEach, describe, expect, it, vi } from 'vitest';
import { loadTurnstile, TURNSTILE_SCRIPT } from '@/lib/turnstile';

const scripts = () => [...document.querySelectorAll<HTMLScriptElement>('script[src^="https://challenges.cloudflare.com/"]')];

afterEach(() => {
  scripts().forEach((s) => s.remove());
  delete (window as { turnstile?: unknown }).turnstile;
});

describe('loadTurnstile', () => {
  it('adds Cloudflare’s explicit-render script once, on first use, and answers window.turnstile when it has loaded', async () => {
    expect(TURNSTILE_SCRIPT).toBe('https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit');
    expect(scripts()).toHaveLength(0);
    const first = loadTurnstile();
    const second = loadTurnstile();
    expect(scripts()).toHaveLength(1);
    expect(scripts()[0].src).toBe(TURNSTILE_SCRIPT);
    expect(scripts()[0].async).toBe(true);
    const api = { render: () => 'w', execute: () => {}, reset: () => {}, remove: () => {} };
    (window as { turnstile?: unknown }).turnstile = api;
    scripts()[0].dispatchEvent(new Event('load'));
    expect(await first).toBe(api);
    expect(await second).toBe(api);
    expect(await loadTurnstile()).toBe(api);
  });

  it('answers null when the script fails, and tries again next time', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const first = loadTurnstile();
    scripts()[0].dispatchEvent(new Event('error'));
    expect(await first).toBeNull();
    expect(scripts()).toHaveLength(0);
    expect(warn).toHaveBeenCalledWith('Turnstile: the Cloudflare script did not load');
    void loadTurnstile();
    expect(scripts()).toHaveLength(1);
    warn.mockRestore();
  });
});
