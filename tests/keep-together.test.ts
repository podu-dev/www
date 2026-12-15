import { describe, expect, it } from 'vitest';
import { keepTokens, linkTail } from '@/lib/keep-together';

describe('keepTokens', () => {
  it('marks a word joined to a number by a hyphen (a postcode) as one unbreakable token, and nothing else', () => {
    expect(keepTokens('Farmgate C/A, Tejgaon, Dhaka-1215, Bangladesh.')).toEqual([
      { text: 'Farmgate C/A, Tejgaon, ', keep: false },
      { text: 'Dhaka-1215', keep: true },
      { text: ', Bangladesh.', keep: false },
    ]);
    expect(keepTokens('my-app and two-part words')).toEqual([{ text: 'my-app and two-part words', keep: false }]);
    expect(keepTokens('')).toEqual([]);
  });

  it('keeps a number-word compound, "Let\'s Encrypt" and the address parts "Suite 501" / "Level 4" on one line', () => {
    const kept = (t: string) => keepTokens(t).filter((p) => p.keep).map((p) => p.text);
    expect(kept('Logs are kept 48 hours, history for a 30-day window, copies 14-day and 48-hour.')).toEqual(['30-day', '14-day', '48-hour']);
    expect(kept("Use Let's Encrypt or Let’s Encrypt, as you like.")).toEqual(["Let's Encrypt", 'Let’s Encrypt']);
    expect(kept('Suite 501, Level 4, Mahabub Plaza, Indira Road, Farmgate C/A, Tejgaon, Dhaka-1215, Bangladesh')).toEqual([
      'Suite 501',
      'Level 4',
      'Dhaka-1215',
    ]);
    // Only the compound itself: not the end of a longer token, and no other words.
    expect(kept('IPv4-only, 30 days, Lets Encrypt, level 4, Suite501')).toEqual([]);
  });

  it('keeps a hyphenated compound of three or more words ("step-by-step") on one line, but not a two-word one', () => {
    const kept = (t: string) => keepTokens(t).filter((p) => p.keep).map((p) => p.text);
    expect(keepTokens('For step-by-step setup, see the guides.')).toEqual([
      { text: 'For ', keep: false },
      { text: 'step-by-step', keep: true },
      { text: ' setup, see the guides.', keep: false },
    ]);
    expect(kept('Step-by-step guides, no denial-of-service, a DNS-over-HTTPS resolver, command-and-control.')).toEqual([
      'Step-by-step',
      'denial-of-service',
      'DNS-over-HTTPS',
      'command-and-control',
    ]);
    // Two-part words and a hyphen at either end stay as they were; part of a longer token is not split off.
    expect(kept('my-app, built-in, -by-step, step-by-, step-by-step-')).toEqual([]);
  });

  it('never changes the text', () => {
    const t = "A Dhaka-1215 B SW-1 C 30-day Let's Encrypt Suite 501, Level 4, step-by-step.";
    expect(keepTokens(t).map((p) => p.text).join('')).toBe(t);
  });
});

describe('linkTail', () => {
  it('keeps the last two words of a link together, so a link never leaves one word alone on a line', () => {
    expect(linkTail('How long we keep it')).toEqual({ head: 'How long we ', tail: 'keep it' });
    expect(linkTail('the rules')).toEqual({ head: '', tail: 'the rules' });
    expect(linkTail('GitHub')).toEqual({ head: '', tail: 'GitHub' });
  });
});

describe('linkTail with a word count', () => {
  it('keeps the last n words together (a sentence end such as "belongs to someone.")', () => {
    expect(linkTail(' already belongs to someone.', 3)).toEqual({ head: ' already ', tail: 'belongs to someone.' });
    expect(linkTail('to someone.', 3)).toEqual({ head: '', tail: 'to someone.' });
  });
});
