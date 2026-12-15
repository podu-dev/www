/**
 * Email addresses the host would rewrite. Cloudflare's Email Address Obfuscation (on by default on proxied zones)
 * replaces every address in a page's HTML text and in mailto links with "[email protected]" and a decoding script,
 * which breaks hydration and hides the address without JavaScript. It leaves alone anything between
 * `<!--email_off-->` and `<!--email_on-->`, and script bodies. Plain Node, no dependencies.
 */

const SCRIPT_BODY_RE = /(<script\b[^>]*>)[\s\S]*?(<\/script>)/gi;
const EMAIL_RE = /[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,}/g;
const MARK_RE = /<!--email_(off|on)-->/g;

/** Every address in the HTML outside script bodies that is not inside an email_off … email_on region, in order. */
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
  // After the last marker: a region left open is not trusted (the host may not honour it), so it is checked too.
  off = false;
  scan(text.slice(at));
  return found;
}
