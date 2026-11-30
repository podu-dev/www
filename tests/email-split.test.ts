import { describe, expect, it } from 'vitest';
import { splitEmails } from '@/lib/email-split';

describe('splitEmails', () => {
  it('marks each email address in running text, and nothing else', () => {
    expect(splitEmails('write to privacy@podu.dev or abuse@podu.dev.')).toEqual([
      { text: 'write to ', email: false },
      { text: 'privacy@podu.dev', email: true },
      { text: ' or ', email: false },
      { text: 'abuse@podu.dev', email: true },
      { text: '.', email: false },
    ]);
    expect(splitEmails('alice.podu.dev and @handle')).toEqual([{ text: 'alice.podu.dev and @handle', email: false }]);
    expect(splitEmails('')).toEqual([]);
  });

  it('keeps a sentence full stop out of the address', () => {
    expect(splitEmails('support@podu.dev.')).toEqual([
      { text: 'support@podu.dev', email: true },
      { text: '.', email: false },
    ]);
  });

  it('never changes the text', () => {
    const t = 'A a.b@podu.dev, B (legal@podu.dev) C';
    expect(splitEmails(t).map((p) => p.text).join('')).toBe(t);
  });
});
