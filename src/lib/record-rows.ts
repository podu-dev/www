import type { PodRecords, PublicPod } from './lookup-types';

export type LookupRow = { name: string; type: string; value: string };

/** One display string per record value. Structured values (an MX priority and host) read in field order. */
function show(v: unknown): string {
  if (typeof v === 'string') return v;
  if (typeof v === 'number') return String(v);
  if (v && typeof v === 'object') return Object.values(v).map(show).filter(Boolean).join(' ');
  return '';
}

/**
 * Every record in the pod's JSON as name/type/value rows, in the order the JSON holds them: `@` is the pod name,
 * `x` is `x.<pod>`. Generic over the record type, so a new type shows up without a code change.
 */
export function lookupRows(name: string, records: PodRecords): LookupRow[] {
  const rows: LookupRow[] = [];
  for (const [key, set] of Object.entries(records)) {
    const full = key === '@' ? name : `${key}.${name}`;
    for (const [type, val] of Object.entries(set ?? {})) {
      for (const v of Array.isArray(val) ? val : [val]) {
        const value = show(v);
        if (value) rows.push({ name: full, type, value });
      }
    }
  }
  return rows;
}

/** "Points at" holds where the pod name leads (CNAME, A, MX, NS); its TXT values sit with the other records. */
export const pointsAt = (podName: string, r: LookupRow): boolean => r.name === podName && r.type !== 'TXT';

/** The pod's values in shared verification sets, such as `_vercel.podu.dev`, as TXT rows with their full name. */
export const verificationRows = (verification: PublicPod['verification']): LookupRow[] =>
  verification.map((v) => ({ name: v.name, type: 'TXT', value: v.value }));

/** The zone every pod lives in: a record name never breaks inside it. */
const ZONE = '.podu.dev';

/**
 * A record name in parts, each a place a line may break before: before every dot, except inside a trailing
 * "podu.dev", so `_vercel.podu.dev` wraps as `_vercel` / `.podu.dev` on a narrow phone. Joined, the parts are the name.
 */
export function recordNameParts(name: string): string[] {
  const zone = name.endsWith(ZONE) && name.length > ZONE.length ? ZONE : '';
  const head = name.slice(0, name.length - zone.length);
  const parts: string[] = [];
  let from = 0;
  for (let i = 1; i < head.length; i++) {
    if (head[i] === '.' && head[i - 1] !== '.') {
      parts.push(head.slice(from, i));
      from = i;
    }
  }
  if (head.length > from) parts.push(head.slice(from));
  if (zone) parts.push(zone);
  return parts;
}
