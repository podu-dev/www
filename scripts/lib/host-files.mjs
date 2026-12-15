/**
 * Helpers for the static export: the files Cloudflare Pages reads (_headers, _redirects), the per-page script CSP,
 * and the HTML parsing that scripts/check-out.mjs reuses. Plain Node, no dependencies.
 */
import { createHash } from 'node:crypto';

/** Pages limits: lines in _headers are at most 2000 characters. */
export const MAX_HEADER_LINE = 2000;

export const CSP_META_PREFIX = '<meta http-equiv="Content-Security-Policy" content="';

const SCRIPT_RE = /<script\b([^>]*)>([\s\S]*?)<\/script>/gi;
const TYPE_RE = /\btype\s*=\s*"([^"]*)"/i;
const JS_TYPES = new Set(['', 'module', 'text/javascript', 'application/javascript']);

/** The text of every executable inline script (no src; JSON-LD and other data blocks are not scripts). */
export function inlineScripts(html) {
  const out = [];
  for (const [, attrs, body] of html.matchAll(SCRIPT_RE)) {
    if (/\bsrc\s*=/i.test(attrs)) continue;
    const type = (TYPE_RE.exec(attrs)?.[1] ?? '').trim().toLowerCase();
    if (JS_TYPES.has(type)) out.push(body);
  }
  return out;
}

/** A CSP source for one inline script: 'sha256-<base64>' of its UTF-8 text. */
export const cspHash = (text) => `'sha256-${createHash('sha256').update(text, 'utf8').digest('base64')}'`;

/**
 * Cloudflare Turnstile (the invisible check on the name check and Look up): its script and its iframe come from here,
 * and nothing else of Cloudflare's is allowed (developers.cloudflare.com/turnstile/reference/content-security-policy).
 */
export const TURNSTILE_ORIGIN = 'https://challenges.cloudflare.com';

/** script-src allowing this site's files, Turnstile's script and exactly these inline scripts. */
export const scriptCsp = (scripts) => `script-src 'self' ${TURNSTILE_ORIGIN} ${[...new Set(scripts.map(cspHash))].join(' ')}`.trim();

const CHARSET = '<meta charSet="utf-8"/>';

/**
 * Adds a <meta> CSP holding the page's inline script hashes, right after the charset meta (so it comes before any
 * script and the charset stays in the first bytes). Browsers enforce it together with the _headers policy.
 */
export function addCspMeta(html) {
  if (html.includes(CSP_META_PREFIX)) throw new Error('This page already has a CSP meta');
  const at = html.indexOf(CHARSET);
  if (at < 0) throw new Error('No charset meta to place the CSP meta after');
  const meta = `${CSP_META_PREFIX}${scriptCsp(inlineScripts(html))}"/>`;
  return html.slice(0, at + CHARSET.length) + meta + html.slice(at + CHARSET.length);
}

/** `guides/vercel.html` → `/guides/vercel`, `index.html` → `/`. */
export function routeOf(rel) {
  const path = rel.replace(/\\/g, '/').replace(/\.html$/, '');
  if (path === 'index') return '/';
  return `/${path.replace(/\/index$/, '')}`;
}

const ATTR_RE = /\s(?:href|src)="([^"]*)"/g;
const decode = (s) => s.replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#x27;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>');

/**
 * Every href/src that points at this site (starts with "/"), without its query or hash. Protocol-relative values
 * (`//host`) are returned as they are, so a check can flag them.
 */
export function localTargets(html) {
  const out = [];
  for (const [, raw] of html.matchAll(ATTR_RE)) {
    const v = decode(raw);
    if (!v.startsWith('/')) continue;
    if (v.startsWith('//')) {
      out.push(v);
      continue;
    }
    out.push(v.replace(/[?#].*$/, '') || '/');
  }
  return out;
}

/**
 * The full policy, sent as a header on every response. Its script-src allows inline scripts only because each page
 * also carries a <meta> CSP with its own script hashes (added at build time; enforced together, so only those scripts
 * run). Next.js's static export inlines its bootstrap data as scripts that differ per page, and a per-page header
 * with every hash would pass the 2000-character line limit of _headers.
 */
export function sitePolicy(dash) {
  return [
    "default-src 'self'",
    `script-src 'self' 'unsafe-inline' ${TURNSTILE_ORIGIN}`,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data:",
    "font-src 'self'",
    `connect-src 'self' ${dash}`,
    `frame-src ${TURNSTILE_ORIGIN}`,
    "manifest-src 'self'",
    "object-src 'none'",
    "base-uri 'none'",
    "form-action 'self'",
    "frame-ancestors 'none'",
    'upgrade-insecure-requests',
  ].join('; ');
}

/** out/_headers for Cloudflare Pages. */
export function headersFile(dash) {
  const block = (path, headers) => `${path}\n${headers.map((h) => `  ${h}`).join('\n')}\n`;
  const text = [
    block('/*', [
      'Strict-Transport-Security: max-age=63072000; includeSubDomains',
      'X-Content-Type-Options: nosniff',
      'X-Frame-Options: DENY',
      'Referrer-Policy: strict-origin-when-cross-origin',
      'Permissions-Policy: camera=(), microphone=(), geolocation=()',
      'Cross-Origin-Opener-Policy: same-origin',
      `Content-Security-Policy: ${sitePolicy(dash)}`,
    ]),
    block('/_next/static/*', ['Cache-Control: public, max-age=31536000, immutable']),
    block('/*.png', ['Cache-Control: public, max-age=604800']),
    block('/*.svg', ['Cache-Control: public, max-age=604800']),
    block('/manifest.webmanifest', ['Cache-Control: public, max-age=86400']),
    block('/.well-known/security.txt', ['Content-Type: text/plain; charset=utf-8', 'Cache-Control: public, max-age=86400']),
    // Next writes a .txt payload next to every page; keep those (and other text files) out of search results.
    block('/*.txt', ['X-Robots-Tag: noindex']),
    block('https://:project.pages.dev/*', ['X-Robots-Tag: noindex']),
  ].join('\n');
  const long = text.split('\n').find((l) => l.length > MAX_HEADER_LINE);
  if (long) throw new Error(`_headers line over ${MAX_HEADER_LINE} characters: ${long.slice(0, 80)}…`);
  return text;
}

/** out/_redirects: dashboard-only paths that someone may type on www go to the dashboard. */
export function redirectsFile(dash) {
  const rules = [
    ['/claim', `${dash}/claim`, 301],
    ['/claim/*', `${dash}/claim/:splat`, 301],
    ['/pods', `${dash}/pods`, 301],
    ['/pods/*', `${dash}/pods/:splat`, 301],
    ['/admin', `${dash}/admin`, 301],
    ['/admin/*', `${dash}/admin/:splat`, 301],
    ['/report', `${dash}/report`, 301],
    ['/signin', `${dash}/signin`, 301],
    ['/api/*', `${dash}/api/:splat`, 308],
  ];
  return rules.map((r) => `${r.join(' ')}\n`).join('');
}
