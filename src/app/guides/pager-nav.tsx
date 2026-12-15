import Link from 'next/link';
import { GUIDES } from '@/content';
import s from './guides.module.css';

type PageLink = { path: string; label: string };

/** "Previous / Next" under a guide: the pages before and after it, either one left out at the ends. */
export function PagerNav({ previous, next }: { previous: PageLink | null; next: PageLink | null }) {
  const P = GUIDES.page.pager;
  return (
    <nav aria-label={P.label} className={s.pager}>
      {previous && (
        <Link href={previous.path} className={`${s.pageLink} ${s.pagePrev}`}>
          <span className={s.pageDir}>{P.previous}</span>
          <span className={s.pageName}>{previous.label}</span>
        </Link>
      )}
      {next && (
        <Link href={next.path} className={`${s.pageLink} ${s.pageNext}`}>
          <span className={s.pageDir}>{P.next}</span>
          <span className={s.pageName}>{next.label}</span>
        </Link>
      )}
    </nav>
  );
}
