import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Inline code and an inline pod address (PodAddress) share one size: `--code-size`, defined in globals.css and set
 * smaller in the guides. A page whose inline code had its own number would leave the addresses beside it at another
 * size.
 */
const SRC = join(import.meta.dirname, '..', 'src');
const css = (p: string) => readFileSync(join(SRC, p), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');

describe('--code-size', () => {
  it('is defined once for the site and once for the guides', () => {
    expect(css('app/globals.css')).toMatch(/:root\s*{[^}]*--code-size:\s*0\.92em;/);
    expect(css('app/guides/guides.module.css')).toMatch(/\.layout, \.index { --code-size: 0\.88em; }/);
  });

  it('is what inline code reads on the home page, the /rules lead and in the guides', () => {
    expect(css('app/_home/home.module.css')).toMatch(/\.answer code { font-size: var\(--code-size\); }/);
    expect(css('app/rules/rules.module.css')).toMatch(/\.code {[^}]*font-size: var\(--code-size\);/);
    expect(css('app/guides/guides.module.css')).toMatch(/\.layout code, \.index code {\s*font-size: var\(--code-size\);/);
  });

  it('no inline code rule sets a fixed em size of its own', () => {
    for (const p of ['app/_home/home.module.css', 'app/rules/rules.module.css', 'app/guides/guides.module.css']) {
      expect(css(p)).not.toMatch(/code[^{]*{[^}]*font-size:\s*0\.\d+em/);
    }
  });
});
