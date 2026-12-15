import Link from 'next/link';
import type { ReactNode } from 'react';
import btn from '@/components/button.module.css';
import { OnThisPage, stickyColumnClass, type TocItem } from '@/components/on-this-page';
import { SmartLink } from '@/components/smart-link';
import { TocHighlight } from '@/components/toc-highlight';
import { SITE } from '@/content';
import type { Link as LinkData } from '@/content/types';
import s from './guides.module.css';

type Props = {
  /** The breadcrumb: the guides index, any pages between (the HTTPS guide above its own pages), then this page. */
  crumbs: { index: LinkData; parents?: readonly LinkData[]; current: string };
  title: string;
  lede: ReactNode;
  /** Record type tags under the lede (none on the HTTPS guide). */
  tags?: readonly string[];
  toc: { title: string; items: readonly TocItem[] };
  claim: LinkData;
  /** Below the sections: the "previous / next guide" links. */
  pager?: ReactNode;
  children: ReactNode;
};

const END_ID = 'guide-end';

/**
 * The layout of a guide: breadcrumb, title, lede and tags; the
 * sections; "On this page" as a sticky side column with the claim button from 1024px, folded into a disclosure at the
 * top below that. The side column comes before the sections in the source, so keyboard users reach it early.
 */
export function GuideLayout({ crumbs, title, lede, tags, toc, claim, pager, children }: Props) {
  return (
    <article className={s.layout} aria-labelledby="guide-title">
      <header className={s.head}>
        <nav aria-label={SITE.chrome.breadcrumb}>
          <ol className={s.crumbs}>
            <li>
              <Link href={crumbs.index.href} className={s.crumbLink}>
                {crumbs.index.text}
              </Link>
            </li>
            {crumbs.parents?.map((c) => (
              <li key={c.href}>
                <span aria-hidden="true" className={s.crumbSep}>
                  /
                </span>
                <Link href={c.href} className={s.crumbLink}>
                  {c.text}
                </Link>
              </li>
            ))}
            <li className={s.crumbHere}>
              <span aria-hidden="true" className={s.crumbSep}>
                /
              </span>
              <span aria-current="page">{crumbs.current}</span>
            </li>
          </ol>
        </nav>
        <h1 id="guide-title" className={s.title}>
          {title}
        </h1>
        <p className={s.lede}>{lede}</p>
        {tags && tags.length > 0 && (
          <p className={s.tags}>
            {tags.map((t) => (
              <span key={t} className={s.tag}>
                {t}
              </span>
            ))}
          </p>
        )}
        <OnThisPage title={toc.title} items={toc.items} variant="disclosure" className={s.tocPhone} />
      </header>

      <div className={s.side}>
        <div className={`${s.sideIn} ${stickyColumnClass}`}>
          <OnThisPage title={toc.title} items={toc.items} variant="sidebar" />
          <SmartLink href={claim.href} className={`${btn.primary} ${s.sideClaim}`}>
            {claim.text}
          </SmartLink>
        </div>
      </div>

      <div className={s.body}>
        {children}
        <p className={s.endClaim}>
          <SmartLink href={claim.href} className={btn.primary}>
            {claim.text}
          </SmartLink>
        </p>
        {pager}
        <div id={END_ID} />
      </div>
      <TocHighlight ids={toc.items.map((i) => i.id)} endId={END_ID} />
    </article>
  );
}
