import Link from 'next/link';
import type { ReactNode } from 'react';
import { siteHref } from '@/lib/site-href';
import { EmailOff } from './email';

type Props = {
  href: string;
  className?: string;
  title?: string;
  ariaLabel?: string;
  /** false: a page of this site is not prefetched when the link scrolls into view (footer links: ten pages at once). */
  prefetch?: false;
  children: ReactNode;
};

/**
 * A link from the content files, sent where it lives now (see siteHref): pages of this site use next/link, the
 * dashboard and anchors are plain links, other sites get rel="noopener"; a mail link sits inside EmailOff.
 */
export function SmartLink({ href, className, title, ariaLabel, prefetch, children }: Props) {
  const to = siteHref(href);
  if (to.kind === 'www') {
    return (
      <Link href={to.href} className={className} title={title} aria-label={ariaLabel} prefetch={prefetch}>
        {children}
      </Link>
    );
  }
  const link = (
    <a href={to.href} className={className} title={title} aria-label={ariaLabel} {...(to.kind === 'external' ? { rel: 'noopener' } : {})}>
      {children}
    </a>
  );
  // A mail link keeps its address (the host would otherwise rewrite it).
  return to.href.startsWith('mailto:') ? <EmailOff>{link}</EmailOff> : link;
}
