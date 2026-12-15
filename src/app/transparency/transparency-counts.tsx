'use client';

import { useEffect, useState } from 'react';
import { NOJS_HIDE } from '@/components/open-without-js';
import { ScrollBox } from '@/components/scroll-box';
import { DASH_URL } from '@/lib/dash';
import { fetchTransparency, type ActionCounts, type TransparencyOutcome } from '@/lib/transparency-api';
import s from './transparency.module.css';

type State = { kind: 'loading' } | TransparencyOutcome;

const LOADING = 'Loading the counts…';
const EMPTY = 'Nothing has been taken down or released yet.';
const FAILED = 'The counts can’t be loaded right now. Try again later.';

/**
 * The monthly counts, fetched once from the dashboard after load: a polite status line while loading, then a table
 * (one row per month, newest first), the empty line or the failure line. No retry loop. The status line is hidden
 * without JavaScript, where the page's noscript note says why nothing loads.
 */
export function TransparencyCounts() {
  const [state, setState] = useState<State>({ kind: 'loading' });

  useEffect(() => {
    const ctrl = new AbortController();
    void fetchTransparency(DASH_URL, ctrl.signal).then((next) => {
      if (next) setState(next);
    });
    return () => ctrl.abort();
  }, []);

  const line = state.kind === 'loading' ? LOADING : state.kind === 'empty' ? EMPTY : state.kind === 'error' ? FAILED : '';
  return (
    <div className={s.counts}>
      <p role="status" aria-live="polite" className={line ? s.message : 'sr-only'} {...NOJS_HIDE}>
        {line}
      </p>
      {state.kind === 'ok' && (
        <ScrollBox className={s.tableBox} labelledBy="transparency-caption">
          <table className={s.table}>
            <caption id="transparency-caption" className="sr-only">
              Pods taken down and released each month
            </caption>
            <thead>
              <tr>
                <th scope="col">Month</th>
                <th scope="col">Taken down</th>
                <th scope="col">Released</th>
              </tr>
            </thead>
            <tbody>
              {state.months.map((m) => (
                <tr key={m.month}>
                  <th scope="row">
                    <time dateTime={m.month}>{m.label}</time>
                  </th>
                  <Cell counts={m.takedown} />
                  <Cell counts={m.release} />
                </tr>
              ))}
            </tbody>
          </table>
        </ScrollBox>
      )}
    </div>
  );
}

/** A month's total for one action, with its reasons under it as small text. */
function Cell({ counts }: { counts: ActionCounts }) {
  return (
    <td>
      <span className={s.total}>{counts.total}</span>
      {counts.reasons.length > 0 && (
        <ul className={s.reasons}>
          {counts.reasons.map((r) => (
            <li key={r.label}>
              {r.label}: {r.count}
            </li>
          ))}
        </ul>
      )}
    </td>
  );
}
