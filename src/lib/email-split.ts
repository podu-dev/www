/**
 * Email addresses in running text. Display only: the text itself never changes.
 */

/** An address: local part, "@", a domain ending in letters (a full stop after it ends the sentence, not the address). */
const EMAIL = /[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,}/g;

/** The text in pieces, with each email address marked `email`. */
export function splitEmails(text: string): { text: string; email: boolean }[] {
  const out: { text: string; email: boolean }[] = [];
  let at = 0;
  for (const m of text.matchAll(EMAIL)) {
    if (m.index > at) out.push({ text: text.slice(at, m.index), email: false });
    out.push({ text: m[0], email: true });
    at = m.index + m[0].length;
  }
  if (at < text.length) out.push({ text: text.slice(at), email: false });
  return out;
}
