import { LinkLine } from '@/components/rich';
import type { LinkLine as LinkLineData, Parts } from '@/content/types';
import { troubleLead } from '@/lib/guide-steps';
import { GuideRich } from './guide-rich';
import s from './guides.module.css';

type Props = { id: string; title: string; items: readonly Parts[]; stillStuck: LinkLineData; className?: string };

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
