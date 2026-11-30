import type { ReactNode } from 'react';
import { OnThisPage, stickyColumnClass, type TocItem } from './on-this-page';
import { TocHighlight } from './toc-highlight';
import s from './doc-layout.module.css';

type Props = {
  title: string;
  meta?: ReactNode;
  lede: ReactNode;
  ledeStyle?: 'lede' | 'summary' | 'summary-long';
  toc: { title: string; items: readonly TocItem[] };
  children: ReactNode;
};

const END_ID = 'doc-end';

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
