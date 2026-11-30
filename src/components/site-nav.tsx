'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { isCurrentSection } from '@/lib/nav-current';
import type { SiteHref } from '@/lib/site-href';

export type NavItem = SiteHref & { label: string };

type Props = { links: NavItem[]; className?: string; onFollow?: () => void };
type SiteNavProps = Omit<Props, 'onFollow'> & {  label: string };

export function NavLinks({ links, onFollow }: Omit<Props, 'className'>) {
  const pathname = usePathname();
  return links.map((l) => {
    const current = l.kind === 'www' && isCurrentSection(l.href, pathname) ? ('page' as const) : undefined;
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

export function SiteNav({ links, label, className }: SiteNavProps) {
  return (
    <nav aria-label={label} className={className}>
      <NavLinks links={links} />
    </nav>
  );
}
