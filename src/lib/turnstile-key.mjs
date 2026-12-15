/**
 * The Cloudflare Turnstile site key (the public half of the invisible `podu-www` widget) that the static site renders
 * the widget with. Read from the build-time env NEXT_PUBLIC_TURNSTILE_SITE_KEY; plain JavaScript so next.config.ts can
 * check it before the build. Unset = no widget: the name check and Look up send an empty token (the dashboard accepts
 * that only while its own TURNSTILE_SECRET is unset).
 */
const KEY_RE = /^[A-Za-z0-9_-]{8,100}$/;

/**
 * Validates NEXT_PUBLIC_TURNSTILE_SITE_KEY: blank = '' (Turnstile off), else a bare key of letters, digits, `_` and `-`.
 * Anything else throws (without echoing the value).
 * @param {string | undefined} raw
 * @returns {string}
 */
export function turnstileSiteKey(raw) {
  const value = (raw ?? '').trim();
  if (!value) return '';
  if (!KEY_RE.test(value)) throw new Error('NEXT_PUBLIC_TURNSTILE_SITE_KEY must be a bare Turnstile site key (letters, digits, _ and -)');
  return value;
}
