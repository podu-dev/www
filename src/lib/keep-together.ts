/**
 * Words that should not be split across lines in running text. Display only: the text itself never changes.
 */

/**
 * Tokens a line break would split in a way that reads badly, kept on one line:
 *  - a word joined to a number by a hyphen, like the postcode "Dhaka-1215";
 *  - a number joined to a word by a hyphen, like "30-day" or "48-hour" (not the end of a longer token like "IPv4-only");
 *  - the name "Let's Encrypt" (either apostrophe);
 *  - the address parts "Suite 501" and "Level 4";
 *  - a compound of three or more words joined by hyphens, like "step-by-step" or "denial-of-service" (a whole token,
 *    not part of a longer one; two-word compounds like "my-app" may still break at the hyphen).
 */
const KEEP = /(?<![\p{L}\p{N}-])\p{L}+(?:-\p{L}+){2,}(?![\p{L}\p{N}-])|\p{L}+-\d+|(?<![\p{L}\p{N}-])\d+-\p{L}+|Let['\u2019]s Encrypt|\b(?:Suite|Level) \d+\b/gu;

/** The text in pieces, with each token above marked `keep` (shown on one line). */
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

/**
 * Text split before its last `words` words (two by default): shown on one line, so a link never leaves one word alone
 * on a line, and a sentence end like "belongs to someone." never leaves two.
 */
export function linkTail(text: string, words = 2): { head: string; tail: string } {
  const m = new RegExp(`^([\\s\\S]*\\s)?(\\S+(?:\\s+\\S+){${Math.max(0, words - 1)}})$`).exec(text);
  return m ? { head: m[1] ?? '', tail: m[2] } : { head: '', tail: text };
}
