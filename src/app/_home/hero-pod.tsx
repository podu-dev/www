import { PodAddress } from '@/components/pod-address';
import type { Home, Lookup } from '@/content/types';
import s from './home.module.css';

type Props = { example: Home['example']; labels: Pick<Lookup['result'], 'pointsAt' | 'records'> };

export function HeroPod({ example: e, labels }: Props) {
  const pointer = e.records.find((r) => r.name === e.pod) ?? e.records[0];
  const types = [...new Set(e.records.map((r) => r.type))];
  return (
    <figure className={s.heroCard} aria-label={`${e.label}: ${e.pod}.podu.dev`}>
      <div className={s.heroCardTop}>
        <figcaption className={s.heroCardLabel}>{e.label}</figcaption>
        <span className={s.liveChip}>
          <span className={s.liveDot} aria-hidden="true" />
          {e.status}
        </span>
      </div>
      <PodAddress name={e.pod} size="lg" />
      <ul className={s.heroFacts}>
        {pointer ? (
          <li className={s.heroFact}>
            <span className={s.heroFactTerm}>{labels.pointsAt}</span>
            <span className={s.heroFactValue}>{pointer.value}</span>
          </li>
        ) : null}
        <li className={s.heroFact}>
          <span className={s.heroFactTerm}>{labels.records}</span>
          <span className={s.heroTypes}>
            {types.map((t) => (
              <span key={t} className={s.hostTag}>
                {t}
              </span>
            ))}
          </span>
        </li>
      </ul>
    </figure>
  );
}
