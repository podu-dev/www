import type { NavLink } from '@/content/types';
import { GUIDES_LINK, HTTPS_NAV_LINK } from './header-nav';

type Group = { title: string; links: readonly NavLink[] };

/** The www-only page with the monthly takedown and release counts. */
export const TRANSPARENCY_LINK: NavLink = { href: '/transparency', label: 'Transparency' };

/** The comparison with other free subdomain services (www only, so the exported content doesn't list it). */
export const COMPARE_LINK: NavLink = { href: '/compare', label: 'Compare' };

/** The links that open the footer list, with the header's short labels: Guides, HTTPS, Compare. */
export const FOOTER_LEAD_LINKS: readonly NavLink[] = [GUIDES_LINK, HTTPS_NAV_LINK, COMPARE_LINK];

/**
 * The footer's one list of links (no headings): Guides, HTTPS and Compare, then the rules and policies group from the
 * content (the group that holds /abuse, else the last one) with the transparency page right after /abuse. The other
 * content groups (Product) are not shown: their pages are in the header. A link is listed once; the input is not changed.
 */
export function footerLinks(groups: readonly Group[]): NavLink[] {
  const policies = (groups.find((g) => g.links.some((l) => l.href === '/abuse')) ?? groups[groups.length - 1])?.links ?? [];
  const at = policies.findIndex((l) => l.href === '/abuse');
  const withTransparency = at < 0 ? [...policies] : [...policies.slice(0, at + 1), TRANSPARENCY_LINK, ...policies.slice(at + 1)];
  const seen = new Set<string>();
  return [...FOOTER_LEAD_LINKS, ...withTransparency].filter((l) => !seen.has(l.href) && seen.add(l.href));
}

/** Columns for two balanced rows of `n` links: the first row holds the extra one when `n` is odd. */
export function footerColumns(n: number): number {
  return Math.max(1, Math.ceil(n / 2));
}
