import { describe, expect, it } from 'vitest';
import { cutNameWidth } from '@/lib/cut-fit';

describe('cutNameWidth', () => {
  it('gives the name whole characters of the room left beside the suffix and the words after it', () => {
    expect(cutNameWidth({ line: 300, others: 70, suffix: 81, suffixChars: 9 })).toBe(144);
    expect(cutNameWidth({ line: 303.4, others: 70, suffix: 81, suffixChars: 9 })).toBe(144);
    expect(cutNameWidth({ line: 309.5, others: 70, suffix: 81, suffixChars: 9 })).toBe(153);
  });

  it('keeps a half-pixel margin, so the line never overflows by a rounding error', () => {
    expect(cutNameWidth({ line: 295.4, others: 70, suffix: 81, suffixChars: 9 })).toBe(135);
  });

  it('never goes under one character, and gives up (null) when nothing was measured', () => {
    expect(cutNameWidth({ line: 100, others: 70, suffix: 81, suffixChars: 9 })).toBe(9);
    expect(cutNameWidth({ line: 0, others: 0, suffix: 0, suffixChars: 9 })).toBeNull();
    expect(cutNameWidth({ line: 300, others: 0, suffix: 81, suffixChars: 0 })).toBeNull();
  });
});
