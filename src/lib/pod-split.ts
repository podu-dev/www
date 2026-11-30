export const SITE_NAMES: ReadonlySet<string> = new Set(['www', 'dash']);

const POD = /(?<![\w.@/:-])([a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)\.podu\.dev(?![\w/-]|\.\w)/g;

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
