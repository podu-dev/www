'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { currentSection } from '@/lib/nav-current';
import type { SiteHref } from '@/lib/site-href';

export type NavItem = SiteHref & { label: string };

type Props = { links: NavItem[]; className?: string; onFollow?: () => void };
type SiteNavProps = Omit<Props, 'onFollow'> & { /** The nav landmark's name. */ label: string };

/**
 * The header's links, with `aria-current="page"` on the section the page is in: only the most specific one, so the
 * HTTPS guide's pages mark HTTPS, not Guides as well. Used by the inline nav and the phone menu. A client component only because the root layout can't know the page's path.
 */
export function NavLinks({ links, onFollow }: Omit<Props, 'className'>) {
  const pathname = usePathname();
  const here = currentSection(
    links.filter((l) => l.kind === 'www').map((l) => l.href),
    pathname,
  );
  return links.map((l) => {
    const current = l.kind === 'www' && l.href === here ? ('page' as const) : undefined;
    return l.kind === 'www' ? (
      <Link key={l.href} href={l.href} aria-current={current} onClick={onFollow}>
        {l.label}
      </Link>
    ) : (
      <a key={l.href} href={l.href} onClick={onFollow}>
        {l.label}
      </a>
    );
  });
}

/** The inline nav, shown from 900px up (the phone menu takes over below). */
export function SiteNav({ links, label, className }: SiteNavProps) {
  return (
    <nav aria-label={label} className={className}>
      <NavLinks links={links} />
    </nav>
  );
}
