import { describe, expect, it } from 'vitest';
import { addCompileHint, COMPILE_HINT, hasCompileHint, wantsCompileHint } from '../scripts/lib/compile-hints.mjs';

describe('addCompileHint', () => {
  it('puts the hint on the first line, keeping the script byte for byte after it', () => {
    const js = '(self.webpackChunk_N_E=self.webpackChunk_N_E||[]).push([[1],{1:function(){}}]);';
    expect(addCompileHint(js)).toBe(`${COMPILE_HINT}\n${js}`);
    expect(COMPILE_HINT).toBe('//# allFunctionsCalledOnLoad');
  });

  it('is idempotent', () => {
    const once = addCompileHint('a()');
    expect(addCompileHint(once)).toBe(once);
  });
});

describe('hasCompileHint', () => {
  it('only counts the hint on the first line', () => {
    expect(hasCompileHint(addCompileHint('a()'))).toBe(true);
    expect(hasCompileHint(`a()\n${COMPILE_HINT}\n`)).toBe(false);
    expect(hasCompileHint('a()')).toBe(false);
  });
});

describe('wantsCompileHint', () => {
  it('takes the JavaScript chunks modern browsers load, not the nomodule polyfills or other files', () => {
    expect(wantsCompileHint('_next/static/chunks/255-06d139f7df8f40b7.js')).toBe(true);
    expect(wantsCompileHint('_next/static/chunks/app/page-faf0fb94cd1b69a1.js')).toBe(true);
    expect(wantsCompileHint('_next/static/chunks/app/guides/[slug]/page-1.js')).toBe(true);
    expect(wantsCompileHint('_next/static/chunks/polyfills-42372ed130431b0a.js')).toBe(false);
    expect(wantsCompileHint('_next/static/css/098656b5ba61ed1d.css')).toBe(false);
    expect(wantsCompileHint('_next/static/chunks/255-06d139f7df8f40b7.js.map')).toBe(false);
    expect(wantsCompileHint('index.html')).toBe(false);
  });
});
