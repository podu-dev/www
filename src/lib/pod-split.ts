/**
 * Pod addresses in running text ("alice.podu.dev", "name.podu.dev"), so they can be shown as addresses (mono, the name
 * in pea-text). Display only: the text itself never changes.
 */

/**
 * Names under podu.dev that are Podu's own websites, not pods (content/rules.json `officialNames`; a test keeps the two
 * in step). They stay plain text.
 */
export const SITE_NAMES: ReadonlySet<string> = new Set(['www', 'dash']);

/**
 * One label, then ".podu.dev". Not part of a longer name ("_vercel.podu.dev", "a.b.podu.dev"), an email address, a path
 * or a URL ("https://alice.podu.dev/" is left alone), and not followed by more of a name or a path.
 */
const POD = /(?<![\w.@/:-])([a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)\.podu\.dev(?![\w/-]|\.\w)/g;

/** The text in pieces, with each pod address marked by its name. */
export function splitPods(text: string): { text: string; pod?: string }[] {
  const out: { text: string; pod?: string }[] = [];
  let at = 0;
  for (const m of text.matchAll(POD)) {
    if (SITE_NAMES.has(m[1])) continue;
    if (m.index > at) out.push({ text: text.slice(at, m.index) });
    out.push({ text: m[0], pod: m[1] });
    at = m.index + m[0].length;
  }
  if (at < text.length) out.push({ text: text.slice(at) });
  return out;
}
