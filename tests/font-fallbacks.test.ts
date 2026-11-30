import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const fontkit = require('next/dist/compiled/@next/font/dist/fontkit').default as (buf: Buffer) => Font;
type Font = { unitsPerEm: number; ascent: number; descent: number; lineGap: number; glyphsForString: (s: string) => { advanceWidth: number }[] };

const css = readFileSync(new URL('../src/app/font-fallbacks.css', import.meta.url), 'utf8');
const fontsTs = readFileSync(new URL('../src/app/fonts.ts', import.meta.url), 'utf8');

const ARIAL = 934.5116279069767 / 2048;
const COURIER_NEW = 1229 / 2048;
const AVG_CHARS = 'aaabcdeeeefghiijklmnnoopqrrssttuvwxyz      ';
const pct = (v: number) => `${Math.abs(v * 100).toFixed(2)}%`;

function overrides(file: string, reference: number) {
  const font = fontkit(readFileSync(new URL(`../src/fonts/${file}`, import.meta.url)));
  const widths = font.glyphsForString(AVG_CHARS).map((g) => g.advanceWidth);
  const size = widths.reduce((a, b) => a + b, 0) / widths.length / font.unitsPerEm / reference;
  const em = font.unitsPerEm * size;
  return { ascent: pct(font.ascent / em), descent: pct(font.descent / em), lineGap: pct(font.lineGap / em), size: pct(size) };
}

function face(family: string) {
  const block = [...css.matchAll(/@font-face\s*{([^}]*)}/g)].map((m) => m[1]).find((b) => b.includes(`font-family: "${family}"`));
  if (!block) throw new Error(`no @font-face for ${family}`);
  const get = (prop: string) => new RegExp(`${prop}:\\s*([^;]+);`).exec(block)?.[1].trim();
  const locals = [...(get('src') ?? '').matchAll(/local\("([^"]+)"\)/g)].map((m) => m[1]);
  return { ascent: get('ascent-override'), descent: get('descent-override'), lineGap: get('line-gap-override'), size: get('size-adjust'), locals };
}

const FACES = [
  { family: 'Podu Display Fallback', file: 'space-grotesk-500.woff2', reference: ARIAL, locals: ['Arial', 'Liberation Sans'] },
  { family: 'Podu Body Fallback', file: 'instrument-sans.woff2', reference: ARIAL, locals: ['Arial', 'Liberation Sans'] },
  { family: 'Podu Mono Fallback', file: 'jetbrains-mono-500.woff2', reference: COURIER_NEW, locals: ['Courier New', 'Liberation Mono'] },
];

describe('font fallbacks', () => {
  for (const { family, file, reference, locals } of FACES) {
    it(`${family} matches the metrics of ${file}`, () => {
      const { locals: found, ...metrics } = face(family);
      expect(metrics).toEqual(overrides(file, reference));
      for (const l of locals) expect(found).toContain(l);
    });

    it(`${family} is first in the fonts.ts fallback list`, () => {
      expect(fontsTs).toContain(`fallback: ['${family}',`);
    });
  }

  it('turns off next/font’s own Arial-only fallback for every face', () => {
    expect(fontsTs.match(/adjustFontFallback: false/g)).toHaveLength(3);
  });
});
