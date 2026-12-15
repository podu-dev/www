import { DASH_URL } from './dash';

/**
 * The dashboard's current announcement bar and popup for www (GET /api/announcements?site=www), read after the page
 * has loaded. The answer is `{ bar, popup }`, each null or
 * `{ id, kind, tone, title, body, linkText, linkUrl, showOnce, version }` (version changes whenever the message is
 * edited). Everything here is plain text; anything that doesn't fit the shape is dropped, so a bad answer shows nothing.
 */

/** How long the page waits for the answer before it gives up and shows nothing. */
export const ANNOUNCEMENTS_TIMEOUT_MS = 4000;

export type AnnouncementTone = 'info' | 'warning';
export type AnnouncementLink = { text: string; href: string; rel: 'noopener' | undefined };
export type Announcement = {
  id: number;
  tone: AnnouncementTone;
  title: string;
  body: string;
  /** Null unless both the text and an https address came with it. */
  link: AnnouncementLink | null;
  showOnce: boolean;
  version: number;
};
export type Announcements = { bar: Announcement | null; popup: Announcement | null };

export const NO_ANNOUNCEMENTS: Announcements = Object.freeze({ bar: null, popup: null });

/** The browser storage key that marks a show-once popup as closed; the dashboard uses the same one. */
export const seenKey = (id: number, version: number): string => `podu-announcement-${id}-${version}`;

type Obj = Record<string, unknown>;
const isObj = (v: unknown): v is Obj => typeof v === 'object' && v !== null && !Array.isArray(v);
const isTone = (v: unknown): v is AnnouncementTone => v === 'info' || v === 'warning';
const isOptText = (v: unknown): v is string | null => v === null || typeof v === 'string';

function parseUrl(url: string): URL | null {
  try {
    return new URL(url);
  } catch {
    return null;
  }
}

/** The link to draw, or null unless both the text and an absolute https address are there. */
function announcementLink(text: string | null, url: string | null): AnnouncementLink | null {
  if (!text || !url) return null;
  const parsed = parseUrl(url);
  if (!parsed || parsed.protocol !== 'https:') return null;
  const host = parsed.hostname;
  const onPodu = host === 'podu.dev' || host.endsWith('.podu.dev');
  return { text, href: url, rel: onPodu ? undefined : 'noopener' };
}

/** One item of the answer, for its slot; null when it is missing or has the wrong shape. */
function parseItem(v: unknown, kind: 'bar' | 'popup'): Announcement | null {
  if (!isObj(v) || v.kind !== kind) return null;
  const { id, tone, title, body, linkText, linkUrl, showOnce, version } = v;
  if (typeof id !== 'number' || !Number.isSafeInteger(id) || id < 1) return null;
  if (typeof version !== 'number' || !Number.isSafeInteger(version) || version < 0) return null;
  if (!isTone(tone) || typeof title !== 'string' || title === '' || typeof body !== 'string') return null;
  if (!isOptText(linkText) || !isOptText(linkUrl) || typeof showOnce !== 'boolean') return null;
  return { id, tone, title, body, link: announcementLink(linkText, linkUrl), showOnce, version };
}

/** Validates the answer at the boundary: anything but a 200 with both keys present is nothing. */
export function parseAnnouncements(status: number, body: unknown): Announcements {
  if (status !== 200 || !isObj(body) || !('bar' in body) || !('popup' in body)) return NO_ANNOUNCEMENTS;
  return { bar: parseItem(body.bar, 'bar'), popup: parseItem(body.popup, 'popup') };
}

/**
 * Asks the dashboard once (GET, no cookies) and gives up after ANNOUNCEMENTS_TIMEOUT_MS. Never throws: a failed fetch,
 * a timeout, an abort or an unreadable answer is NO_ANNOUNCEMENTS.
 */
export async function fetchAnnouncements(signal?: AbortSignal, fetchImpl: typeof fetch = fetch): Promise<Announcements> {
  const ctl = new AbortController();
  const stop = () => ctl.abort();
  signal?.addEventListener('abort', stop);
  if (signal?.aborted) stop();
  const timer = setTimeout(stop, ANNOUNCEMENTS_TIMEOUT_MS);
  try {
    const res = await fetchImpl(`${DASH_URL}/api/announcements?site=www`, { method: 'GET', credentials: 'omit', signal: ctl.signal });
    const body: unknown = await res.json().catch(() => null);
    return ctl.signal.aborted ? NO_ANNOUNCEMENTS : parseAnnouncements(res.status, body);
  } catch {
    // Offline, refused by CORS, or aborted by the timer or the caller: show nothing.
    return NO_ANNOUNCEMENTS;
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener('abort', stop);
  }
}
