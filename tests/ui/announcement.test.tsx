import { readFileSync } from 'node:fs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { Announcements } from '@/components/announcement';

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
const POPUP = { ...BAR, id: 2, kind: 'popup', tone: 'info', title: 'Welcome to Podu', body: 'Free name.podu.dev addresses.', showOnce: true, version: 2000 };
const KEY = 'podu-announcement-2-2000';

const reply = (body: unknown, status = 200) =>
  Promise.resolve(new Response(typeof body === 'string' ? body : JSON.stringify(body), { status }));

const showModal = vi.fn(function (this: HTMLDialogElement) {
  this.setAttribute('open', '');
});
let fetchMock: ReturnType<typeof vi.fn>;

beforeEach(() => {
  window.localStorage.clear();
  showModal.mockClear();
  HTMLDialogElement.prototype.showModal = showModal;
  fetchMock = vi.fn();
  vi.stubGlobal('fetch', fetchMock);
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

const settle = () => new Promise((r) => setTimeout(r, 400));
const bar = () => screen.findByRole('complementary', { name: 'Announcement' });
const close = (dialog: HTMLElement) => fireEvent(dialog, new Event('close'));

describe('Announcements', () => {
  it('asks the dashboard once, after load, with a GET and no credentials, and shows the bar: title bold, then the text', async () => {
    fetchMock.mockReturnValue(reply({ bar: BAR, popup: null }));
    render(<Announcements />);
    expect(fetchMock).not.toHaveBeenCalled(); // waits for an idle moment after load
    const aside = await bar();
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock).toHaveBeenCalledWith(API, expect.objectContaining({ method: 'GET', credentials: 'omit' }));
    expect(aside).toHaveTextContent('Podu opens on 9 February 2027. You can look around; claiming opens on launch day.');
    expect(aside.querySelector('b')).toHaveTextContent(BAR.title);
    expect(aside).toHaveAttribute('data-tone', 'warning');
    expect(aside).not.toHaveAttribute('aria-live');
    expect(aside.querySelector('[aria-live], [role="status"], [role="alert"]')).toBeNull();
    expect(screen.queryByRole('dialog', { hidden: true })).toBeNull();
    expect(showModal).not.toHaveBeenCalled();
  });

  it('on phones hides the text visually but keeps it for screen readers', () => {
    const css = readFileSync('src/components/announcement.module.css', 'utf8');
    expect(css).toMatch(/\.barBody \{[^}]*position: absolute;[^}]*clip: rect\(0 0 0 0\)/);
    expect(css).not.toMatch(/\.barBody \{[^}]*display: none/);
  });

  it('on phones a long link wraps inside the bar (no sideways scroll); from 820 px the row stays on one line', () => {
    const css = readFileSync('src/components/announcement.module.css', 'utf8');
    const [phone, rest] = css.split('@media (min-width: 820px) {');
    const wide = rest.slice(0, rest.indexOf('\n}\n'));
    const rule = (sheet: string, sel: string) => sheet.match(new RegExp(`\\.${sel} \\{([^}]*)\\}`))?.[1] ?? '';
    expect(rule(phone, 'barText')).toMatch(/flex-wrap: wrap/);
    expect(rule(phone, 'barLine')).toMatch(/flex: 1 1 12rem/);
    expect(rule(phone, 'barLink')).toMatch(/white-space: normal/);
    expect(rule(phone, 'barLink')).toMatch(/overflow-wrap: anywhere/);
    expect(rule(phone, 'barLink')).toMatch(/min-height: 44px/);
    expect(rule(phone, 'barLink')).not.toMatch(/nowrap/);
    expect(rule(wide, 'barText')).toMatch(/flex-wrap: nowrap/);
    expect(rule(wide, 'barLink')).toMatch(/white-space: nowrap/);
  });

  it('shows nothing before the page has loaded', async () => {
    fetchMock.mockReturnValue(reply({ bar: BAR, popup: POPUP }));
    const state = vi.spyOn(document, 'readyState', 'get').mockReturnValue('loading');
    const { container } = render(<Announcements />);
    await settle();
    expect(fetchMock).not.toHaveBeenCalled();
    expect(container).toBeEmptyDOMElement();
    state.mockReturnValue('complete');
    window.dispatchEvent(new Event('load'));
    await bar();
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('renders the text as text: markup stays literal', async () => {
    fetchMock.mockReturnValue(reply({ bar: { ...BAR, title: '<b>Bold</b> & <i>it</i>', body: '<script>x()</script>' }, popup: null }));
    render(<Announcements />);
    const aside = await bar();
    expect(aside).toHaveTextContent('<b>Bold</b> & <i>it</i> <script>x()</script>');
    expect(aside.querySelectorAll('b')).toHaveLength(1);
    expect(aside.querySelector('i, script')).toBeNull();
  });

  it('draws an https link and drops any other', async () => {
    fetchMock.mockReturnValue(
      reply({ bar: { ...BAR, linkText: 'Read the rules', linkUrl: 'https://www.podu.dev/rules' }, popup: { ...POPUP, linkText: 'Click', linkUrl: 'javascript:alert(1)' } }),
    );
    render(<Announcements />);
    const link = await screen.findByRole('link', { name: 'Read the rules' });
    expect(link).toHaveAttribute('href', 'https://www.podu.dev/rules');
    await waitFor(() => expect(showModal).toHaveBeenCalledTimes(1));
    expect(screen.queryByRole('link', { name: 'Click' })).toBeNull();
    expect(document.querySelector('a[href^="javascript"]')).toBeNull();
  });

  it('an http link is dropped, the message stays', async () => {
    fetchMock.mockReturnValue(reply({ bar: { ...BAR, linkText: 'Read', linkUrl: 'http://www.podu.dev/rules' }, popup: null }));
    render(<Announcements />);
    const aside = await bar();
    expect(aside).toHaveTextContent(BAR.title);
    expect(screen.queryByRole('link')).toBeNull();
  });

  it('opens the popup as a modal dialog labelled by its title, with a kicker and one autofocused Close button', async () => {
    fetchMock.mockReturnValue(reply({ bar: null, popup: POPUP }));
    render(<Announcements />);
    await waitFor(() => expect(showModal).toHaveBeenCalledTimes(1));
    const dialog = screen.getByRole('dialog', { name: 'Welcome to Podu' });
    expect(dialog.tagName).toBe('DIALOG');
    expect(dialog).toHaveTextContent('Announcement');
    expect(dialog).toHaveTextContent('Free name.podu.dev addresses.');
    const buttons = screen.getAllByRole('button');
    expect(buttons.map((b) => b.textContent)).toEqual(['Close']);
    expect(buttons[0]).toHaveAttribute('type', 'submit');
    expect(buttons[0].closest('form')).toHaveAttribute('method', 'dialog');
    expect(buttons[0]).toHaveFocus();
    expect(readFileSync('src/components/button.module.css', 'utf8')).toMatch(/\.primary, [^{]*\{[^}]*min-height: 44px/);
    expect(screen.queryByRole('complementary')).toBeNull();
  });

  it('focus lands on Close even when the popup has a link, as in a browser (showModal focuses the first focusable)', async () => {
    // A browser's showModal moves focus to the first focusable element unless one carries the autofocus attribute;
    // React's autoFocus is a focus() call at mount, while the dialog is still closed, so it does not count.
    showModal.mockImplementationOnce(function (this: HTMLDialogElement) {
      this.setAttribute('open', '');
      (this.querySelector('[autofocus], a[href], button') as HTMLElement | null)?.focus();
    });
    fetchMock.mockReturnValue(reply({ bar: null, popup: { ...POPUP, linkText: 'Read the rules', linkUrl: 'https://www.podu.dev/rules' } }));
    render(<Announcements />);
    await waitFor(() => expect(showModal).toHaveBeenCalledTimes(1));
    expect(screen.getByRole('button', { name: 'Close' })).toHaveFocus();
  });

  it('a warning popup says Important', async () => {
    fetchMock.mockReturnValue(reply({ bar: null, popup: { ...POPUP, tone: 'warning' } }));
    render(<Announcements />);
    await waitFor(() => expect(showModal).toHaveBeenCalledTimes(1));
    expect(screen.getByRole('dialog')).toHaveTextContent('Important');
  });

  it('show once: closing remembers it, so the same version does not open again, and a new version does', async () => {
    fetchMock.mockImplementation(() => reply({ bar: null, popup: POPUP }));
    const first = render(<Announcements />);
    await waitFor(() => expect(showModal).toHaveBeenCalledTimes(1));
    close(screen.getByRole('dialog'));
    expect(window.localStorage.getItem(KEY)).toBe('1');
    first.unmount();

    render(<Announcements />);
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(2));
    await settle();
    expect(showModal).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole('dialog', { hidden: true })).toBeNull();
    cleanup();

    fetchMock.mockImplementation(() => reply({ bar: null, popup: { ...POPUP, version: 3000 } }));
    render(<Announcements />);
    await waitFor(() => expect(showModal).toHaveBeenCalledTimes(2));
  });

  it('not show once: always opens, and closing stores nothing', async () => {
    window.localStorage.setItem(KEY, '1');
    fetchMock.mockReturnValue(reply({ bar: null, popup: { ...POPUP, showOnce: false } }));
    render(<Announcements />);
    await waitFor(() => expect(showModal).toHaveBeenCalledTimes(1));
    window.localStorage.clear();
    close(screen.getByRole('dialog'));
    expect(window.localStorage.length).toBe(0);
  });

  it('blocked storage is harmless: the popup still opens and closes', async () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('SecurityError');
    });
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('SecurityError');
    });
    fetchMock.mockReturnValue(reply({ bar: null, popup: POPUP }));
    render(<Announcements />);
    await waitFor(() => expect(showModal).toHaveBeenCalledTimes(1));
    expect(() => close(screen.getByRole('dialog'))).not.toThrow();
  });

  it.each([
    ['a failed fetch', () => Promise.reject(new TypeError('Failed to fetch'))],
    ['bad JSON', () => reply('{not json')],
    ['an error status', () => reply({ error: 'x' }, 500)],
    ['an odd shape', () => reply({ bar: { ...BAR, tone: 'loud' }, popup: { ...POPUP, kind: 'bar' } })],
    ['no answer yet', () => new Promise<Response>(() => {})],
  ])('%s shows nothing and throws nothing', async (_name, impl) => {
    fetchMock.mockImplementation(impl);
    const errors = vi.spyOn(console, 'error');
    const { container } = render(<Announcements />);
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));
    await settle();
    expect(container).toBeEmptyDOMElement();
    expect(showModal).not.toHaveBeenCalled();
    expect(errors).not.toHaveBeenCalled();
  });
});

