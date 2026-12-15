import Link from 'next/link';
import { SmartLink } from '@/components/smart-link';
import type { Home } from '@/content/types';
import s from './home.module.css';

type Props = { hosts: Home['hosts'] };

/** The row under the hero: "Guides for", a pill per host guide, then a pill to every guide (beside the last host). */
export function HostChips({ hosts }: Props) {
  return (
    <div className={s.chips}>
      <p id="host-chips-label" className={s.chipsLabel}>
        {hosts.chips.label}
      </p>
      <ul className={s.chipList} aria-labelledby="host-chips-label">
        {hosts.items.map((h, i) => {
          const chip = (
            <Link href={`/guides/${h.guide}`} className={s.chip}>
              {h.name}
            </Link>
          );
          if (i < hosts.items.length - 1) return <li key={h.guide}>{chip}</li>;
          // The last host carries "All guides" with it, so a wrapped row never leaves "All guides" alone.
          return (
            <li key={h.guide} className={s.chipPair}>
              {chip}
              <SmartLink href={hosts.chips.all.href} className={`${s.chip} ${s.chipAll}`}>
                {hosts.chips.all.text}
              </SmartLink>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
