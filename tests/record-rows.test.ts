import { describe, expect, it } from 'vitest';
import { lookupRows, pointsAt, recordNameParts, verificationRows } from '@/lib/record-rows';

describe('lookupRows', () => {
  it('lists one row per value in JSON order, with @ as the pod and sub-names under it', () => {
    const rows = lookupRows('alice', {
      '@': { A: ['203.0.113.10', '203.0.113.11'], TXT: ['v=spf1 -all'] },
      _atproto: { TXT: ['did=did:plc:abc'] },
    });
    expect(rows).toEqual([
      { name: 'alice', type: 'A', value: '203.0.113.10' },
      { name: 'alice', type: 'A', value: '203.0.113.11' },
      { name: 'alice', type: 'TXT', value: 'v=spf1 -all' },
      { name: '_atproto.alice', type: 'TXT', value: 'did=did:plc:abc' },
    ]);
  });

  it('reads a single string value and an MX value as "priority host"', () => {
    expect(lookupRows('bob', { '@': { CNAME: 'bob.github.io', MX: [{ priority: 10, host: 'mx1.example.net' }] } })).toEqual([
      { name: 'bob', type: 'CNAME', value: 'bob.github.io' },
      { name: 'bob', type: 'MX', value: '10 mx1.example.net' },
    ]);
  });

  it('skips empty values and empty sets', () => {
    expect(lookupRows('c', { '@': { TXT: ['', 'x'] }, empty: {}, gone: null as unknown as Record<string, unknown> })).toEqual([
      { name: 'c', type: 'TXT', value: 'x' },
    ]);
  });
});

describe('pointsAt', () => {
  it('is true for non-TXT rows on the pod name only', () => {
    expect(pointsAt('alice', { name: 'alice', type: 'CNAME', value: 'x' })).toBe(true);
    expect(pointsAt('alice', { name: 'alice', type: 'MX', value: '10 x' })).toBe(true);
    expect(pointsAt('alice', { name: 'alice', type: 'TXT', value: 'x' })).toBe(false);
    expect(pointsAt('alice', { name: '_x.alice', type: 'CNAME', value: 'x' })).toBe(false);
  });
});

describe('verificationRows', () => {
  it('shows shared values as TXT rows with their full name', () => {
    expect(verificationRows([{ name: '_vercel.podu.dev', value: 'vc-domain-verify=alice.podu.dev,abc' }])).toEqual([
      { name: '_vercel.podu.dev', type: 'TXT', value: 'vc-domain-verify=alice.podu.dev,abc' },
    ]);
  });
});

describe('recordNameParts', () => {
  it('offers a break before each dot, but keeps the zone "podu.dev" whole', () => {
    expect(recordNameParts('_vercel.podu.dev')).toEqual(['_vercel', '.podu.dev']);
    expect(recordNameParts('_atproto.alice')).toEqual(['_atproto', '.alice']);
    expect(recordNameParts('_acme-challenge.alice.podu.dev')).toEqual(['_acme-challenge', '.alice', '.podu.dev']);
    expect(recordNameParts('alice')).toEqual(['alice']);
    expect(recordNameParts('')).toEqual([]);
  });

  it('never changes the name', () => {
    for (const n of ['_vercel.podu.dev', 'a..b', '.x', 'x.', 'mail._domainkey.alice']) expect(recordNameParts(n).join('')).toBe(n);
  });
});
