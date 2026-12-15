import { describe, expect, it } from 'vitest';
import { parseLookup } from '@/lib/lookup-api';

const UNREACHABLE = { kind: 'unreachable' };
const pod = {
  name: 'alice',
  owner: 'alice-gh',
  status: 'live',
  records: { '@': { CNAME: 'alice.github.io' } },
  claimedAt: '2026-11-15T10:00:00.000Z',
  lastScan: { at: '2026-11-16T10:00:00.000Z', clean: true },
  history: [{ action: 'claimed', at: '2026-11-15T10:00:00.000Z', by: 'alice-gh' }],
  verification: [],
};

// The result card formats these dates with Intl.DateTimeFormat, which throws on an invalid date and would crash
// the page. The boundary must reject a body whose dates don't parse.
describe('parseLookup dates', () => {
  it('rejects a pod whose dates are not valid dates', () => {
    const bad = [
      { ...pod, lastScan: { at: 'not a date', clean: true } },
      { ...pod, history: [{ action: 'claimed', at: 'yesterday', by: 'alice-gh' }] },
    ];
    for (const p of bad) expect(parseLookup(200, { name: 'alice', pod: p }), JSON.stringify(p)).toEqual(UNREACHABLE);
  });
});
