import { DASH_URL } from './dash';
import { DEFAULT_DASH_URL } from './dash-origin.mjs';

export type SiteHref = { href: string; kind: 'www' | 'file' | 'dash' | 'external' | 'other' };

const WWW_ORIGIN = 'https://www.podu.dev';
const BASE = new URL(WWW_ORIGIN);
const DASH_EXACT = new Set(['/signin', '/claim', '/pods', '/admin', '/report']);
const DASH_PREFIXES = ['/pods/', '/admin/', '/api/', '/claim/'];

const isDashPath = (path: string) => DASH_EXACT.has(path) || DASH_PREFIXES.some((p) => path.startsWith(p));

function unsupported(href: string): never {
  throw new Error(`Unsupported link in site content: "${href}"`);
}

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
