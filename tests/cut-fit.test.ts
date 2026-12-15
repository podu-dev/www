import { describe, expect, it } from 'vitest';
import { cutNameWidth } from '@/lib/cut-fit';

describe('cutNameWidth', () => {
  // A 9px monospace advance: `.podu.dev` is 81px.
  it('gives the name whole characters of the room left beside the suffix and the words after it', () => {
    // 300px line, 70px of words after the address: 300 - 70 - 81 = 149px, 16 whole characters (144px).
    expect(cutNameWidth({ line: 300, others: 70, suffix: 81, suffixChars: 9 })).toBe(144);
    // The same at every fraction of a pixel up to the next character: no leftover gap.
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
