import { describe, expect, it } from 'vitest';
import { activeTocId, revealScrollTop } from '@/lib/toc';

const h = (id: string, top: number) => ({ id, top });

describe('activeTocId', () => {
  it('is null when there are no sections', () => {
    expect(activeTocId([], 100, false)).toBeNull();
  });

  it('is the first section before any heading reaches the reading line', () => {
    expect(activeTocId([h('a', 300), h('b', 900)], 120, false)).toBe('a');
  });

  it('is the last heading at or above the reading line', () => {
    expect(activeTocId([h('a', -400), h('b', -10), h('c', 500)], 120, false)).toBe('b');
    expect(activeTocId([h('a', -400), h('b', 120), h('c', 500)], 120, false)).toBe('b');
  });

  it('is the last section once the page end is in view, even if its heading is below the line', () => {
    expect(activeTocId([h('a', -400), h('b', 200), h('c', 600)], 120, true)).toBe('c');
  });
});

describe('revealScrollTop', () => {
  const list = { scrollTop: 100, height: 300 };
  it('leaves an item that is already in view alone', () => {
    expect(revealScrollTop({ top: 20, bottom: 64 }, list)).toBeNull();
  });
  it('scrolls up to an item above the visible part', () => {
    expect(revealScrollTop({ top: -50, bottom: -6 }, list)).toBe(42);
  });
  it('scrolls down just enough to show an item below the visible part', () => {
    expect(revealScrollTop({ top: 280, bottom: 324 }, list)).toBe(132);
  });
  it('never asks for a negative scrollTop', () => {
    expect(revealScrollTop({ top: -200, bottom: -156 }, { scrollTop: 10, height: 300 })).toBe(0);
  });
});
