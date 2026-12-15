import { Fragment, useId } from 'react';
import btn from '@/components/button.module.css';
import { CodeToken } from '@/components/code-token';
import { CopyButton } from '@/components/copy-button';
import { SmartLink } from '@/components/smart-link';
import { StatusChip } from '@/components/status-chip';
import type { Lookup } from '@/content/types';
import { claimedOn } from '@/lib/dates';
import { newestFirst } from '@/lib/history';
import type { PublicPod } from '@/lib/lookup-types';
import { lookupRows, pointsAt, recordNameParts, type LookupRow } from '@/lib/record-rows';
import { Address } from './address';
import s from './lookup.module.css';

type Props = { pod: PublicPod; copy: Lookup };

/**
 * A pod's public record: the address and status with its
 * actions, the facts row, every record with a copy button and the history. A taken-down
 * pod shows its notice and history only: its records no longer answer.
 */
export function PodRecord({ pod, copy: L }: Props) {
  const R = L.result;
  const down = pod.status === 'taken-down';
  const rows = lookupRows(pod.name, pod.records);
  return (
    <section aria-label={R.regionLabel} className={s.card}>
      <div className={s.head}>
        <div className={s.title}>
          <h2 className={s.name}>
            <Address name={pod.name} suffix={L.suffix} />
          </h2>
          <StatusChip status={R.chip[pod.status]} />
        </div>
        {!down && (
          <div className={s.actions}>
            <SmartLink href={`${R.report.href}${encodeURIComponent(pod.name)}${R.report.hash}`} className={`${btn.secondary} ${s.action}`}>
              {R.report.text}
            </SmartLink>
          </div>
        )}
      </div>

      {down && (
        <div className={s.note} data-tone="down">
          <p>
            {R.takenDown}{' '}
            <SmartLink href={R.takenDownLink.href} className={s.noteLink}>
              {R.takenDownLink.text}
            </SmartLink>
          </p>
        </div>
      )}
      {pod.status === 'reserved' && (
        <div className={s.note}>
          <p>{R.reserved}</p>
        </div>
      )}
      {pod.status === 'setting-up' && (
        <div className={s.note}>
          <p>{R.settingUp}</p>
        </div>
      )}

      {!down && <Facts pod={pod} rows={rows} copy={L} />}

      {/* Host verification values (shared sets such as `_vercel.podu.dev`) stay off the public page: they only
          matter to the host checking the name. */}
      {!down && rows.length > 0 && (
        <section className={s.section}>
          <h2 className={s.h2}>{R.records}</h2>
          <div className={s.recordGrid}>
            <RecordList rows={rows} copy={L} />
          </div>
        </section>
      )}

      {pod.history.length > 0 && <History history={pod.history} copy={L} />}
    </section>
  );
}

/** Owner, where the pod name points, and the last safety scan. */
function Facts({ pod, rows, copy: L }: { pod: PublicPod; rows: LookupRow[]; copy: Lookup }) {
  const R = L.result;
  const own = rows.filter((r) => pointsAt(pod.name, r));
  return (
    <dl className={s.facts}>
      <div className={s.fact}>
        <dt className={s.dt}>{R.owner}</dt>
        <dd className={s.dd}>
          {/* The dashboard sends the username partly hidden ("al****e"): shown as text, never a profile link. */}
          <span className={s.owner}>@{pod.owner}</span>
        </dd>
      </div>
      {own.length > 0 && (
        <div className={s.fact}>
          <dt className={s.dt}>{R.pointsAt}</dt>
          <dd className={s.dd}>
            <ul className={s.targets}>
              {own.map((r, i) => (
                <li key={i} className={s.target}>
                  {/* One line, cut short with "…" (the full value is in Records below, with its copy button). */}
                  <span className={s.type}>{r.type}</span> <span className={s.targetValue} title={r.value}>
                    {r.value}
                  </span>
                </li>
              ))}
            </ul>
          </dd>
        </div>
      )}
      <div className={s.fact}>
        <dt className={s.dt}>{R.lastScan}</dt>
        <dd className={s.dd}>
          <Scan scan={pod.lastScan} copy={L} />
        </dd>
      </div>
    </dl>
  );
}

/** The weekly safety scan: Clean or Flagged with its date, or Not scanned yet. Flagged is the one word in danger. */
function Scan({ scan, copy: L }: { scan: PublicPod['lastScan']; copy: Lookup }) {
  const R = L.result;
  if (!scan) return <span className={s.scanNone}>{R.notScanned}</span>;
  return (
    <span className={s.scan}>
      <span className={scan.clean ? undefined : s.flagged}>{scan.clean ? R.clean : R.flagged}</span>
      {/* No-break spaces: the dot never starts or ends a line, and both sides match (the regular weight's space). */}
      <span className={s.sep}>{'\u00A0·\u00A0'}</span>
      <time dateTime={scan.at}>{claimedOn(scan.at)}</time>
    </span>
  );
}

/** One row per record value: name, type, the value (a token with break hints, CodeToken) and a copy button for it. */
function RecordList({ rows, copy: L }: { rows: LookupRow[]; copy: Lookup }) {
  const base = useId();
  return (
    <ul className={s.records}>
      {rows.map((r, i) => {
        const id = `${base}-v${i}`;
        return (
          <li key={i} className={s.record}>
            <span className={s.recMeta}>
              <span className={s.recName}>
                <RecordName name={r.name} />
              </span>
              <span className={s.type}>{r.type}</span>
            </span>
            <code id={id} className={s.recValue}>
              <CodeToken text={r.value} />
            </code>
            <CopyButton value={r.value} labels={L.result.copy} targetId={id} className={s.recCopy} />
          </li>
        );
      })}
    </ul>
  );
}

/**
 * A record name with a break offered before each dot (recordNameParts), so `_vercel.podu.dev` wraps as `_vercel` /
 * `.podu.dev`, never inside a label. Only <wbr> is added; the text is unchanged.
 */
function RecordName({ name }: { name: string }) {
  return recordNameParts(name).map((part, i) => (
    <Fragment key={i}>
      {i > 0 && <wbr />}
      {part}
    </Fragment>
  ));
}

/**
 * Every change, newest first. Nothing is ever hidden: on wide screens a long login wraps in its column; on phones
 * each change becomes two lines (date and change, then who), with the column headers kept for screen readers. The
 * table roles are explicit because the phone layout changes the rows' display, which some browsers would read as
 * plain text otherwise.
 */
function History({ history, copy: L }: { history: PublicPod['history']; copy: Lookup }) {
  const R = L.result;
  const id = useId();
  return (
    <section className={s.section}>
      <h2 id={id} className={s.h2}>
        {R.history}
      </h2>
      <div className={s.tableBox}>
        <table role="table" className={s.table} aria-labelledby={id}>
          <thead role="rowgroup">
            <tr role="row">
              <th role="columnheader" scope="col">{R.historyColumns.when}</th>
              <th role="columnheader" scope="col">{R.historyColumns.change}</th>
              <th role="columnheader" scope="col">{R.historyColumns.by}</th>
            </tr>
          </thead>
          <tbody role="rowgroup">
            {newestFirst(history).map((h, i) => (
              <tr key={i} role="row">
                <td role="cell" className={s.when}>
                  <time dateTime={h.at}>{claimedOn(h.at)}</time>
                </td>
                <td role="cell" className={s.change}>{R.actions[h.action]}</td>
                <td role="cell" className={s.by}>{h.by}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
