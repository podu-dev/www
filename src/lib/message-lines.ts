/**
 * An error message from the dashboard set the way the site's own answers are: a bold title line and a line under it.
 * The first sentence is the title and the rest the line under it, word for word (nothing added, nothing dropped). A
 * message without a sentence end followed by more words is all title.
 */
export function messageLines(message: string): { title: string; sub: string | null } {
  const text = message.trim();
  const m = /^(.+?[.!?])\s+(\S[\s\S]*)$/.exec(text);
  return m ? { title: m[1], sub: m[2] } : { title: text, sub: null };
}
