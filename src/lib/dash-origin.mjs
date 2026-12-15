/**
 * The dashboard origin (dash.podu.dev) the static site links to and calls from the browser. Read from the build-time
 * env NEXT_PUBLIC_DASH_URL; plain JavaScript so both the Next build and scripts/postbuild.mjs (the CSP) use it.
 */
export const DEFAULT_DASH_URL = 'https://dash.podu.dev';

const LOCAL_HOSTS = new Set(['localhost', '127.0.0.1', '[::1]']);

/**
 * Validates NEXT_PUBLIC_DASH_URL and returns its origin (no trailing slash). Unset or blank = the production
 * dashboard. Only a bare https origin is accepted (plain http for localhost only); anything else throws.
 * @param {string | undefined} raw
 * @returns {string}
 */
export function dashOrigin(raw) {
  const value = (raw ?? '').trim();
  if (!value) return DEFAULT_DASH_URL;
  const fail = () => {
    throw new Error(`NEXT_PUBLIC_DASH_URL must be a bare https origin such as ${DEFAULT_DASH_URL} (got "${value}")`);
  };
  let url;
  try {
    url = new URL(value);
  } catch {
    return fail();
  }
  const secure = url.protocol === 'https:' || (url.protocol === 'http:' && LOCAL_HOSTS.has(url.hostname));
  const bare = url.pathname === '/' && !url.search && !url.hash && !url.username && !url.password && !value.endsWith('#');
  if (!secure || !bare) return fail();
  return url.origin;
}
