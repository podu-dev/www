import { PodAddress } from '@/components/pod-address';
import type { Home } from '@/content/types';
import s from './home.module.css';

/**
 * The example pod (a pod on GitHub Pages that is also a Bluesky handle): what "live" looks like after the three steps,
 * with the records Podu created. A night panel, the same in both themes.
 */
export function ExamplePod({ example: e }: { example: Home['example'] }) {
  return (
    <figure className={s.figure} aria-label={e.label}>
      <div className={s.figTop}>
        <PodAddress name={e.pod} size="md" />
        <span className={s.liveChip}>
          <span className={s.liveDot} aria-hidden="true" />
          {e.status}
        </span>
      </div>
      <div className={s.flow}>
        <span className={s.flowPod}>{e.from}</span>
        <span className={s.flowArrow}>
          {e.arrow}
          <svg width="64" height="14" viewBox="0 0 64 14" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M2 7h58M54 2l6 5-6 5" />
          </svg>
        </span>
        <span className={s.flowHost}>{e.to}</span>
      </div>
      <div className={s.records}>
        <p className={s.recordsLabel}>{e.recordsLabel}</p>
        <ul className={s.recordList}>
          {e.records.map((r) => (
            <li key={r.name} className={s.recordRow}>
              <span className={s.recName}>{r.name}</span>
              <span className={s.recType}>{r.type}</span>
              <span className={s.recValue}>{r.value}</span>
            </li>
          ))}
        </ul>
      </div>
      <figcaption className={s.caption}>{e.caption}</figcaption>
    </figure>
  );
}
