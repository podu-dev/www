import { describe, expect, it } from 'vitest';
import { RULES } from '@/content';
import { SITE_NAMES, splitPods } from '@/lib/pod-split';

const pods = (text: string) => splitPods(text).filter((p) => p.pod).map((p) => p.pod);

describe('splitPods', () => {
  it('finds pod addresses in running text, sentence punctuation outside', () => {
    expect(pods('Podu gives you free name.podu.dev addresses.')).toEqual(['name']);
    expect(pods('a name under podu.dev, like alice.podu.dev. Podu creates')).toEqual(['alice']);
    expect(pods('the pod (name.podu.dev) and the page')).toEqual(['name']);
    expect(pods('add my-app.podu.dev as a custom domain')).toEqual(['my-app']);
  });

  it("leaves Podu's own sites, technical names, email addresses and URLs alone", () => {
    expect(pods('Podu runs www.podu.dev, dash.podu.dev and podu.dev.')).toEqual([]);
    expect(pods('a shared record at _vercel.podu.dev, next to')).toEqual([]);
    expect(pods('write to support@podu.dev or abuse@podu.dev.')).toEqual([]);
    expect(pods('open https://alice.podu.dev/ or alice.podu.dev/path')).toEqual([]);
    expect(pods('_atproto.alice.podu.dev and x.alice.podu.dev')).toEqual([]);
    expect(pods('alice.podu.devx and alice.podu.dev-x')).toEqual([]);
  });

  it('never changes the text', () => {
    const t = 'Like alice.podu.dev, www.podu.dev and name.podu.dev.';
    expect(splitPods(t).map((p) => p.text).join('')).toBe(t);
    expect(splitPods('')).toEqual([]);
  });

  it("knows every official site name in the content as a site, not a pod", () => {
    for (const n of RULES.officialNames.names) {
      const label = n.replace(/\.?podu\.dev$/, '');
      if (label) expect(SITE_NAMES.has(label)).toBe(true);
    }
  });
});
