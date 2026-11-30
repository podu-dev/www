const SCRIPT_BODY_RE = /(<script\b[^>]*>)[\s\S]*?(<\/script>)/gi;
const EMAIL_RE = /[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,}/g;
const MARK_RE = /<!--email_(off|on)-->/g;

export function unguardedEmails(html) {
  const text = html.replace(SCRIPT_BODY_RE, '$1$2');
  const found = [];
  let off = false;
  let at = 0;
  const scan = (chunk) => {
    if (!off) for (const [m] of chunk.matchAll(EMAIL_RE)) found.push(m);
  };
  for (const m of text.matchAll(MARK_RE)) {
    scan(text.slice(at, m.index));
    off = m[1] === 'off';
    at = m.index + m[0].length;
  }
  off = false;
  scan(text.slice(at));
  return found;
}
