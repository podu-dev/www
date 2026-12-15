import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * The invisible Turnstile widget renders into its box on the first check. A margin or padding on
 * the box, or on its children, would appear then and push everything below down by that much. Nothing may move.
 * line-height is allowed, and must be 0: the inline 0-size iframe would otherwise sit on a line box (a strut of about
 * 27 px).
 */
const SRC = join(import.meta.dirname, '..', 'src');
const BOXES = ['app/_home/name-checker.module.css', 'app/lookup/lookup.module.css'];

describe('the Turnstile box takes no space of its own', () => {
  for (const file of BOXES) {
    it(file, () => {
      const css = readFileSync(join(SRC, file), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
      const rules = css.split('}').filter((b) => /\.turnstile\b/.test(b.slice(0, b.indexOf('{'))));
      expect(rules.length).toBeGreaterThan(0);
      for (const rule of rules) expect(rule.slice(rule.indexOf('{') + 1), rule).not.toMatch(/\b(margin|padding|border|gap)\b/);
      const box = rules.find((r) => /^\s*\.turnstile\s*$/.test(r.slice(0, r.indexOf('{')).split('\n').at(-1) ?? ''));
      expect(box, 'a plain .turnstile rule').toBeDefined();
      expect(box!.slice(box!.indexOf('{') + 1)).toMatch(/\bline-height:\s*0\s*;/);
    });
  }
});
