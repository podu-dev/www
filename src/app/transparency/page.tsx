import { OpenWithoutJs } from '@/components/open-without-js';
import { SmartLink } from '@/components/smart-link';
import { pageMetadata } from '@/lib/seo';
import { TransparencyCounts } from './transparency-counts';
import s from './transparency.module.css';

const PATH = '/transparency';
const TITLE = 'Takedowns and releases';

export const metadata = pageMetadata({
  path: PATH,
  title: TITLE,
  description: 'How many podu.dev pods were taken down and released each month, by reason. Counts only.',
});

/**
 * /transparency: a static shell. The counts come from the dashboard after load (TransparencyCounts); without
 * JavaScript the page says it needs it.
 */
export default function TransparencyPage() {
  return (
    <article className={s.page} aria-labelledby="transparency-title">
      <header className={s.head}>
        <h1 id="transparency-title" className={s.title}>
          {TITLE}
        </h1>
        <p className={s.lede}>
          We publish how many pods were taken down and released each month, by reason. The current month shows the
          count so far.
        </p>
        <p className={s.lede}>
          These are counts only. Reports and the people who send them are never published. The{' '}
          <SmartLink href="/abuse">Abuse policy</SmartLink> explains how takedowns and appeals work.
        </p>
      </header>
      <TransparencyCounts />
      <OpenWithoutJs />
      <noscript>
        <p className={s.message}>This page needs JavaScript to load the counts.</p>
      </noscript>
    </article>
  );
}
