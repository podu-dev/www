import { SITE } from '@/content';
import { footerGroups } from '@/lib/footer-groups';
import { EmailOff } from './email';
import { SmartLink } from './smart-link';
import { Wordmark } from './wordmark';
import styles from './site-footer.module.css';

export function SiteFooter() {
  const { description, note } = SITE.footer;
  const groups = footerGroups(SITE.footer.groups);
  const links = (groups.find((g) => g.links.some((l) => l.href === '/abuse')) ?? groups[groups.length - 1])?.links ?? [];
  return (
    <footer className={styles.footer}>
      <div className={styles.inner}>
        <div className={styles.brand}>
          <Wordmark tone="ink" width={88} />
          <p className={styles.description}>{description}</p>
        </div>
        <nav aria-label={SITE.chrome.footerNav} className={styles.links}>
          <ul className={styles.list}>
            {links.map(({ href: to, label }) => {
              const href = to === '/abuse' ? '/report' : to;
              return (
                <li key={href}>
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
          <SmartLink href={SITE.footer.github.href}>{SITE.footer.github.label}</SmartLink>
        </p>
      </div>
    </footer>
  );
}
