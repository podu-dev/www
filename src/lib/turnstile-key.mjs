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
