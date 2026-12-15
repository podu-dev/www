import type { NavLink } from '@/content/types';

/** The guides index, as the header and footer name it. */
const GUIDES_HREF = '/guides';
const GUIDES_LABEL = 'Guides';
export const GUIDES_LINK: NavLink = { href: GUIDES_HREF, label: GUIDES_LABEL };

/** The HTTPS guide in the header and footer, right after Guides (its sub pages exist only on www, so the exported nav doesn't list it). */
export const HTTPS_NAV_LINK: NavLink = { href: '/guides/https', label: 'HTTPS' };

/**
 * Puts `link` right after the /guides link, unless the links already have its href. Unchanged when there is no
 * /guides link.
 */
export function afterGuides(links: readonly NavLink[], link: NavLink): NavLink[] {
  const at = links.findIndex((l) => l.href === GUIDES_HREF);
  if (at < 0 || links.some((l) => l.href === link.href)) return [...links];
  return [...links.slice(0, at + 1), link, ...links.slice(at + 1)];
}

/**
 * The header's links from the content's nav: the guides index is called "Guides" and the HTTPS guide follows it. The
 * input is not changed.
 */
export function headerNav(nav: readonly NavLink[]): NavLink[] {
  const relabelled = nav.map((l) => (l.href === GUIDES_HREF ? { ...l, label: GUIDES_LABEL } : l));
  return afterGuides(relabelled, HTTPS_NAV_LINK);
}
