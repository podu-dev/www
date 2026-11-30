import { describe, expect, it } from 'vitest';
import { newestFirst } from '@/lib/history';

type H = { action: 'claimed' | 'changed' | 'taken-down'; at: string; by: string };

describe('newestFirst', () => {
  it('orders history by date, newest first, whatever order it arrives in', () => {
    const history: H[] = [
      { action: 'changed', at: '2026-11-10T17:40:00Z', by: 'o' },
      { action: 'claimed', at: '2026-11-02T09:14:00Z', by: 'o' },
      { action: 'taken-down', at: '2026-11-15T06:30:00Z', by: 'podu' },
    ];
    expect(newestFirst(history).map((h) => h.action)).toEqual(['taken-down', 'changed', 'claimed']);
  });

  it('entries with the same time keep the later-listed one first (the API lists oldest first)', () => {
    const history: H[] = [
      { action: 'claimed', at: '2026-11-02T09:14:00Z', by: 'o' },
      { action: 'changed', at: '2026-11-02T09:14:00Z', by: 'o' },
    ];
    expect(newestFirst(history).map((h) => h.action)).toEqual(['changed', 'claimed']);
  });

  it('does not change the array it is given', () => {
    const history: H[] = [
      { action: 'claimed', at: '2026-11-02T09:14:00Z', by: 'o' },
      { action: 'changed', at: '2026-11-03T09:14:00Z', by: 'o' },
    ];
    newestFirst(history);
    expect(history[0].action).toBe('claimed');
  });
});
