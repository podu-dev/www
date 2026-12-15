import type { ReactNode } from 'react';
import { OnThisPage, stickyColumnClass, type TocItem } from './on-this-page';
import { TocHighlight } from './toc-highlight';
import s from './doc-layout.module.css';

type Props = {
  title: string;
  /** A quiet line under the title, e.g. the last-updated date. */
  meta?: ReactNode;
  /** The lede: within the lede measure (--measure-lede). */
  lede: ReactNode;
  /**
   * `lede`: muted, lede size (the default). `summary`: a policy's plain-language summary, in ink. `summary-long`: a
   * long summary, in ink at 18px within the body measure, so it reads as text rather than a wall of lede.
   */
  ledeStyle?: 'lede' | 'summary' | 'summary-long';
  toc: { title: string; items: readonly TocItem[] };
  /** The sections, each a `<section id>` whose id is in `toc.items`. */
  children: ReactNode;
};

const END_ID = 'doc-end';

/**
 * A long reading page (/rules and the policies): title, an optional meta line and the lede; the sections in a
 * readable column; "On this page" as a sticky side column from 1024px, folded into a disclosure under the lede below
 * that. The side column comes before the sections in the source, so keyboard users reach it early.
 */
const LEDE_CLASS = { lede: s.lede, summary: `${s.lede} ${s.summary}`, 'summary-long': s.summaryLong } as const;

export function DocLayout({ title, meta, lede, ledeStyle = 'lede', toc, children }: Props) {
  return (
    <article className={s.layout} aria-labelledby="doc-title">
      <header className={s.head}>
        <h1 id="doc-title" className={s.title}>
          {title}
        </h1>
        {meta && <p className={s.meta}>{meta}</p>}
        <p className={LEDE_CLASS[ledeStyle]}>{lede}</p>
        <OnThisPage title={toc.title} items={toc.items} variant="disclosure" className={s.tocPhone} />
      </header>

      <div className={s.side}>
        <div className={stickyColumnClass}>
          <OnThisPage title={toc.title} items={toc.items} variant="sidebar" />
        </div>
      </div>

      <div className={s.body}>
        {children}
        <div id={END_ID} />
      </div>
      <TocHighlight ids={toc.items.map((i) => i.id)} endId={END_ID} />
    </article>
  );
}
