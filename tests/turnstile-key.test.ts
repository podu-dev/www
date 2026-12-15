import { describe, expect, it } from 'vitest';
import { turnstileSiteKey } from '@/lib/turnstile-key.mjs';

// Cloudflare's published test site keys (always pass / always fail); never the real key.
const PASS = '1x00000000000000000000AA';
const FAIL = '2x00000000000000000000AB';

describe('turnstileSiteKey', () => {
  it('is empty when unset or blank (the site then sends an empty token)', () => {
    expect(turnstileSiteKey(undefined)).toBe('');
    expect(turnstileSiteKey('')).toBe('');
    expect(turnstileSiteKey('   ')).toBe('');
  });

  it('accepts a site key, trimmed', () => {
    expect(turnstileSiteKey(PASS)).toBe(PASS);
    expect(turnstileSiteKey(` ${FAIL}\n`)).toBe(FAIL);
    expect(turnstileSiteKey('0x4AAAAAAAabcdefGHIJ_-12')).toBe('0x4AAAAAAAabcdefGHIJ_-12');
  });

  it('refuses anything that is not a bare key, without echoing the value', () => {
    for (const bad of ['1x000 0000', '<script>', 'a'.repeat(101), 'key"onload', 'x']) {
      expect(() => turnstileSiteKey(bad)).toThrow(/^NEXT_PUBLIC_TURNSTILE_SITE_KEY must be/);
      try {
        turnstileSiteKey(bad);
      } catch (e) {
        expect((e as Error).message).not.toContain(bad);
      }
    }
  });
});
