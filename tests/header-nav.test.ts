import { describe, expect, it } from 'vitest';
import { SITE } from '@/content';
import { FOOTER_LEAD_LINKS, TRANSPARENCY_LINK, footerColumns, footerLinks } from '@/lib/footer-groups';
import { HTTPS_NAV_LINK, headerNav } from '@/lib/header-nav';

const NAV = [
  { href: '/#how', label: 'How it works' },
  { href: '/guides', label: 'Host guides' },
  { href: '/lookup', label: 'Look up a pod' },
  { href: '/rules', label: 'Rules' },
  { href: 'https://dash.podu.dev/pods', label: 'My Pods' },
];

describe('headerNav', () => {
  it('relabels the guides link "Guides" and puts HTTPS right after it', () => {
    expect(headerNav(NAV)).toEqual([
      { href: '/#how', label: 'How it works' },
      { href: '/guides', label: 'Guides' },
      { href: '/guides/https', label: 'HTTPS' },
      { href: '/lookup', label: 'Look up a pod' },
      { href: '/rules', label: 'Rules' },
      { href: 'https://dash.podu.dev/pods', label: 'My Pods' },
    ]);
    expect(HTTPS_NAV_LINK).toEqual({ href: '/guides/https', label: 'HTTPS' });
  });

  it('does not change its input, and adds HTTPS only once', () => {
    const copy = structuredClone(NAV);
    const once = headerNav(NAV);
    expect(NAV).toEqual(copy);
    expect(headerNav(once)).toEqual(once);
  });

  it('leaves a nav without a guides link alone', () => {
    const nav = NAV.filter((l) => l.href !== '/guides');
    expect(headerNav(nav)).toEqual(nav);
  });

  it('gives the exported nav: How it works | Guides | HTTPS | Look up a pod | Rules', () => {
    expect(headerNav(SITE.nav).filter((l) => l.href.startsWith('/')).map((l) => l.label)).toEqual(['How it works', 'Guides', 'HTTPS', 'Look up a pod', 'Rules']);
  });
});

describe('footerLinks: one list for the footer', () => {
  const groups = [
    { title: 'Product', links: [NAV[0], NAV[1], { href: '/faq', label: 'FAQ' }] },
    { title: 'Rules and policies', links: [{ href: '/rules', label: 'Rules' }, { href: '/abuse', label: 'Report abuse' }] },
  ];

  it('puts Guides, HTTPS and Compare first, then the rules and policies links with Transparency after /abuse', () => {
    expect(footerLinks(groups)).toEqual([
      { href: '/guides', label: 'Guides' },
      { href: '/guides/https', label: 'HTTPS' },
      { href: '/compare', label: 'Compare' },
      { href: '/rules', label: 'Rules' },
      { href: '/abuse', label: 'Report abuse' },
      { href: '/transparency', label: 'Transparency' },
    ]);
    expect(FOOTER_LEAD_LINKS[1]).toBe(HTTPS_NAV_LINK);
  });

  it('adds nothing twice, leaves out the Product group, and does not change its input', () => {
    const copy = structuredClone(groups);
    const withAll = [{ title: 'Rules and policies', links: [{ href: '/compare', label: 'Compare' }, ...groups[1].links, TRANSPARENCY_LINK] }];
    expect(footerLinks(withAll).map((l) => l.href)).toEqual(['/guides', '/guides/https', '/compare', '/rules', '/abuse', '/transparency']);
    expect(footerLinks(groups).some((l) => l.href === '/faq' || l.href === '/#how')).toBe(false);
    expect(groups).toEqual(copy);
  });

  it('gives the exported content ten links in two rows of five', () => {
    expect(footerLinks(SITE.footer.groups).map((l) => l.label)).toEqual([
      'Guides', 'HTTPS', 'Compare', 'Rules', 'Acceptable use',
      'Terms', 'Privacy', 'Security', 'Report abuse', 'Transparency',
    ]);
  });

  it('splits any number of links into two balanced rows', () => {
    expect([1, 2, 3, 9, 10, 11].map(footerColumns)).toEqual([1, 1, 2, 5, 5, 6]);
  });
});
