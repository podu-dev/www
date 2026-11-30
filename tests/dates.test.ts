import { describe, expect, it } from 'vitest';
import { claimedOn } from '@/lib/dates';

describe('claimedOn', () => {
  it('formats like the app: en-GB, short month, UTC', () => {
    expect(claimedOn('2026-11-15T10:00:00.000Z')).toBe('15 Nov 2026');
    expect(claimedOn('2026-11-15T23:30:00.000Z')).toBe('15 Nov 2026');
  });
});
