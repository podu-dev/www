import Link from 'next/link';
import { SITE } from '@/content';
import { siteHref } from '@/lib/site-href';
import { Wordmark } from './wordmark';
import { SiteHeaderMenu } from './site-header-menu';
import { SiteNav } from './site-nav';
import styles from './site-header.module.css';
import btn from './button.module.css';

export function headerLinks(nav: { href: string; label: string }[] = SITE.nav, signIn: { href: string; label: string } = SITE.signIn) {
  const pages = nav.map(({ href, label }) => ({ label, ...siteHref(href) })).filter((l) => l.kind !== 'dash');
  return [...pages, { label: signIn.label, ...siteHref(signIn.href) }];
}

export function SiteHeader() {
  const claim = siteHref(SITE.claim.href);
  const links = headerLinks();
  return (
    <header className={styles.header}>
      <div className={styles.inner}>
        <Link href="/" aria-label={SITE.chrome.home} className={styles.logo}>
          <Wordmark tone="ink" width={76} />
        </Link>
        <SiteNav links={links} label={SITE.chrome.mainNav} className={styles.nav} />
        <a href={claim.href} className={`${btn.primary} ${styles.claim}`} aria-label={SITE.claim.label}>
          <span className={styles.claimFull} aria-hidden="true">
            {SITE.claim.label}
          </span>
          <span className={styles.claimShort} aria-hidden="true">
            {SITE.claim.short}
          </span>
        </a>
        <SiteHeaderMenu links={links} labels={{ menu: SITE.chrome.menu, nav: SITE.chrome.mainNav }} />
      </div>
    </header>
  );
}
