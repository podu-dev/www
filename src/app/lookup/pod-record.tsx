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

function Facts({ pod, rows, copy: L }: { pod: PublicPod; rows: LookupRow[]; copy: Lookup }) {
  const R = L.result;
  const own = rows.filter((r) => pointsAt(pod.name, r));
  return (
    <dl className={s.facts}>
      <div className={s.fact}>
        <dt className={s.dt}>{R.owner}</dt>
        <dd className={s.dd}>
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

function Scan({ scan, copy: L }: { scan: PublicPod['lastScan']; copy: Lookup }) {
  const R = L.result;
  if (!scan) return <span className={s.scanNone}>{R.notScanned}</span>;
  return (
    <span className={s.scan}>
      <span className={scan.clean ? undefined : s.flagged}>{scan.clean ? R.clean : R.flagged}</span>
      <span className={s.sep}>{'\u00A0·\u00A0'}</span>
      <time dateTime={scan.at}>{claimedOn(scan.at)}</time>
    </span>
  );
}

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

function RecordName({ name }: { name: string }) {
  return recordNameParts(name).map((part, i) => (
    <Fragment key={i}>
      {i > 0 && <wbr />}
      {part}
    </Fragment>
  ));
}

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
