const MAX_INPUT = 100;
const SUFFIX = '.podu.dev';
const SCHEME = /^[a-z][a-z0-9+.-]*:\/\//;

/**
 * The looked-up name, normalised like the app's lookup (trim, lower-case), so a pasted address finds its pod: a
 * scheme, anything from the first "/" on, a trailing dot and a trailing ".podu.dev" are removed. A bare "podu.dev"
 * stays as typed. Empty when there is none. The dashboard API does the same; this one fills the form and the title.
 */
export function lookupName(raw: string | null | undefined): string {
  const host = (raw ?? '').trim().toLowerCase().replace(SCHEME, '').split('/')[0].replace(/\.$/, '');
  const bare = host.endsWith(SUFFIX) && host.length > SUFFIX.length ? host.slice(0, -SUFFIX.length) : host;
  return bare.slice(0, MAX_INPUT);
}
