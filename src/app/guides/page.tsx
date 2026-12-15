import Link from 'next/link';
import { GuideRich as Rich } from './guide-rich';
import { GUIDES } from '@/content';
import { pageMetadata } from '@/lib/seo';
import { OldHashRedirect } from './hash-redirect';
import { TroubleList } from './trouble';
import s from './guides.module.css';

const I = GUIDES.index;

export const metadata = pageMetadata({ path: I.path, title: I.title, description: I.description });

/**
 * The guides index: one section per content group, each guide a card (host name, one line, record type tags) whose
 * whole surface is its link. Old `/guides#<id>` links are sent on to the guide's own page.
 */
export default function GuidesPage() {
  return (
    <div className={s.index}>
      <OldHashRedirect map={GUIDES.oldHashes} />
      <header className={s.indexHead}>
        <h1 className={s.title}>{I.title}</h1>
        <p className={s.lede}>{I.lead}</p>
        <p className={s.callout}>
          <svg className={s.calloutIcon} width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <rect x="3" y="11" width="18" height="11" rx="2" />
            <path d="M7 11V7a5 5 0 0 1 10 0v4" />
          </svg>
          <span>
            <Rich parts={I.callout} />
          </span>
        </p>
      </header>

      {GUIDES.groups.map((group) => {
        const guides = GUIDES.guides.filter((g) => g.group === group.id);
        const headingId = `group-${group.id}`;
        return (
          <section key={group.id} aria-labelledby={headingId} className={s.group}>
            <div className={s.groupHead}>
              <h2 id={headingId} className={s.h2}>
                {group.title}
              </h2>
              <p className={s.groupIntro}>{group.intro}</p>
            </div>
            <ul className={s.cards}>
              {guides.map((g) => (
                <li key={g.slug} className={s.card}>
                  <h3 className={s.cardName}>
                    <Link href={g.path} className={s.cardLink}>
                      {g.label}
                    </Link>
                  </h3>
                  <p className={s.cardSummary}>
                    <Rich parts={g.summary} />
                  </p>
                  {g.recordTypes.length > 0 && (
                    <p className={s.cardTags}>
                      {g.recordTypes.map((t) => (
                        <span key={t} className={s.tag}>
                          {t}
                        </span>
                      ))}
                    </p>
                  )}
                </li>
              ))}
            </ul>
          </section>
        );
      })}

      <p className={s.groupIntro}>
        Choosing between free subdomain services? See <Link href="/compare">Podu compared with is-a.dev, DuckDNS and FreeDNS</Link>.
      </p>

      <TroubleList className={s.checks} id="trouble" title={I.troubleTitle} items={I.trouble} stillStuck={I.stillStuck} />
    </div>
  );
}
