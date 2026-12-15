import { askDash } from './dash-api';
import type { Check, CheckStatus, LookupOutcome, PublicPod } from './lookup-types';

type Obj = Record<string, unknown>;

const isObj = (v: unknown): v is Obj => typeof v === 'object' && v !== null && !Array.isArray(v);
const isStr = (v: unknown): v is string => typeof v === 'string';
const nonEmpty = (v: unknown): string | null => (isStr(v) && v.length > 0 ? v : null);
/** A string that parses as a date: the card formats dates with Intl, which throws on an invalid one. */
const isDate = (v: unknown): v is string => isStr(v) && !Number.isNaN(new Date(v).getTime());

const POD_STATUS = new Set<PublicPod['status']>(['reserved', 'live', 'setting-up', 'not-reaching', 'taken-down']);
const ACTIONS = new Set<PublicPod['history'][number]['action']>(['claimed', 'changed', 'taken-down']);
const CHECK_STATUS = new Set<CheckStatus>(['free', 'taken', 'request', 'reserved', 'invalid']);

function isPod(v: unknown): v is PublicPod {
  if (!isObj(v)) return false;
  const { name, owner, ownerProvider, status, records, claimedAt, lastScan, history, verification } = v;
  if (!isStr(name) || !isStr(owner) || !isDate(claimedAt)) return false;
  if (ownerProvider !== undefined && !isStr(ownerProvider)) return false;
  if (!POD_STATUS.has(status as PublicPod['status'])) return false;
  if (!isObj(records) || !Object.values(records).every((set) => set === null || isObj(set))) return false;
  if (lastScan !== null && !(isObj(lastScan) && isDate(lastScan.at) && typeof lastScan.clean === 'boolean')) return false;
  if (!Array.isArray(history) || !history.every((h) => isObj(h) && ACTIONS.has(h.action as never) && isDate(h.at) && isStr(h.by))) return false;
  return Array.isArray(verification) && verification.every((x) => isObj(x) && isStr(x.name) && isStr(x.value));
}

// The dashboard always sends a message with these (the page shows it as the whole answer).
const NEEDS_MESSAGE = new Set<CheckStatus>(['request', 'reserved', 'invalid']);

function isCheck(v: unknown): v is Check {
  if (!isObj(v) || !CHECK_STATUS.has(v.status as CheckStatus)) return false;
  if (NEEDS_MESSAGE.has(v.status as CheckStatus)) return nonEmpty(v.message) !== null;
  return v.message === undefined || isStr(v.message);
}

/** Refusals where asking again later can help: too many requests, or a request that took too long. */
const RETRYABLE = new Set([408, 429]);

const UNREACHABLE: LookupOutcome = { kind: 'unreachable' };

/**
 * Validates a POST /api/lookup response at the boundary, by the same rule as the home name check (checker.ts): 200 =
 * `{ name, pod }` or `{ name, check }`; another 2xx–4xx with an `error` text shows that text; any 5xx, a refusal without
 * words and anything unexpected read as unreachable.
 */
export function parseLookup(status: number, body: unknown): LookupOutcome {
  const b = isObj(body) ? body : {};
  if (status >= 500) return UNREACHABLE;
  if (status < 200 || status > 299) {
    const message = status >= 400 ? nonEmpty(b.error) : null;
    return message ? { kind: 'error', message, retry: RETRYABLE.has(status) } : UNREACHABLE;
  }
  if (isStr(b.name) && isPod(b.pod)) return { kind: 'pod', name: b.name, pod: b.pod };
  if (isStr(b.name) && isCheck(b.check)) return { kind: 'check', name: b.name, check: b.check };
  return UNREACHABLE;
}

/**
 * Looks up `raw` (the input as typed; the dashboard normalises it) with POST /api/lookup and a fresh Turnstile token.
 * Answers null when the request was aborted.
 */
export function fetchLookup(
  origin: string,
  raw: string,
  signal: AbortSignal,
  token: (signal?: AbortSignal) => Promise<string>,
  fetchImpl: typeof fetch = fetch,
): Promise<LookupOutcome | null> {
  return askDash<LookupOutcome>({ url: `${origin}/api/lookup`, name: raw, signal, token, parse: parseLookup, unreachable: UNREACHABLE, fetchImpl });
}
