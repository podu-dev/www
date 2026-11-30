const KEEP = /(?<![\p{L}\p{N}-])\p{L}+(?:-\p{L}+){2,}(?![\p{L}\p{N}-])|\p{L}+-\d+|(?<![\p{L}\p{N}-])\d+-\p{L}+|Let['\u2019]s Encrypt|\b(?:Suite|Level) \d+\b/gu;

export function keepTokens(text: string): { text: string; keep: boolean }[] {
  const out: { text: string; keep: boolean }[] = [];
  let at = 0;
  for (const m of text.matchAll(KEEP)) {
    if (m.index > at) out.push({ text: text.slice(at, m.index), keep: false });
    out.push({ text: m[0], keep: true });
    at = m.index + m[0].length;
  }
  if (at < text.length) out.push({ text: text.slice(at), keep: false });
  return out;
}

export function linkTail(text: string, words = 2): { head: string; tail: string } {
  const m = new RegExp(`^([\\s\\S]*\\s)?(\\S+(?:\\s+\\S+){${Math.max(0, words - 1)}})$`).exec(text);
  return m ? { head: m[1] ?? '', tail: m[2] } : { head: '', tail: text };
}
