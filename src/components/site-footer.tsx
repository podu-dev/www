import type { CSSProperties } from 'react';
import { SITE } from '@/content';
import { GITHUB_STAR } from '@/content-www/github-star';
import { footerColumns, footerLinks } from '@/lib/footer-groups';
import { EmailOff } from './email';
import { SmartLink } from './smart-link';
import { Wordmark } from './wordmark';
import styles from './site-footer.module.css';

/** Star icon (Lucide `star`, 14px, 1.75 stroke), outline only: decoration beside the words. */
function StarIcon() {
  return (
    <svg className={styles.starIcon} width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      <path d="M11.525 2.295a.53.53 0 0 1 .95 0l2.31 4.679a2.123 2.123 0 0 0 1.595 1.16l5.166.756a.53.53 0 0 1 .294.904l-3.736 3.638a2.123 2.123 0 0 0-.611 1.878l.882 5.14a.53.53 0 0 1-.771.56l-4.618-2.428a2.122 2.122 0 0 0-1.973 0L6.396 21.01a.53.53 0 0 1-.77-.56l.881-5.139a2.122 2.122 0 0 0-.611-1.879L2.16 9.795a.53.53 0 0 1 .294-.906l5.165-.755a2.122 2.122 0 0 0 1.597-1.16z" />
    </svg>
  );
}

/** The footer on every page: wordmark and one line, one list of links in two rows, then the licence note with the support address and a "Star on GitHub" pill for the app repo (the operator's name and address are on the policy pages). */
export function SiteFooter() {
  const { description, note } = SITE.footer;
  const links = footerLinks(SITE.footer.groups);
  // Two balanced rows from 600px: the column count follows the link count (see site-footer.module.css).
  const cols = { '--cols': footerColumns(links.length) } as CSSProperties;
  return (
    <footer className={styles.footer}>
      <div className={styles.inner}>
        <div className={styles.brand}>
          <Wordmark tone="ink" width={88} />
          <p className={styles.description}>{description}</p>
        </div>
        {/* One list with no heading (no Product column): Guides, HTTPS and Compare, then the rules and policies. */}
        <nav aria-label={SITE.chrome.footerNav} className={styles.links}>
          <ul className={styles.list} style={cols}>
            {links.map(({ href: to, label }) => {
              // "Report abuse" opens the report form on the dashboard; the abuse policy is linked from the policy pages.
              const href = to === '/abuse' ? '/report' : to;
              return (
                <li key={href}>
                  {/* No prefetch: on a short page the footer is in view at once, and prefetching every page it links
                      to (their data and scripts) competes with the page itself on a phone. */}
                  <SmartLink href={href} prefetch={false}>
                    {label}
                  </SmartLink>
                </li>
              );
            })}
          </ul>
        </nav>
      </div>
      <div className={styles.bottom}>
        <p>{note}</p>
        <p className={styles.contact}>
          <EmailOff>
            <a href={`mailto:${SITE.contacts.support}`}>{SITE.contacts.support}</a>
          </EmailOff>
          {/* The tap box is the 44px link; the outlined pill is drawn inside it. Same tab, no star count (no request to GitHub). */}
          <SmartLink href={SITE.urls.appRepo} className={styles.star}>
            <span className={styles.pill}>
              <StarIcon />
              {GITHUB_STAR.footer.text}
            </span>
          </SmartLink>
        </p>
      </div>
    </footer>
  );
}
