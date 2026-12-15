/**
 * The dashboard's public takedown and release counts (GET /api/transparency), read by the /transparency page after
 * load. The answer is `{ months: { "YYYY-MM": { takedown?: { <reason>: n }, release?: { <reason>: n } } }, generatedAt }`;
 * a failure is a 503 `{ error }`. Counts only: nothing here names a pod, a person or a report.
 */

/** How long the page waits for the counts before it says they can't be loaded. */
export const TRANSPARENCY_TIMEOUT_MS = 8000;

/** The reason codes the dashboard sends, in the order the page lists them; anything else counts as Other. */
const REASONS: readonly (readonly [code: string, label: string])[] = [
  ['report', 'Abuse report'],
  ['admin', 'Podu decision'],
  ['ban', 'Account banned'],
  ['safe_browsing', 'Flagged as unsafe'],
  ['dangling', 'Host no longer answers'],
  ['inactive', 'Owner inactive'],
  ['unpointed', 'Not pointed within 14 days'],
  ['other', 'Other'],
];
const LABELS = new Map(REASONS);
const OTHER = 'Other';

/** The words for a reason code; an unknown code is Other. */
export const reasonLabel = (code: string): string => LABELS.get(code) ?? OTHER;

const MONTH = new Intl.DateTimeFormat('en-GB', { month: 'long', year: 'numeric', timeZone: 'UTC' });

/** `2026-11` → `November 2026` (UTC, so the label never slips into the month before). */
export function monthLabel(month: string): string {
  const [y, m] = month.split('-').map(Number);
  const d = new Date(0);
  d.setUTCFullYear(y, m - 1, 1); // Date.UTC would read a year below 100 as 19xx
  return MONTH.format(d);
}

export type ReasonCount = { label: string; count: number };
export type ActionCounts = { total: number; reasons: ReasonCount[] };
export type MonthRow = { month: string; label: string; takedown: ActionCounts; release: ActionCounts };
export type TransparencyOutcome = { kind: 'ok'; months: MonthRow[] } | { kind: 'empty' } | { kind: 'error' };

type Obj = Record<string, unknown>;
const isObj = (v: unknown): v is Obj => typeof v === 'object' && v !== null && !Array.isArray(v);
const isCount = (v: unknown): v is number => typeof v === 'number' && Number.isSafeInteger(v) && v >= 0;
const MONTH_KEY = /^\d{4}-(0[1-9]|1[0-2])$/;

const ERROR: TransparencyOutcome = { kind: 'error' };
const NONE: ActionCounts = { total: 0, reasons: [] };

/** One action's reasons, labelled, in the fixed order, unknown codes added to Other; null when the shape is wrong. */
function actionCounts(v: unknown): ActionCounts | null {
  if (v === undefined) return NONE;
  if (!isObj(v)) return null;
  const byLabel = new Map<string, number>();
  for (const [code, n] of Object.entries(v)) {
    if (!isCount(n)) return null;
    const label = reasonLabel(code);
    byLabel.set(label, (byLabel.get(label) ?? 0) + n);
  }
  const reasons = REASONS.map(([, label]) => ({ label, count: byLabel.get(label) ?? 0 })).filter((r) => r.count > 0);
  return { total: reasons.reduce((sum, r) => sum + r.count, 0), reasons };
}

/** Validates the answer at the boundary: anything but a 200 with the documented shape is an error. */
export function parseTransparency(status: number, body: unknown): TransparencyOutcome {
  if (status !== 200 || !isObj(body) || !isObj(body.months)) return ERROR;
  const months: MonthRow[] = [];
  for (const [month, actions] of Object.entries(body.months)) {
    if (!MONTH_KEY.test(month) || !isObj(actions)) return ERROR;
    const takedown = actionCounts(actions.takedown);
    const release = actionCounts(actions.release);
    if (!takedown || !release) return ERROR;
    months.push({ month, label: monthLabel(month), takedown, release });
  }
  if (months.length === 0) return { kind: 'empty' };
  months.sort((a, b) => b.month.localeCompare(a.month));
  return { kind: 'ok', months };
}

/**
 * Asks the dashboard once (GET, no cookies) and gives up after TRANSPARENCY_TIMEOUT_MS. A failed fetch, a timeout or an
 * unreadable answer is an error; null when `signal` was aborted (the page went away), so nothing is shown.
 */
export async function fetchTransparency(
  origin: string,
  signal: AbortSignal,
  fetchImpl: typeof fetch = fetch,
): Promise<TransparencyOutcome | null> {
  const ctl = new AbortController();
  const stop = () => ctl.abort();
  signal.addEventListener('abort', stop);
  const timer = setTimeout(stop, TRANSPARENCY_TIMEOUT_MS);
  try {
    const res = await fetchImpl(`${origin}/api/transparency`, { method: 'GET', credentials: 'omit', signal: ctl.signal });
    const body: unknown = await res.json().catch(() => null);
    return signal.aborted ? null : parseTransparency(res.status, body);
  } catch {
    // Offline, refused by CORS, or aborted by the timer.
    return signal.aborted ? null : ERROR;
  } finally {
    clearTimeout(timer);
    signal.removeEventListener('abort', stop);
  }
}
