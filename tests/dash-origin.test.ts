import { describe, expect, it } from 'vitest';
import { dashOrigin, DEFAULT_DASH_URL } from '@/lib/dash-origin.mjs';

describe('dashOrigin', () => {
  it('defaults to the production dashboard when unset or empty', () => {
    expect(DEFAULT_DASH_URL).toBe('https://dash.podu.dev');
    expect(dashOrigin(undefined)).toBe('https://dash.podu.dev');
    expect(dashOrigin('')).toBe('https://dash.podu.dev');
    expect(dashOrigin('  ')).toBe('https://dash.podu.dev');
  });

  it('accepts an https origin, with or without a trailing slash', () => {
    expect(dashOrigin('https://dash.podu.dev/')).toBe('https://dash.podu.dev');
    expect(dashOrigin('https://preview.example.com')).toBe('https://preview.example.com');
  });

  it('accepts plain http only for localhost', () => {
    expect(dashOrigin('http://localhost:3000')).toBe('http://localhost:3000');
    expect(dashOrigin('http://127.0.0.1:3000/')).toBe('http://127.0.0.1:3000');
    expect(() => dashOrigin('http://dash.podu.dev')).toThrow(/NEXT_PUBLIC_DASH_URL/);
  });

  it('refuses anything that is not a bare origin', () => {
    for (const bad of ['dash.podu.dev', 'https://dash.podu.dev/app', 'https://dash.podu.dev/?x=1', 'https://dash.podu.dev/#a', 'https://u:p@dash.podu.dev', 'javascript:alert(1)', 'ftp://dash.podu.dev']) {
      expect(() => dashOrigin(bad), bad).toThrow(/NEXT_PUBLIC_DASH_URL/);
    }
  });
});
