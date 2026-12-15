import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  ANNOUNCEMENTS_TIMEOUT_MS,
  fetchAnnouncements,
  NO_ANNOUNCEMENTS,
  parseAnnouncements,
  seenKey,
} from '@/lib/announcements-api';

const API = 'https://dash.podu.dev/api/announcements?site=www';

const BAR = {
  id: 1,
  kind: 'bar',
  tone: 'warning',
  title: 'Podu opens on 9 February 2027.',
  body: 'You can look around; claiming opens on launch day.',
  linkText: null,
  linkUrl: null,
  showOnce: false,
  version: 1000,
};
const POPUP = { ...BAR, id: 2, kind: 'popup', tone: 'info', showOnce: true, version: 2000 };

const reply = (body: unknown, status = 200) =>
  Promise.resolve(new Response(typeof body === 'string' ? body : JSON.stringify(body), { status }));

afterEach(() => {
  vi.useRealTimers();
});

describe('seenKey', () => {
  it('is the same key the dashboard uses, so an edit (new version) is a new key', () => {
    expect(seenKey(2, 2000)).toBe('podu-announcement-2-2000');
    expect(seenKey(2, 2001)).not.toBe(seenKey(2, 2000));
  });
});

describe('parseAnnouncements', () => {
  it('reads a bar and a popup', () => {
    const out = parseAnnouncements(200, { bar: BAR, popup: POPUP });
    expect(out.bar).toEqual({ id: 1, tone: 'warning', title: BAR.title, body: BAR.body, link: null, showOnce: false, version: 1000 });
    expect(out.popup).toMatchObject({ id: 2, tone: 'info', showOnce: true, version: 2000, link: null });
  });

  it('reads nulls as nothing', () => {
    expect(parseAnnouncements(200, { bar: null, popup: null })).toEqual(NO_ANNOUNCEMENTS);
  });

  it('drops only the odd item', () => {
    for (const bad of [
      { ...BAR, id: '1' },
      { ...BAR, id: -1 },
      { ...BAR, id: 1.5 },
      { ...BAR, kind: 'popup' },
      { ...BAR, tone: 'danger' },
      { ...BAR, title: '' },
      { ...BAR, title: 3 },
      { ...BAR, body: null },
      { ...BAR, linkText: 4 },
      { ...BAR, linkUrl: {} },
      { ...BAR, showOnce: 'yes' },
      { ...BAR, version: 'x' },
      { ...BAR, version: Number.NaN },
      'bar',
      [BAR],
    ]) {
      const out = parseAnnouncements(200, { bar: bad, popup: POPUP });
      expect(out.bar).toBeNull();
      expect(out.popup).not.toBeNull();
    }
    expect(parseAnnouncements(200, { bar: BAR, popup: { ...POPUP, kind: 'bar' } }).popup).toBeNull();
  });

  it('a bad whole answer is nothing', () => {
    for (const body of [null, 'x', [], { bar: BAR }, { popup: POPUP }, 42]) {
      expect(parseAnnouncements(200, body)).toEqual(NO_ANNOUNCEMENTS);
    }
    expect(parseAnnouncements(400, { bar: BAR, popup: POPUP })).toEqual(NO_ANNOUNCEMENTS);
    expect(parseAnnouncements(503, { bar: BAR, popup: POPUP })).toEqual(NO_ANNOUNCEMENTS);
  });

  it('keeps a link only with both its text and an https address', () => {
    const link = (linkText: unknown, linkUrl: unknown) => parseAnnouncements(200, { bar: { ...BAR, linkText, linkUrl }, popup: null }).bar?.link;
    expect(link('Read more', 'https://www.podu.dev/rules')).toEqual({ text: 'Read more', href: 'https://www.podu.dev/rules', rel: undefined });
    expect(link('Status', 'https://status.example.com/')).toEqual({ text: 'Status', href: 'https://status.example.com/', rel: 'noopener' });
    expect(link('Read more', 'http://www.podu.dev/rules')).toBeNull();
    expect(link('Read more', 'javascript:alert(1)')).toBeNull();
    expect(link('Read more', '/rules')).toBeNull();
    expect(link('Read more', 'not a url')).toBeNull();
    expect(link('', 'https://www.podu.dev/')).toBeNull();
    expect(link(null, 'https://www.podu.dev/')).toBeNull();
    expect(link('Read more', null)).toBeNull();
    // An odd link only loses the link, the message stays.
    expect(parseAnnouncements(200, { bar: { ...BAR, linkText: 'x', linkUrl: 'data:text/html,hi' }, popup: null }).bar).not.toBeNull();
  });
});

describe('fetchAnnouncements', () => {
  it('asks the dashboard once with a GET and no credentials', async () => {
    const fetchImpl = vi.fn(() => reply({ bar: BAR, popup: null }));
    const out = await fetchAnnouncements(undefined, fetchImpl as unknown as typeof fetch);
    expect(fetchImpl).toHaveBeenCalledTimes(1);
    expect(fetchImpl).toHaveBeenCalledWith(API, expect.objectContaining({ method: 'GET', credentials: 'omit' }));
    expect(out.bar?.title).toBe(BAR.title);
    expect(out.popup).toBeNull();
  });

  it('a failed fetch, bad JSON or an error status is nothing, never a throw', async () => {
    const cases = [
      () => Promise.reject(new TypeError('Failed to fetch')),
      () => reply('{not json'),
      () => reply({ error: 'x' }, 500),
    ];
    for (const impl of cases) {
      await expect(fetchAnnouncements(undefined, vi.fn(impl) as unknown as typeof fetch)).resolves.toEqual(NO_ANNOUNCEMENTS);
    }
  });

  it(`gives up after ${ANNOUNCEMENTS_TIMEOUT_MS} ms`, async () => {
    vi.useFakeTimers();
    let seen: AbortSignal | undefined;
    const fetchImpl = vi.fn((_url: string, init: RequestInit) => {
      seen = init.signal ?? undefined;
      return new Promise<Response>((_, reject) => init.signal?.addEventListener('abort', () => reject(new DOMException('aborted', 'AbortError'))));
    });
    const p = fetchAnnouncements(undefined, fetchImpl as unknown as typeof fetch);
    expect(ANNOUNCEMENTS_TIMEOUT_MS).toBe(4000);
    await vi.advanceTimersByTimeAsync(ANNOUNCEMENTS_TIMEOUT_MS - 1);
    expect(seen?.aborted).toBe(false);
    await vi.advanceTimersByTimeAsync(1);
    await expect(p).resolves.toEqual(NO_ANNOUNCEMENTS);
  });

  it('stops when the caller aborts', async () => {
    const ctl = new AbortController();
    const fetchImpl = vi.fn((_url: string, init: RequestInit) =>
      new Promise<Response>((_, reject) => init.signal?.addEventListener('abort', () => reject(new DOMException('aborted', 'AbortError')))),
    );
    const p = fetchAnnouncements(ctl.signal, fetchImpl as unknown as typeof fetch);
    ctl.abort();
    await expect(p).resolves.toEqual(NO_ANNOUNCEMENTS);
  });
});
