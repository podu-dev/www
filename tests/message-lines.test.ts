import { describe, expect, it } from 'vitest';
import { messageLines } from '@/lib/message-lines';

describe('messageLines', () => {
  it('sets the first sentence as the title and the rest as the line under it, word for word', () => {
    expect(messageLines('Too many checks. Wait a minute and try again.')).toEqual({ title: 'Too many checks.', sub: 'Wait a minute and try again.' });
    expect(messageLines("We couldn't check that right now. Try again.")).toEqual({ title: "We couldn't check that right now.", sub: 'Try again.' });
    expect(messageLines('Slow down! Then try again?')).toEqual({ title: 'Slow down!', sub: 'Then try again?' });
  });

  it('one sentence, or no sentence end followed by more words, is all title', () => {
    expect(messageLines('Too many checks.')).toEqual({ title: 'Too many checks.', sub: null });
    expect(messageLines('Use alice.podu.dev or e.g.this')).toEqual({ title: 'Use alice.podu.dev or e.g.this', sub: null });
    expect(messageLines('  Spaced out.  ')).toEqual({ title: 'Spaced out.', sub: null });
  });
});
