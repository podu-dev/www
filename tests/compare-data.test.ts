import { describe, expect, it } from 'vitest';
import { COMPARE_SERVICES, PODU_CELLS, ROW_LABELS, compareService, type RowKey } from '@/app/compare/compare-data';

const KEYS = Object.keys(ROW_LABELS) as RowKey[];

describe('the in-depth comparison data', () => {
  it('has the three services, each at /compare/<slug>', () => {
    expect(COMPARE_SERVICES.map((x) => x.path)).toEqual(['/compare/is-a-dev', '/compare/duckdns', '/compare/freedns']);
    for (const x of COMPARE_SERVICES) expect(compareService(x.slug)).toBe(x);
  });

  it('fills both cells of every row ("Not stated" counts as filled)', () => {
    for (const k of KEYS) expect(PODU_CELLS[k].trim(), `Podu ${k}`).not.toBe('');
    for (const x of COMPARE_SERVICES) {
      expect(Object.keys(x.cells).sort()).toEqual([...KEYS].sort());
      for (const k of KEYS) expect(x.cells[k].trim(), `${x.name} ${k}`).not.toBe('');
    }
  });

  it('gives reasons both ways in "Which one fits", and no long dashes anywhere', () => {
    for (const x of COMPARE_SERVICES) {
      expect(x.fit.podu.length).toBeGreaterThan(0);
      expect(x.fit.them.length).toBeGreaterThan(0);
      expect(x.keywords).toContain(`${x.name} alternative`);
    }
    expect(JSON.stringify([COMPARE_SERVICES, PODU_CELLS])).not.toMatch(/[–—]/);
  });

  it('states Podu’s weaker points: IPv4 only and the shared certificate limit', () => {
    expect(PODU_CELLS.ipv6).toMatch(/IPv4 only/);
    expect(PODU_CELLS.https).toMatch(/not on the Public Suffix List/);
  });
});
