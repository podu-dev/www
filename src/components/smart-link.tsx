import Link from 'next/link';
import type { ReactNode } from 'react';
import { siteHref } from '@/lib/site-href';
import { EmailOff } from './email';

type Props = {
  href: string;
  className?: string;
  title?: string;
  ariaLabel?: string;
  prefetch?: false;
  children: ReactNode;
};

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
  return to.href.startsWith('mailto:') ? <EmailOff>{link}</EmailOff> : link;
}
