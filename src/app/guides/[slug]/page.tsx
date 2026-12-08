import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { GuideRich as Rich } from '../guide-rich';
import { GUIDES, guideBySlug } from '@/content';
import { guidePager } from '@/lib/guide-pager';
import { guideRecordRows, poduSteps } from '@/lib/guide-steps';
import { guideJsonLd, guideSeoDescription, guideSeoTitle, jsonLd, pageMetadata } from '@/lib/seo';
import { GuideLayout } from '../guide-layout';
import { RecordBlock } from '../record-block';
import { TroubleList } from '../trouble';
import s from '../guides.module.css';

type Props = { params: Promise<{ slug: string }> };

const P = GUIDES.page;
const I = GUIDES.index;

export const dynamicParams = false;

export function generateStaticParams() {
  return GUIDES.guides.map((g) => ({ slug: g.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const guide = guideBySlug((await params).slug);
  if (!guide) notFound();
  return pageMetadata({
    path: guide.path,
    title: guideSeoTitle(guide.title),
    description: guideSeoDescription(guide.description),
    keywords: guide.group === 'hosting' ? [`${guide.label} custom domain`, `free domain for ${guide.label}`] : [],
    type: 'article',
  });
}

export default async function GuidePage({ params }: Props) {
  const guide = guideBySlug((await params).slug);
  if (!guide) notFound();

  const rows = guideRecordRows(guide.records, guide.recordBlock);
  const podu = poduSteps(guide.podu);
  const pager = guidePager(GUIDES.guides, guide.slug);
  const records = <RecordBlock rows={rows} copy={P.copy} idPrefix="record" />;
  const first = guide.setup.length + 1;

  return (
    <GuideLayout
      crumbs={{ index: { href: I.path, text: I.title }, current: guide.label }}
      title={guide.title}
      lede={<Rich parts={guide.intro} />}
      tags={guide.recordTypes}
      toc={{
        title: P.onThisPage,
        items: [
          { id: 'at-host', title: guide.setupTitle },
          { id: 'in-podu', title: P.inPodu },
          { id: 'https', title: P.httpsTitle },
          { id: 'trouble', title: P.troubleTitle },
        ],
      }}
      claim={P.claim}
      pager={
        <nav aria-label={P.pager.label} className={s.pager}>
          {pager.previous && (
            <Link href={pager.previous.path} className={`${s.pageLink} ${s.pagePrev}`}>
              <span className={s.pageDir}>{P.pager.previous}</span>
              <span className={s.pageName}>{pager.previous.label}</span>
            </Link>
          )}
          {pager.next && (
            <Link href={pager.next.path} className={`${s.pageLink} ${s.pageNext}`}>
              <span className={s.pageDir}>{P.pager.next}</span>
              <span className={s.pageName}>{pager.next.label}</span>
            </Link>
          )}
        </nav>
      }
    >
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(guideJsonLd(guide, I)) }} />
      <section aria-labelledby="at-host" className={s.section}>
        <h2 id="at-host" className={s.h2}>
          {guide.setupTitle}
        </h2>
        <ol className={s.steps}>
          {guide.setup.map((step, i) => (
            <li key={i} className={s.step}>
              <span className={s.num} aria-hidden="true">
                {i + 1}
              </span>
              <div className={s.stepBody}>
                <p>
                  <Rich parts={step} />
                </p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      <section aria-labelledby="in-podu" className={s.section}>
        <h2 id="in-podu" className={s.h2}>
          {P.inPodu}
        </h2>
        <ol className={s.steps} start={first}>
          {podu.steps.map((step, i) => (
            <li key={i} className={s.step}>
              <span className={s.num} aria-hidden="true">
                {first + i}
              </span>
              <div className={s.stepBody}>
                {step.paras.map((p, j) => (
                  <p key={j}>
                    <Rich parts={p} />
                  </p>
                ))}
                {step.records && records}
              </div>
            </li>
          ))}
        </ol>
        {podu.recordsAfter && records}
      </section>

      <section aria-labelledby="https" className={s.section}>
        <h2 id="https" className={s.h2}>
          {P.httpsTitle}
        </h2>
        <p className={s.text}>
          <Rich parts={guide.https} />
        </p>
        <p className={s.text}>
          <Rich parts={P.moreHttps} />
        </p>
      </section>

      <TroubleList id="trouble" title={P.troubleTitle} items={guide.troubleshooting} stillStuck={P.stillStuck} />
    </GuideLayout>
  );
}
