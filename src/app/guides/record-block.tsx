import { CodeToken } from '@/components/code-token';
import { CopyButton } from '@/components/copy-button';
import type { CopyLabels } from '@/content/types';
import { podNameParts, type GuideRecordRow } from '@/lib/guide-steps';
import s from './guides.module.css';

/**
 * The records a guide sets up, on a night panel in both themes: name, type and any note ("optional") on one line, the
 * value under it, and a Copy button per value (icon-only on phones). Each row reads as one record-block line when copied as text.
 */
export function RecordBlock({ rows, copy, idPrefix }: { rows: readonly GuideRecordRow[]; copy: CopyLabels; idPrefix: string }) {
  return (
    <div className={s.records} data-records="">
      <ul className={s.recList}>
        {rows.map((r, i) => {
          const id = `${idPrefix}-value-${i + 1}`;
          return (
            <li key={id} className={s.rec}>
              <span className={s.recMeta}>
                <RecordName name={r.name} /> <span className={s.recType}>{r.type}</span>
                {r.note && (
                  <>
                    {' '}
                    <span className={s.recNote}>{r.note}</span>
                  </>
                )}{' '}
              </span>
              <code id={id} className={s.recValue}>
                <CodeToken text={r.value} />
              </code>
              <span className={s.recCopy}>
                <CopyButton value={r.value} labels={copy} targetId={id} compact />
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/**
 * A record name; the example pod address in it in the brand's address colours (name pea-text, `.podu.dev` muted). A
 * sub-name in front ("_github-challenge-yourorg.") may break (CodeToken); the address, with the dot before it, stays
 * whole, so a long name breaks only before ".alice.podu.dev".
 */
function RecordName({ name }: { name: string }) {
  const p = podNameParts(name);
  if (!p) return <span className={s.recName}>{name}</span>;
  const sub = p.before.endsWith('.') ? p.before.slice(0, -1) : p.before;
  const dot = p.before.slice(sub.length);
  return (
    <span className={s.recName}>
      {sub && (
        <>
          <CodeToken text={sub} />
          <wbr />
        </>
      )}
      <span className="keep">
        {dot}
        <span className={s.recPod} data-pod="">
          {p.pod}
        </span>
        {p.suffix}
      </span>
    </span>
  );
}
