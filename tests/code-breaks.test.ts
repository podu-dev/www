import { describe, expect, it } from 'vitest';
import { codePieces } from '@/lib/code-breaks';

/** `|` marks a break hint, `[…]` a piece kept on one line. */
const join = (text: string) =>
  codePieces(text)
    .map((p) => (p.kind === 'wbr' ? '|' : p.kind === 'keep' ? `[${p.text}]` : p.text))
    .join('');

const plain = (text: string) =>
  codePieces(text)
    .map((p) => (p.kind === 'wbr' ? '' : p.text))
    .join('');

describe('codePieces', () => {
  it('keeps a short word whole: a line breaks at the spaces between words first', () => {
    expect(join('v=spf1 include:spf.improvmx.com ~all')).toBe('[v=spf1] [include:spf.improvmx.com] [~all]');
    expect(join('alice.podu.dev')).toBe('[alice.podu.dev]');
    expect(join('--nginx')).toBe('[--nginx]');
    expect(join('10 mx1.improvmx.com')).toBe('[10] [mx1.improvmx.com]');
  });

  it('breaks a long URL before a single "/" (never inside "//"), each part whole', () => {
    expect(join('https://codeberg.org/alice/pages.git')).toBe('[https://codeberg.org]|[/alice]|[/pages.git]');
  });

  it('breaks after "=" and ",", keeping each part whole', () => {
    expect(join('vc-domain-verify=alice.podu.dev,abc123')).toBe('[vc-domain-verify=]|[alice.podu.dev,]|[abc123]');
    // A short end ("abc") stays with the part before it.
    expect(join('vc-domain-verify=alice.podu.dev,abc')).toBe('[vc-domain-verify=]|[alice.podu.dev,abc]');
  });

  it('breaks a long name BEFORE a dot, so the dot starts the next line and no short tail like "com" is left', () => {
    expect(join('d1d4fc829fe7bc7c.vercel-dns-017.com')).toBe('[d1d4fc829fe7bc7c]|[.vercel-dns-017.com]');
    // A part longer than a phone line breaks after a hyphen, each label whole.
    expect(join('_github-challenge-yourorg.alice.podu.dev')).toBe('[_github-]|[challenge-]|[yourorg]|[.alice.podu.dev]');
  });

  it('never offers a break that leaves a part of 4 characters or fewer at the end', () => {
    for (const v of ['d1d4fc829fe7bc7c.vercel-dns-017.com', `${'a'.repeat(34)}.git`, `https://example.org/${'a'.repeat(23)}/x`]) {
      const pieces = codePieces(v);
      const at = pieces.map((p) => p.kind).lastIndexOf('wbr');
      const tail = pieces.slice(at + 1).map((p) => (p.kind === 'wbr' ? '' : p.text)).join('');
      expect(tail.length).toBeGreaterThan(4);
    }
    expect(join(`${'a'.repeat(34)}.git`)).not.toContain('|');
  });

  it('a word too long to keep whole breaks after a hyphen, never inside a label', () => {
    expect(join(`${'a'.repeat(15)}-${'b'.repeat(15)}`)).toBe(`[${'a'.repeat(15)}-]|[${'b'.repeat(15)}]`);
    // /guides/github-pages step 2 at 320px: "_github-pages-" / "challenge-alice", never "…challenge-al" / "ice".
    expect(join('_github-pages-challenge-alice')).toBe('[_github-]|[pages-]|[challenge-]|[alice]');
    // A run of hyphens stays with the label before it ("my--" / "app"), never split inside the run.
    expect(join(`${'a'.repeat(14)}--${'b'.repeat(14)}`)).toBe(`[${'a'.repeat(14)}--]|[${'b'.repeat(14)}]`);
    // No break that leaves 4 characters or fewer at the end ("-com" stays with the label before it).
    expect(join(`${'a'.repeat(12)}-${'b'.repeat(12)}-com`)).toBe(`[${'a'.repeat(12)}-]|[${'b'.repeat(12)}-com]`);
    // A label longer than a phone line itself is left to the element's overflow-wrap (last resort).
    expect(join(`${'z'.repeat(30)}-ok-alice`)).toBe(`${'z'.repeat(30)}-|[ok-]|[alice]`);
  });

  it('never keeps a long hyphen run or chain on one line (user TXT values must still wrap, not be cut off)', () => {
    const run = `x${'-'.repeat(300)}y`;
    const chain = 'a-b-c-d-e-f-g-h-i-j-k-l-m-n-o-p-q-r-s-t-u-v-w-x-y-z';
    for (const v of [run, chain, `ok.${run}.ok`, `${'z'.repeat(80)}`]) {
      const keeps = codePieces(v).filter((p) => p.kind === 'keep');
      for (const k of keeps) expect(k.kind === 'keep' && k.text.length).toBeLessThanOrEqual(24);
      expect(plain(v)).toBe(v);
    }
    // A 300-hyphen run (no break leaves "y" alone) is one long part: nothing keeps it together.
    expect(codePieces(run).filter((p) => p.kind === 'keep')).toEqual([]);
  });

  it('never changes the text: the pieces read back byte for byte', () => {
    for (const v of [
      'd1d4fc829fe7bc7c.vercel-dns-017.com',
      'vc-domain-verify=vc.podu.dev,mock123',
      'did=did:plc:abc',
      '',
      '-',
      'a b-c',
      '  two  spaces ',
      'v=DKIM1; k=rsa; p=MIGfMA0GCSqGSIb3DQEBAQUAexample',
      'https://codeberg.org/alice/pages.git',
    ]) {
      expect(plain(v)).toBe(v);
    }
  });
});
