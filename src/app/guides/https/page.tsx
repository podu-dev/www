import Link from 'next/link';
import { GuideRich as Rich } from '../guide-rich';
import { GUIDES } from '@/content';
import { DIY_OVERVIEW, DIY_PAGES } from '@/content-www/https-diy';
import { OTHER_CAS_CARD } from '@/content-www/https-other-cas';
import { guideRecordRows } from '@/lib/guide-steps';
import { pageMetadata } from '@/lib/seo';
import { GuideLayout } from '../guide-layout';
import { RecordBlock } from '../record-block';
import { TroubleList } from '../trouble';
import s from '../guides.module.css';
import { DiyBlocks, DiyRich } from './diy-blocks';

const G = GUIDES.https;
const P = GUIDES.page;
const I = GUIDES.index;

export const metadata = pageMetadata({ path: G.path, title: G.title, description: G.description });

/**
 * /guides/https: who issues a pod's certificate (the exported content), then "Do it yourself" with a card for each of
 * the four pages under it and one for the other free CAs. A static route, so it wins over /guides/[slug].
 */
export default function HttpsGuidePage() {
  return (
    <GuideLayout
      crumbs={{ index: { href: I.path, text: I.title }, current: G.title }}
      title={G.title}
      lede={<Rich parts={G.intro} />}
      toc={{
        title: P.onThisPage,
        items: [
          { id: 'at-host', title: G.hostsTitle },
          { id: 'own-server', title: G.ownServer.title },
          { id: DIY_OVERVIEW.id, title: DIY_OVERVIEW.title },
          { id: 'keys', title: G.keysTitle },
          { id: 'trouble', title: P.troubleTitle },
        ],
      }}
      claim={P.claim}
    >
      <section aria-labelledby="at-host" className={s.section}>
        <h2 id="at-host" className={s.h2}>
          {G.hostsTitle}
        </h2>
        <p className={s.text}>
          <Rich parts={G.hostsIntro} />
        </p>
        <ul className={s.hosts}>
          {G.hosts.map((h) => (
            <li key={h.guide} className={s.host}>
              <Link href={`/guides/${h.guide}`} className={s.hostName}>
                {h.label}
              </Link>
              <p className={s.hostText}>
                <Rich parts={h.text} />
              </p>
            </li>
          ))}
        </ul>
        <p className={s.text}>
          <Rich parts={G.hostsOutro} />
        </p>
      </section>

      <section aria-labelledby="own-server" className={s.section}>
        <h2 id="own-server" className={s.h2}>
          {G.ownServer.title}
        </h2>
        <p className={s.text}>
          <Rich parts={G.ownServer.intro} />
        </p>
        <ol className={s.steps}>
          {G.ownServer.steps.map((step, i) => (
            <li key={step.title} className={s.step}>
              <span className={s.num} aria-hidden="true">
                {i + 1}
              </span>
              <div className={s.stepBody}>
                <h3 className={s.h3}>{step.title}</h3>
                {step.body.map((p, j) => (
                  <p key={j}>
                    <Rich parts={p} />
                  </p>
                ))}
                {step.records && step.recordBlock && (
                  <RecordBlock rows={guideRecordRows(step.records, step.recordBlock)} copy={P.copy} idPrefix={`step-${i + 1}`} />
                )}
              </div>
            </li>
          ))}
        </ol>
      </section>

      <section aria-labelledby={DIY_OVERVIEW.id} className={s.section}>
        <h2 id={DIY_OVERVIEW.id} className={s.h2}>
          {DIY_OVERVIEW.title}
        </h2>
        <DiyBlocks blocks={DIY_OVERVIEW.blocks} idPrefix={DIY_OVERVIEW.id} />
        <ul className={`${s.cards} ${s.diyCards}`}>
          {DIY_PAGES.map((page) => (
            <li key={page.slug} className={s.card}>
              <h3 className={s.cardName}>
                <Link href={page.path} className={s.cardLink}>
                  {page.label}
                </Link>
              </h3>
              <p className={s.cardSummary}>
                <DiyRich parts={page.lede} />
              </p>
            </li>
          ))}
          <li className={s.card}>
            <h3 className={s.cardName}>
              <Link href={OTHER_CAS_CARD.href} className={s.cardLink}>
                {OTHER_CAS_CARD.label}
              </Link>
            </h3>
            <p className={s.cardSummary}>
              <DiyRich parts={OTHER_CAS_CARD.summary} />
            </p>
          </li>
        </ul>
      </section>

      <section aria-labelledby="keys" className={s.section}>
        <h2 id="keys" className={s.h2}>
          {G.keysTitle}
        </h2>
        <ul className={s.keys}>
          {G.keys.map((k) => (
            <li key={k} className={s.key}>
              <svg className={s.keyIcon} width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <rect x="3" y="11" width="18" height="11" rx="2" />
                <path d="M7 11V7a5 5 0 0 1 10 0v4" />
              </svg>
              <span>{k}</span>
            </li>
          ))}
        </ul>
      </section>

      <TroubleList id="trouble" title={P.troubleTitle} items={G.troubleshooting} stillStuck={P.stillStuck} />
    </GuideLayout>
  );
}
