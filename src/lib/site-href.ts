import { DASH_URL } from './dash';
import { DEFAULT_DASH_URL } from './dash-origin.mjs';

/**
 * Where a link goes: a page of this site (`www`), a file on this site such as security.txt (`file`: a plain link, not
 * a page to prefetch), the dashboard, another site, or an anchor / mail link (`other`).
 */
export type SiteHref = { href: string; kind: 'www' | 'file' | 'dash' | 'external' | 'other' };

const WWW_ORIGIN = 'https://www.podu.dev';
const BASE = new URL(WWW_ORIGIN);
/** App paths that only exist on the dashboard (sign-in, claim, My Pods, Admin, the report form, the API). */
const DASH_EXACT = new Set(['/signin', '/claim', '/pods', '/admin', '/report']);
const DASH_PREFIXES = ['/pods/', '/admin/', '/api/', '/claim/'];

const isDashPath = (path: string) => DASH_EXACT.has(path) || DASH_PREFIXES.some((p) => path.startsWith(p));

function unsupported(href: string): never {
  throw new Error(`Unsupported link in site content: "${href}"`);
}

/**
 * Maps a link from the exported content (the app's own paths) to where it lives now. Public pages stay on www;
 * dashboard pages go to the dashboard origin with their query and hash; the report form on /abuse (`/abuse#report`,
 * `/abuse?pod=x#report`) is /report on the dashboard. Anchors and mailto links are left alone. Anything else throws,
 * so a link the site can't place fails the build instead of shipping broken. The content writes dashboard pages in full
 * (https://dash.podu.dev/...); those keep their path, query and hash on the build-time dashboard origin (NEXT_PUBLIC_DASH_URL).
 */
export function siteHref(href: string, dash: string = DASH_URL): SiteHref {
  if (href.startsWith('#')) return { href, kind: 'other' };
  if (href.startsWith('mailto:')) return { href, kind: 'other' };
  if (href === WWW_ORIGIN || href.startsWith(`${WWW_ORIGIN}/`)) return siteHref(href.slice(WWW_ORIGIN.length) || '/', dash);
  if (href === DEFAULT_DASH_URL || href.startsWith(`${DEFAULT_DASH_URL}/`) || href.startsWith(`${DEFAULT_DASH_URL}?`) || href.startsWith(`${DEFAULT_DASH_URL}#`)) {
    const url = new URL(href);
    return { href: `${dash}${url.pathname}${url.search}${url.hash}`, kind: 'dash' };
  }
  if (href.startsWith('https://')) return { href, kind: 'external' };
  if (!href.startsWith('/') || href.startsWith('//') || href.startsWith('/\\')) unsupported(href);

  const url = new URL(href, BASE);
  if (url.origin !== WWW_ORIGIN) unsupported(href);
  if (url.pathname === '/abuse' && url.hash === '#report') return { href: `${dash}/report${url.search}`, kind: 'dash' };
  if (isDashPath(url.pathname)) return { href: `${dash}${url.pathname}${url.search}${url.hash}`, kind: 'dash' };
  const last = url.pathname.slice(url.pathname.lastIndexOf('/') + 1);
  return { href, kind: last.includes('.') ? 'file' : 'www' };
}
