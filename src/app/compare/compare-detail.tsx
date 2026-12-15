import type { Metadata } from 'next';
import { SmartLink } from '@/components/smart-link';
import { SITE } from '@/content';
import { jsonLd, pageMetadata } from '@/lib/seo';
import { CHECKED, CHECKED_ISO, PODU_CELLS, ROW_LABELS, type CompareService, type RowKey } from './compare-data';
import s from './compare.module.css';

const OVERVIEW_PATH = '/compare';
const OVERVIEW_NAME = 'Compare';
const HTTPS_GUIDE = '/guides/https';

export function compareMetadata(x: CompareService): Metadata {
  return pageMetadata({ path: x.path, title: x.title, description: x.description, keywords: x.keywords, type: 'article' });
}

/** Article + BreadcrumbList (Podu › Compare › this page), like the overview. */
export function compareStructuredData(x: CompareService) {
  const url = `${SITE.origin}${x.path}`;
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Article',
        headline: x.title,
        description: x.description,
        url,
        mainEntityOfPage: url,
        inLanguage: 'en',
        dateModified: CHECKED_ISO,
        isAccessibleForFree: true,
        publisher: { '@id': `${SITE.origin}/#organization` },
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: SITE.name, item: `${SITE.origin}/` },
          { '@type': 'ListItem', position: 2, name: OVERVIEW_NAME, item: `${SITE.origin}${OVERVIEW_PATH}` },
          { '@type': 'ListItem', position: 3, name: x.title, item: url },
        ],
      },
    ],
  };
}

/** /compare/<slug>: Podu and one service side by side, then which one fits whom. */
export function CompareDetail({ service: x }: { service: CompareService }) {
  const keys = Object.keys(ROW_LABELS) as RowKey[];
  return (
    <article className={s.page} aria-labelledby="compare-title">
      <header className={s.head}>
        <p className={s.back}>
          <SmartLink href={OVERVIEW_PATH}>All comparisons</SmartLink>
        </p>
        <h1 id="compare-title" className={s.title}>
          {x.title}
        </h1>
        <p className={s.lede}>
          Podu and {x.name} {x.intro} Here is how they differ, row by row, from the services’ own pages on {CHECKED}.
          Where a page says nothing, the cell says so.
        </p>
      </header>

      <div className={s.tableBox} role="region" aria-label={`${x.title}, side by side`} tabIndex={0}>
        <table className={`${s.table} ${s.pair}`}>
          <caption className="sr-only">{`${x.title}, side by side`}</caption>
          <thead>
            <tr>
              <th scope="col">
                <span className="sr-only">Feature</span>
              </th>
              <th scope="col">Podu</th>
              <th scope="col">{x.name}</th>
            </tr>
          </thead>
          <tbody>
            {keys.map((k) => (
              <tr key={k}>
                <th scope="row">{ROW_LABELS[k]}</th>
                <td>{PODU_CELLS[k]}</td>
                <td>{x.cells[k]}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <section className={s.head} aria-labelledby="fit-title">
        <h2 id="fit-title">Which one fits</h2>
        <h3 className={s.fitTitle}>Pick Podu if</h3>
        <ul className={s.fitList}>
          {x.fit.podu.map((t) => (
            <li key={t}>{t}</li>
          ))}
        </ul>
        <h3 className={s.fitTitle}>Pick {x.name} if</h3>
        <ul className={s.fitList}>
          {x.fit.them.map((t) => (
            <li key={t}>{t}</li>
          ))}
        </ul>
        <p className={s.lede}>
          Setting up HTTPS on a pod? The <SmartLink href={HTTPS_GUIDE}>HTTPS guide</SmartLink> shows who gets the
          certificate for each host. See <SmartLink href={OVERVIEW_PATH}>all comparisons</SmartLink> for Podu next to
          is-a.dev, DuckDNS and FreeDNS at once.
        </p>
        <p className={s.lede}>
          Something here out of date? Write to{' '}
          <SmartLink href={`mailto:${SITE.contacts.support}`}>{SITE.contacts.support}</SmartLink> and we’ll fix it.
        </p>
      </section>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(compareStructuredData(x)) }} />
    </article>
  );
}
