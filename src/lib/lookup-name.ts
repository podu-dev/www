const MAX_INPUT = 100;
const SUFFIX = '.podu.dev';
const SCHEME = /^[a-z][a-z0-9+.-]*:\/\//;

export function lookupName(raw: string | null | undefined): string {
  const host = (raw ?? '').trim().toLowerCase().replace(SCHEME, '').split('/')[0].replace(/\.$/, '');
  const bare = host.endsWith(SUFFIX) && host.length > SUFFIX.length ? host.slice(0, -SUFFIX.length) : host;
  return bare.slice(0, MAX_INPUT);
}
