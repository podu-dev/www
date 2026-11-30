import { describe, expect, it } from 'vitest';
import { reportHref } from '@/lib/report-href';
import { oldHashTarget } from '@/lib/old-hashes';
import guides from '@content/guides.json';

describe('reportHref', () => {
  it('goes to the report form on the dashboard', () => {
    expect(reportHref('')).toBe('https://dash.podu.dev/report');
    expect(reportHref('?other=1')).toBe('https://dash.podu.dev/report');
  });
  it('passes an old ?pod= on, encoded', () => {
    expect(reportHref('?pod=alice')).toBe('https://dash.podu.dev/report?pod=alice');
    expect(reportHref('?pod=a%26b')).toBe('https://dash.podu.dev/report?pod=a%26b');
  });
});

describe('oldHashTarget', () => {
  const map = guides.oldHashes;
  it('maps old /guides#<id> links to the guide pages, with the map from the content export', () => {
    expect(oldHashTarget('#server', map)).toBe('/guides/own-server');
    expect(oldHashTarget('#vercel', map)).toBe('/guides/vercel');
    expect(oldHashTarget('#trouble', map)).toBeNull();
    expect(oldHashTarget('#constructor', map)).toBeNull();
    expect(oldHashTarget('', map)).toBeNull();
  });
  it('every old hash points at a guide that exists', () => {
    const slugs = new Set(guides.guides.map((g) => g.slug));
    for (const slug of Object.values(map)) expect(slugs.has(slug), slug).toBe(true);
  });
});
