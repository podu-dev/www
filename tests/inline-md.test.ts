import { describe, expect, it } from 'vitest';
import { md, mdText } from '@/lib/inline-md';

describe('md', () => {
  it('splits text, code, bold, emphasis and links in order', () => {
    expect(md('Run `curl -I http://alice.podu.dev`, **not** the *other* one, see [A2](/guides/https/web-check#a2).')).toEqual([
      { kind: 'text', text: 'Run ' },
      { kind: 'code', text: 'curl -I http://alice.podu.dev' },
      { kind: 'text', text: ', ' },
      { kind: 'strong', text: 'not' },
      { kind: 'text', text: ' the ' },
      { kind: 'em', text: 'other' },
      { kind: 'text', text: ' one, see ' },
      { kind: 'link', text: 'A2', href: '/guides/https/web-check#a2' },
      { kind: 'text', text: '.' },
    ]);
  });

  it('turns apostrophes in prose typographic and leaves code exactly as written', () => {
    expect(md("You'll run `echo 'hi'` with **Let's Encrypt**")).toEqual([
      { kind: 'text', text: 'You’ll run ' },
      { kind: 'code', text: "echo 'hi'" },
      { kind: 'text', text: ' with ' },
      { kind: 'strong', text: 'Let’s Encrypt' },
    ]);
  });

  it('keeps a "*" inside code and a lone "*" in text', () => {
    expect(md('A wildcard (`*.alice.podu.dev`) and 2 * 3')).toEqual([
      { kind: 'text', text: 'A wildcard (' },
      { kind: 'code', text: '*.alice.podu.dev' },
      { kind: 'text', text: ') and 2 * 3' },
    ]);
  });

  it('gives plain text for a line without marks, and mdText reads it back', () => {
    expect(md('Save.')).toEqual([{ kind: 'text', text: 'Save.' }]);
    expect(mdText(md('Open **dash.podu.dev** › **My Pods**'))).toBe('Open dash.podu.dev › My Pods');
  });
});
