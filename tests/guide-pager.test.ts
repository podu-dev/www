import { describe, expect, it } from 'vitest';
import { guidePager } from '@/lib/guide-pager';

const guides = [
  { slug: 'a', path: '/guides/a', label: 'A' },
  { slug: 'b', path: '/guides/b', label: 'B' },
  { slug: 'c', path: '/guides/c', label: 'C' },
];

describe('guidePager', () => {
  it('links the guides before and after in page order', () => {
    expect(guidePager(guides, 'b')).toEqual({ previous: { path: '/guides/a', label: 'A' }, next: { path: '/guides/c', label: 'C' } });
  });

  it('has no previous on the first guide and no next on the last', () => {
    expect(guidePager(guides, 'a')).toEqual({ previous: null, next: { path: '/guides/b', label: 'B' } });
    expect(guidePager(guides, 'c')).toEqual({ previous: { path: '/guides/b', label: 'B' }, next: null });
  });

  it('throws on an unknown guide', () => {
    expect(() => guidePager(guides, 'x')).toThrow(/x/);
  });
});
