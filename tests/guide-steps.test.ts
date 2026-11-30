import { describe, expect, it } from 'vitest';
import { GUIDES } from '@/content';
import type { Parts } from '@/content/types';
import { guideRecordRows, podNameParts, poduSteps, troubleLead } from '@/lib/guide-steps';

const t = (text: string): Parts => [{ kind: 'text', text }];
const plain = (parts: Parts) => parts.map((p) => p.text).join('');

describe('poduSteps', () => {
  it('makes each paragraph a step and puts the records after the one that ends with a colon', () => {
    const r = poduSteps([t('Pick Vercel and paste the value. We create this record:')]);
    expect(r).toEqual({ steps: [{ paras: [t('Pick Vercel and paste the value. We create this record:')], records: true }], recordsAfter: false });
  });

  it('joins a one-sentence lead-in ("We create:") to the step before it', () => {
    const r = poduSteps([t('Claim the pod.'), t('Open the pod and add TXT. Paste it.'), t('We create:'), t('Then press Verify.')]);
    expect(r.steps.map((s) => s.paras.map(plain))).toEqual([['Claim the pod.'], ['Open the pod and add TXT. Paste it.', 'We create:'], ['Then press Verify.']]);
    expect(r.steps.map((s) => s.records)).toEqual([false, true, false]);
    expect(r.recordsAfter).toBe(false);
  });

  it('shows the records after the list when no paragraph introduces them', () => {
    const r = poduSteps([t('Ask for email.'), t('A person checks it.')]);
    expect(r.steps.every((s) => !s.records)).toBe(true);
    expect(r.recordsAfter).toBe(true);
  });

  it('places the records exactly once in every guide', () => {
    for (const g of GUIDES.guides) {
      const r = poduSteps(g.podu);
      expect(r.steps.filter((s) => s.records).length + (r.recordsAfter ? 1 : 0), g.slug).toBe(1);
      expect(r.steps.flatMap((s) => s.paras), g.slug).toEqual(g.podu);
    }
  });
});

describe('troubleLead', () => {
  it('finds a short lead ending in ": " and keeps every character on one side or the other', () => {
    const r = troubleLead(t('Invalid configuration: compare the record with the value.'));
    expect(r).toEqual({ lead: t('Invalid configuration:'), rest: t(' compare the record with the value.') });
  });

  it('may run through code parts', () => {
    const item: Parts = [{ kind: 'text', text: 'Vercel asks for a TXT record on ' }, { kind: 'code', text: '_vercel.podu.dev' }, { kind: 'text', text: ': open the pod.' }];
    expect(troubleLead(item)).toEqual({
      lead: [{ kind: 'text', text: 'Vercel asks for a TXT record on ' }, { kind: 'code', text: '_vercel.podu.dev' }, { kind: 'text', text: ':' }],
      rest: [{ kind: 'text', text: ' open the pod.' }],
    });
  });

  it('has no lead when a sentence ends first, the colon comes late, or a link comes before it', () => {
    expect(troubleLead(t('Port 80 closed? Get it through DNS instead: see the guide.'))).toBeNull();
    expect(troubleLead(t('Each pod needs its own webhook.'))).toBeNull();
    expect(troubleLead(t('Open https://x now.'))).toBeNull();
    expect(troubleLead(t(`${'A very long lead that goes on and on and on and on and on and on and on'}: then.`))).toBeNull();
    expect(troubleLead([{ kind: 'link', text: 'See', href: '/x' }, { kind: 'text', text: ': then.' }])).toBeNull();
  });

  it('never changes the words of any guide item', () => {
    const items = [...GUIDES.guides.flatMap((g) => g.troubleshooting), ...GUIDES.https.troubleshooting, ...GUIDES.index.trouble];
    for (const item of items) {
      const r = troubleLead(item);
      if (r) expect(plain(r.lead) + plain(r.rest)).toBe(plain(item));
    }
  });
});

describe('podNameParts', () => {
  it('splits a pod address and a sub-name of it', () => {
    expect(podNameParts('alice.podu.dev')).toEqual({ before: '', pod: 'alice', suffix: '.podu.dev' });
    expect(podNameParts('_atproto.alice.podu.dev')).toEqual({ before: '_atproto.', pod: 'alice', suffix: '.podu.dev' });
  });

  it('is null for anything else', () => {
    expect(podNameParts('example.com')).toBeNull();
    expect(podNameParts('podu.dev')).toBeNull();
  });
});

describe('guideRecordRows', () => {
  it('pairs each record with its name from the record block, and the optional note from the comment before it', () => {
    const rows = guideRecordRows(
      [
        { name: '@', type: 'CNAME', value: 'alice.github.io' },
        { name: '_c', type: 'TXT', value: 'abc', optional: true },
      ],
      'alice.podu.dev   CNAME   alice.github.io\n; optional\n_c.alice.podu.dev   TXT   "abc"',
    );
    expect(rows).toEqual([
      { name: 'alice.podu.dev', type: 'CNAME', value: 'alice.github.io', note: null },
      { name: '_c.alice.podu.dev', type: 'TXT', value: 'abc', note: 'optional' },
    ]);
  });

  it('throws when the block and the records disagree', () => {
    expect(() => guideRecordRows([{ name: '@', type: 'A', value: '203.0.113.10' }], 'alice.podu.dev   CNAME   x')).toThrow();
    expect(() => guideRecordRows([{ name: '@', type: 'A', value: '203.0.113.10' }], '')).toThrow();
  });

  it('reads every guide and the HTTPS guide steps', () => {
    for (const g of GUIDES.guides) expect(guideRecordRows(g.records, g.recordBlock), g.slug).toHaveLength(g.records.length);
    for (const s of GUIDES.https.ownServer.steps) if (s.records && s.recordBlock) expect(guideRecordRows(s.records, s.recordBlock)).toHaveLength(s.records.length);
  });
});
