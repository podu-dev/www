import { describe, expect, it } from 'vitest';
import { siteHref } from '@/lib/site-href';

const DASH = 'https://dash.example.test';
const map = (href: string) => siteHref(href, DASH);

describe('siteHref', () => {
  it('keeps public pages on www', () => {
    for (const href of ['/', '/#how', '/guides', '/guides/vercel', '/guides/https', '/faq', '/rules', '/rules#limits', '/privacy', '/terms#automated-decisions', '/acceptable-use', '/abuse', '/abuse#appeals', '/security', '/lookup', '/lookup?name=alice']) {
      expect(map(href), href).toEqual({ href, kind: 'www' });
    }
  });

  it('sends dashboard pages to the dashboard origin, keeping query and hash', () => {
    expect(map('/claim')).toEqual({ href: `${DASH}/claim`, kind: 'dash' });
    expect(map('/signin')).toEqual({ href: `${DASH}/signin`, kind: 'dash' });
    expect(map('/claim?name=alice')).toEqual({ href: `${DASH}/claim?name=alice`, kind: 'dash' });
    expect(map('/pods')).toEqual({ href: `${DASH}/pods`, kind: 'dash' });
    expect(map('/pods#email')).toEqual({ href: `${DASH}/pods#email`, kind: 'dash' });
    expect(map('/admin')).toEqual({ href: `${DASH}/admin`, kind: 'dash' });
    expect(map('/admin/users')).toEqual({ href: `${DASH}/admin/users`, kind: 'dash' });
    expect(map('/api/check?name=a')).toEqual({ href: `${DASH}/api/check?name=a`, kind: 'dash' });
    expect(map('/report')).toEqual({ href: `${DASH}/report`, kind: 'dash' });
  });

  it('sends the report form on /abuse to /report on the dashboard, keeping the pod', () => {
    expect(map('/abuse#report')).toEqual({ href: `${DASH}/report`, kind: 'dash' });
    expect(map('/abuse?pod=alice#report')).toEqual({ href: `${DASH}/report?pod=alice`, kind: 'dash' });
    expect(map('/abuse?pod=a%20b#report')).toEqual({ href: `${DASH}/report?pod=a%20b`, kind: 'dash' });
  });

  it('does not treat look-alike paths as dashboard paths', () => {
    expect(map('/claimed')).toEqual({ href: '/claimed', kind: 'www' });
    expect(map('/podsx')).toEqual({ href: '/podsx', kind: 'www' });
    expect(map('/apis')).toEqual({ href: '/apis', kind: 'www' });
  });

  it('treats files on www (not pages) as plain links, so nothing tries to prefetch them as pages', () => {
    expect(map('/.well-known/security.txt')).toEqual({ href: '/.well-known/security.txt', kind: 'file' });
    expect(map('/sitemap.xml')).toEqual({ href: '/sitemap.xml', kind: 'file' });
  });

  it('leaves anchors and mail links alone', () => {
    expect(map('#email')).toEqual({ href: '#email', kind: 'other' });
    expect(map('mailto:abuse@podu.dev')).toEqual({ href: 'mailto:abuse@podu.dev', kind: 'other' });
  });

  it('marks other sites as external and turns www links into paths', () => {
    expect(map('https://github.com/podu-dev/app')).toEqual({ href: 'https://github.com/podu-dev/app', kind: 'external' });
    expect(map('https://www.podu.dev/rules#limits')).toEqual({ href: '/rules#limits', kind: 'www' });
    expect(map('https://www.podu.dev')).toEqual({ href: '/', kind: 'www' });
    expect(map('https://www.podu.dev/claim')).toEqual({ href: `${DASH}/claim`, kind: 'dash' });
  });

  it('sends absolute dashboard links (as the content now writes them) to the build-time dashboard origin', () => {
    expect(map('https://dash.podu.dev/claim')).toEqual({ href: `${DASH}/claim`, kind: 'dash' });
    expect(map('https://dash.podu.dev/claim?name=')).toEqual({ href: `${DASH}/claim?name=`, kind: 'dash' });
    expect(map('https://dash.podu.dev/report?pod=a%20b')).toEqual({ href: `${DASH}/report?pod=a%20b`, kind: 'dash' });
    expect(map('https://dash.podu.dev/pods#email')).toEqual({ href: `${DASH}/pods#email`, kind: 'dash' });
    expect(map('https://dash.podu.dev')).toEqual({ href: `${DASH}/`, kind: 'dash' });
    expect(siteHref('https://dash.podu.dev/signin')).toEqual({ href: 'https://dash.podu.dev/signin', kind: 'dash' });
  });

  it('does not treat look-alike hosts as the dashboard', () => {
    expect(map('https://dash.podu.dev.evil.example/claim')).toEqual({ href: 'https://dash.podu.dev.evil.example/claim', kind: 'external' });
    expect(map('https://dash.podu.devx/claim')).toEqual({ href: 'https://dash.podu.devx/claim', kind: 'external' });
  });

  it('refuses hrefs it cannot place', () => {
    for (const bad of ['javascript:alert(1)', '//evil.example', '/\\evil.example', 'relative/path', 'http://example.com', '']) {
      expect(() => map(bad), bad).toThrow(/Unsupported link/);
    }
  });

  it('uses the build-time dashboard origin by default', () => {
    expect(siteHref('/claim').href).toBe('https://dash.podu.dev/claim');
  });
});
