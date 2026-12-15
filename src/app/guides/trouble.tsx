import { LinkLine } from '@/components/rich';
import type { LinkLine as LinkLineData, Parts } from '@/content/types';
import { troubleLead } from '@/lib/guide-steps';
import { GuideRich } from './guide-rich';
import s from './guides.module.css';

type Props = { id: string; title: string; items: readonly Parts[]; stillStuck: LinkLineData; className?: string };

/**
 * "It doesn't work?" / "Not working yet?": every item as an always-visible hairline row, in the content's exact words.
 * A short lead ending in a colon ("Invalid configuration:") is set in bold; nothing is added, hidden or re-cased.
 * Then "Still stuck?".
 */
export function TroubleList({ id, title, items, stillStuck, className = s.section }: Props) {
  return (
    <section aria-labelledby={id} className={className}>
      <h2 id={id} className={s.h2}>
        {title}
      </h2>
      <ul className={s.fixes}>
        {items.map((item, i) => {
          const split = troubleLead(item);
          return (
            <li key={i} className={s.fix}>
              {/* The row's hairline spans the column; its text keeps to the measure. */}
              <span className={s.fixText}>
                {split ? (
                  <>
                    <strong className={s.fixLead}>
                      <GuideRich parts={split.lead} />
                    </strong>
                    <GuideRich parts={split.rest} />
                  </>
                ) : (
                  <GuideRich parts={item} />
                )}
              </span>
            </li>
          );
        })}
      </ul>
      <p className={s.stuck}>
        <LinkLine line={stillStuck} />
      </p>
    </section>
  );
}
