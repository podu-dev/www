import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * JetBrains Mono joins `--` and `---` into ligatures, so "my--app" reads "my -app". Every rule that sets the mono
 * face must turn them off. `font-feature-settings` is used (not only font-variant-ligatures) because the `font`
 * shorthand resets font-variant-ligatures but not font-feature-settings.
 */
const SRC = join(import.meta.dirname, '..', 'src');
const files = (dir: string): string[] =>
  readdirSync(dir).flatMap((f) => {
    const p = join(dir, f);
    return statSync(p).isDirectory() ? files(p) : [p];
  });

describe('mono text has no ligatures', () => {
  it('globals.css defines the feature token', () => {
    expect(readFileSync(join(SRC, 'app/globals.css'), 'utf8')).toMatch(/--mono-features:\s*"liga" 0, "calt" 0;/);
  });

  it('every CSS rule that uses var(--mono) also sets font-feature-settings: var(--mono-features)', () => {
    const offenders: string[] = [];
    for (const file of files(SRC).filter((f) => f.endsWith('.css'))) {
      const css = readFileSync(file, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
      for (const block of css.split('}')) {
        const body = block.slice(block.lastIndexOf('{') + 1);
        if (/var\(--mono\)/.test(body) && !/font-feature-settings:\s*var\(--mono-features\)/.test(body)) {
          offenders.push(`${file.slice(SRC.length)}: ${block.slice(0, block.indexOf('{')).trim()}`);
        }
      }
    }
    expect(offenders).toEqual([]);
  });

  it('inline mono styles in components do the same', () => {
    for (const file of files(SRC).filter((f) => f.endsWith('.tsx'))) {
      const src = readFileSync(file, 'utf8');
      if (src.includes("fontFamily: 'var(--mono)'")) expect(src, file).toContain("fontFeatureSettings: 'var(--mono-features)'");
    }
  });
});
