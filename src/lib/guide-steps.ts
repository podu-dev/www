import type { GuideRecord, Part, Parts } from '@/content/types';

/** The plain words of rich text. */
const plain = (parts: Parts) => parts.map((p) => p.text).join('');

/** A sentence break inside a paragraph: a full stop, question mark or colon followed by a space and more words. */
const BREAK = /[.?:] (?=\S)/;

export type PoduStep = { paras: Parts[]; records: boolean };

/**
 * A guide's "In Podu" paragraphs as numbered steps. Each paragraph is a step, except a one-sentence lead-in such as
 * "We create:" or "Together they look like this:", which stays with the step before it. The records go after the
 * first step that ends with a colon; when none does, after the list (`recordsAfter`).
 */
export function poduSteps(podu: readonly Parts[]): { steps: PoduStep[]; recordsAfter: boolean } {
  const steps: PoduStep[] = [];
  for (const para of podu) {
    const text = plain(para).trim();
    const leadIn = text.endsWith(':') && !BREAK.test(text);
    if (leadIn && steps.length > 0) steps[steps.length - 1].paras.push(para);
    else steps.push({ paras: [para], records: false });
  }
  const at = steps.find((s) => s.paras.some((p) => plain(p).trim().endsWith(':')));
  if (at) at.records = true;
  return { steps, recordsAfter: !at };
}

/** Longest lead a troubleshooting item may have, colon included. */
const LEAD_MAX = 66;

/**
 * The short lead of a troubleshooting item, such as "Invalid configuration:" in "Invalid configuration: compare…",
 * so it can be set in bold. Nothing is added, removed or re-cased: `lead` ends with the colon, `rest` starts with the
 * space after it. Null when the first sentence ends before any colon, the lead is long, or a link comes first.
 */
export function troubleLead(item: Parts): { lead: Parts; rest: Parts } | null {
  let length = 0;
  for (let i = 0; i < item.length; i++) {
    const part = item[i];
    if (part.kind === 'link') return null;
    if (part.kind === 'text') {
      const m = BREAK.exec(part.text);
      if (m) {
        if (m[0][0] !== ':' || length + m.index + 1 > LEAD_MAX) return null;
        const lead = [...item.slice(0, i), { kind: 'text', text: part.text.slice(0, m.index + 1) } as Part];
        const rest = [{ kind: 'text', text: part.text.slice(m.index + 1) } as Part, ...item.slice(i + 1)];
        return { lead, rest };
      }
    }
    length += part.text.length;
    if (length > LEAD_MAX) return null;
  }
  return null;
}

/**
 * A record name that is the example pod address or a name under it, in the parts the brand colours: `before` (a
 * sub-name like "_atproto."), the pod name, and ".podu.dev". Null for any other name.
 */
export function podNameParts(name: string): { before: string; pod: string; suffix: string } | null {
  const m = /^(.*?)([^.]+)(\.podu\.dev)$/.exec(name);
  return m ? { before: m[1], pod: m[2], suffix: m[3] } : null;
}

export type GuideRecordRow = { name: string; type: string; value: string; note: string | null };

/**
 * A guide's records as rows for the record block: the full name as the content's record block writes it, the type,
 * the value to paste (unquoted, from `records`) and the note from a `; note` line just before it (like "optional").
 * The block and the records must agree line for line; anything else is a content error and fails the build.
 */
export function guideRecordRows(records: readonly GuideRecord[], block: string): GuideRecordRow[] {
  const rows: GuideRecordRow[] = [];
  let note: string | null = null;
  for (const line of block.split('\n').map((l) => l.trim()).filter(Boolean)) {
    if (line.startsWith(';')) {
      note = line.slice(1).trim() || null;
      continue;
    }
    const [name, type] = line.split(/\s+/);
    const record = records[rows.length];
    if (!record || record.type !== type) throw new Error(`Record block line "${line}" doesn't match record ${rows.length + 1}`);
    rows.push({ name, type, value: record.value, note });
    note = null;
  }
  if (rows.length !== records.length) throw new Error(`Record block has ${rows.length} lines for ${records.length} records`);
  return rows;
}
