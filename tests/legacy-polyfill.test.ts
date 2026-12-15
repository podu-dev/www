import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { hasLegacyPolyfill } from '../scripts/lib/legacy-polyfill.mjs';

/**
 * next.config.ts swaps Next.js's polyfill module for an empty one. check:out uses hasLegacyPolyfill to fail the build
 * if the module shows up in a chunk again (e.g. Next.js moved or renamed it and the swap stopped matching).
 */
const require = createRequire(import.meta.url);
const nextPolyfill = readFileSync(require.resolve('next/dist/build/polyfills/polyfill-module.js'), 'utf8');

describe('hasLegacyPolyfill', () => {
  it('recognises the polyfill module of the installed Next.js', () => {
    expect(hasLegacyPolyfill(nextPolyfill)).toBe(true);
  });

  it('recognises it inside a minified chunk', () => {
    const chunk = `(self.webpackChunk_N_E=self.webpackChunk_N_E||[]).push([[1],{2:()=>{${nextPolyfill}}}]);`;
    expect(hasLegacyPolyfill(chunk)).toBe(true);
  });

  it('ignores ordinary code that only uses the methods', () => {
    expect(hasLegacyPolyfill('a.trimStart();b.flat();URL.canParse(c)')).toBe(false);
  });
});
