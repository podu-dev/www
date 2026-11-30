import type { NavLink } from '@/content/types';

type Group = { title: string; links: NavLink[] };

export const TRANSPARENCY_LINK: NavLink = { href: '/transparency', label: 'Transparency' };

export function footerGroups(groups: readonly Group[]): Group[] {
  const has = groups.some((g) => g.links.some((l) => l.href === TRANSPARENCY_LINK.href));
  return groups.map((g) => {
    const at = g.links.findIndex((l) => l.href === '/abuse');
    if (has || at < 0) return g;
    return { ...g, links: [...g.links.slice(0, at + 1), TRANSPARENCY_LINK, ...g.links.slice(at + 1)] };
  });
}
