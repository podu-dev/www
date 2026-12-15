import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { LookupClient } from '@/app/lookup/lookup-client';
import { LookupFromUrl } from '@/app/lookup/lookup-from-url';
import LookupPage from '@/app/lookup/page';
import { LOOKUP } from '@/content';

/** A paragraph whose whole text is `text` (its last words sit in a keep-together span). */
const para = (text: string) => (_: string, el: Element | null) => el?.tagName === 'P' && el.textContent === text;


const nav = vi.hoisted(() => ({ push: vi.fn(), name: null as string | null }));
vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: nav.push }),
  useSearchParams: () => new URLSearchParams(nav.name === null ? '' : `name=${encodeURIComponent(nav.name)}`),
}));

const API = 'https://dash.podu.dev/api/lookup';
/** The call for one name: POST JSON with the name and a Turnstile token ('' here: no site key in tests), no cookies. */
const asked = (name: string, more: Record<string, unknown> = {}) =>
  [API, expect.objectContaining({ method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name, token: '' }), credentials: 'omit', ...more })] as const;
const NET = "We couldn’t check that right now. Try again.";

const reply = (body: unknown, status = 200) =>
  Promise.resolve(new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } }));

const pod = {
  name: 'alice',
  owner: 'al****h',
  status: 'live',
  records: { '@': { CNAME: 'alice.github.io', TXT: ['hello'] }, _atproto: { TXT: ['did=did:plc:abc'] } },
  claimedAt: '2026-11-15T10:00:00.000Z',
  lastScan: { at: '2026-11-16T10:00:00.000Z', clean: true },
  history: [
    { action: 'claimed', at: '2026-11-15T10:00:00.000Z', by: '@al****h' },
    { action: 'changed', at: '2026-11-17T10:00:00.000Z', by: '@al****h' },
    { action: 'changed', at: '2026-11-16T10:00:00.000Z', by: '@al****h' },
  ],
  verification: [{ name: '_vercel.podu.dev', value: 'vc-domain-verify=alice.podu.dev,abc' }],
};

let fetchMock: ReturnType<typeof vi.fn>;

beforeEach(() => {
  fetchMock = vi.fn();
  vi.stubGlobal('fetch', fetchMock);
  nav.push.mockReset();
  nav.name = null;
});

afterEach(() => {
  vi.unstubAllGlobals();
  document.head.querySelectorAll('meta[name="robots"]').forEach((m) => m.remove());
});

const region = () => screen.getByRole('region', { name: 'Pod record' });
/** What a screen reader gets: the text without aria-hidden parts (addresses have an sr-only copy and a coloured one). */
const spoken = (el: Element) => {
  const copy = el.cloneNode(true) as Element;
  copy.querySelectorAll('[aria-hidden="true"]').forEach((n) => n.remove());
  return copy.textContent;
};

describe('the /lookup page', () => {
  it('has one h1 and the lede, and no eyebrow above it', () => {
    const { container } = render(<LookupPage />);
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(LOOKUP.heading);
    expect(container).toHaveTextContent(LOOKUP.lede);
    expect(container.textContent).not.toContain(LOOKUP.eyebrow);
    expect(container.textContent).not.toContain('→');
  });

  it('before a search: a help line with an example name and no links; gone once a name is shown', () => {
    const { unmount } = render(<LookupClient raw={null} />);
    const help = screen.getByText(para('Type a name like alice to see who owns it and where it points.'));
    expect(within(help).queryByRole('link')).toBeNull();
    expect(within(help).getByText('alice').tagName).toBe('SPAN');
    expect(fetchMock).not.toHaveBeenCalled();
    unmount();
    fetchMock.mockReturnValue(new Promise(() => {}));
    render(<LookupClient raw="alice" />);
    expect(screen.queryByText(/Type a name like/)).toBeNull();
  });

  it('a ?name= deep link fills the field and looks the name up', async () => {
    nav.name = 'alice';
    fetchMock.mockReturnValue(reply({ name: 'alice', pod }));
    render(<LookupFromUrl />);
    expect(screen.getByLabelText('Pod name')).toHaveValue('alice');
    await waitFor(() => expect(fetchMock).toHaveBeenCalledWith(...asked('alice', { signal: expect.any(AbortSignal) })));
    expect(await screen.findByRole('heading', { level: 2, name: 'alice.podu.dev' })).toBeInTheDocument();
  });
});

describe('LookupClient', () => {
  it('without a name: shows the form only (a plain GET form to /lookup), sends nothing and stays indexable', () => {
    render(<LookupClient raw={null} />);
    const form = screen.getByRole('search');
    expect(form).toHaveAttribute('action', '/lookup');
    expect(form).toHaveAttribute('method', 'get');
    expect(screen.getByLabelText('Pod name')).toHaveValue('');
    expect(screen.getByRole('button', { name: 'Look up' })).toHaveAttribute('type', 'submit');
    expect(fetchMock).not.toHaveBeenCalled();
    expect(screen.queryByRole('region', { name: 'Pod record' })).toBeNull();
    expect(document.head.querySelector('meta[name="robots"]')).toBeNull();
  });

  it('a blank name counts as none', () => {
    render(<LookupClient raw="   " />);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('submitting navigates to ?name= with the normalised, encoded name (so back and forward work)', () => {
    render(<LookupClient raw={null} />);
    fireEvent.change(screen.getByLabelText('Pod name'), { target: { value: ' https://Bob.podu.dev/x ' } });
    fireEvent.submit(screen.getByRole('search'));
    expect(nav.push).toHaveBeenCalledWith('/lookup?name=bob', { scroll: false });
    fireEvent.change(screen.getByLabelText('Pod name'), { target: { value: 'a b&c' } });
    fireEvent.submit(screen.getByRole('search'));
    expect(nav.push).toHaveBeenLastCalledWith('/lookup?name=a%20b%26c', { scroll: false });
    fireEvent.change(screen.getByLabelText('Pod name'), { target: { value: '  ' } });
    fireEvent.submit(screen.getByRole('search'));
    expect(nav.push).toHaveBeenLastCalledWith('/lookup', { scroll: false });
  });

  it('submitting the name already shown looks it up again (a retry)', async () => {
    fetchMock.mockReturnValueOnce(Promise.reject(new TypeError('Failed to fetch')));
    render(<LookupClient raw="alice" />);
    expect(await screen.findByRole('alert')).toHaveTextContent(LOOKUP.result.unreachable.title);
    fetchMock.mockReturnValueOnce(reply({ name: 'alice', pod }));
    fireEvent.submit(screen.getByRole('search'));
    expect(nav.push).not.toHaveBeenCalled();
    expect(await screen.findByRole('heading', { level: 2, name: 'alice.podu.dev' })).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it('shows a calm loading line while it asks, then the pod record', async () => {
    let release: (r: Response) => void = () => {};
    fetchMock.mockReturnValue(new Promise<Response>((r) => (release = r)));
    render(<LookupClient raw="Alice.podu.dev" />);
    expect(screen.getByLabelText('Pod name')).toHaveValue('alice');
    await waitFor(() => expect(fetchMock).toHaveBeenCalledWith(...asked('Alice.podu.dev', { signal: expect.any(AbortSignal) })));
    const live = screen.getByRole('status');
    expect(live).toHaveTextContent('Checking alice.podu.dev…');
    expect(spoken(region())).toContain('Checking alice.podu.dev…');
    expect(region()).toHaveAttribute('aria-busy', 'true');
    expect(document.head.querySelector('meta[name="robots"]')).toHaveAttribute('content', 'noindex');
    expect(document.title).toBe('alice.podu.dev · Podu');

    await act(async () => release(new Response(JSON.stringify({ name: 'alice', pod }), { status: 200 })));
    const card = region();
    expect(card).not.toHaveAttribute('aria-busy');
    expect(within(card).getByRole('heading', { level: 2, name: 'alice.podu.dev' })).toBeInTheDocument();
    expect(within(card).getByText('Live')).toBeInTheDocument();
    // The same polite status node (it stays in the page) now says what was found, in a few words.
    expect(live).toBeInTheDocument();
    expect(live).toHaveTextContent('alice.podu.dev: Live');
    expect(card.contains(live)).toBe(false);
  });

  it('a live pod: header actions, facts, one copyable row per record, no verification, history newest first', async () => {
    const writeText = vi.fn(() => Promise.resolve());
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
    fetchMock.mockReturnValue(reply({ name: 'alice', pod }));
    render(<LookupClient raw="alice" />);
    await screen.findByRole('heading', { level: 2, name: 'alice.podu.dev' });
    const card = region();

    expect(within(card).queryByRole('link', { name: /public record|github/i })).toBeNull();
    expect(within(card).getByRole('link', { name: 'Report this pod' })).toHaveAttribute('href', 'https://dash.podu.dev/report?pod=alice');

    const facts = within(card).getByText('Owner').closest('dl') as HTMLElement;
    expect(facts).toHaveTextContent('@al****h');
    expect(within(facts).queryAllByRole('link')).toEqual([]);
    expect(facts).toHaveTextContent('Points at');
    expect(facts).toHaveTextContent('CNAME alice.github.io');
    expect(facts).toHaveTextContent('Clean · 16 Nov 2026');

    const records = within(card).getByRole('heading', { level: 2, name: 'Records' }).closest('section') as HTMLElement;
    const rows = within(records).getAllByRole('listitem');
    expect(rows.map((r) => r.textContent)).toEqual([
      expect.stringMatching(/^aliceCNAMEalice\.github\.io/),
      expect.stringMatching(/^aliceTXThello/),
      expect.stringMatching(/^_atproto\.aliceTXTdid=did:plc:abc/),
    ]);
    // Host verification values (shared sets such as _vercel.podu.dev) are not shown on the public page.
    expect(card).not.toHaveTextContent('Host verification for this pod');
    expect(card).not.toHaveTextContent('vc-domain-verify');
    const copies = within(records).getAllByRole('button', { name: 'Copy' });
    expect(copies).toHaveLength(3);
    await act(async () => fireEvent.click(copies[2]));
    expect(writeText).toHaveBeenCalledWith('did=did:plc:abc');
    expect(within(records).getByRole('button', { name: 'Copied' })).toHaveAccessibleDescription('did=did:plc:abc');
    // "Points at" keeps the full value as a tooltip; the CSS cuts it to one line with "…".
    expect(within(facts).getByText('alice.github.io')).toHaveAttribute('title', 'alice.github.io');

    const table = within(card).getByRole('table', { name: 'History' });
    const body = within(table).getAllByRole('row').slice(1);
    expect(body.map((r) => r.textContent)).toEqual([
      '17 Nov 2026Target changed@al****h',
      '16 Nov 2026Target changed@al****h',
      '15 Nov 2026Pod claimed@al****h',
    ]);
    expect(within(table).getAllByRole('columnheader').map((h) => h.textContent)).toEqual(['When', 'Change', 'By']);
    Object.defineProperty(navigator, 'clipboard', { value: undefined, configurable: true });
  });

  it('a pod not scanned yet, or flagged, says so in words', async () => {
    fetchMock.mockReturnValueOnce(reply({ name: 'alice', pod: { ...pod, lastScan: null } }));
    const first = render(<LookupClient raw="alice" />);
    expect(await screen.findByText('Not scanned yet')).toBeInTheDocument();
    first.unmount();
    fetchMock.mockReturnValueOnce(reply({ name: 'alice', pod: { ...pod, lastScan: { at: '2026-11-18T03:00:00Z', clean: false } } }));
    render(<LookupClient raw="alice" />);
    const flagged = await screen.findByText('Flagged');
    expect(flagged.closest('dd')).toHaveTextContent('Flagged · 18 Nov 2026');
    // One even, non-breaking space on each side of the dot: the dot never starts or ends a line.
    expect(flagged.closest('dd')?.textContent).toBe('Flagged\u00A0·\u00A018 Nov 2026');
  });

  it('a pod being set up shows the Setting up chip, the notice, its records and the report link', async () => {
    fetchMock.mockReturnValue(reply({ name: 'new', pod: { ...pod, name: 'new', status: 'setting-up' } }));
    render(<LookupClient raw="new" />);
    await screen.findByText(/being set up/);
    expect(region()).toHaveTextContent('Setting up');
    expect(within(region()).getAllByRole('button', { name: 'Copy' }).length).toBeGreaterThan(0);
    expect(within(region()).getByRole('link', { name: 'Report this pod' })).toHaveAttribute('href', 'https://dash.podu.dev/report?pod=new');
  });

  it('a claimed pod not pointed yet shows the Reserved chip and the pointing rule, with no records', async () => {
    fetchMock.mockReturnValue(reply({ name: 'new', pod: { ...pod, name: 'new', status: 'reserved', records: {}, lastScan: null, verification: [] } }));
    render(<LookupClient raw="new" />);
    await screen.findByText(/hasn.t pointed it anywhere yet/);
    expect(region()).toHaveTextContent('Reserved');
    expect(within(region()).getByRole('link', { name: 'Report this pod' })).toHaveAttribute('href', 'https://dash.podu.dev/report?pod=new');
  });

  it('a pod that is not reaching its site shows the broken chip', async () => {
    fetchMock.mockReturnValue(reply({ name: 'alice', pod: { ...pod, status: 'not-reaching' } }));
    render(<LookupClient raw="alice" />);
    expect(await screen.findByText('Not reaching site')).toBeInTheDocument();
  });

  it('a taken-down pod: the chip, the notice and the policy link; no records and no report link', async () => {
    fetchMock.mockReturnValue(reply({ name: 'bad', pod: { ...pod, name: 'bad', status: 'taken-down', records: {}, verification: [] } }));
    render(<LookupClient raw="bad" />);
    await screen.findByText('This pod was taken down for breaking the rules.');
    const card = region();
    expect(card).toHaveTextContent('Taken down');
    expect(within(card).getAllByRole('link').map((a) => [a.textContent, a.getAttribute('href')])).toEqual([
      ['Read the Acceptable Use Policy', '/acceptable-use'],
    ]);
    expect(within(card).queryByRole('button')).toBeNull();
  });

  it('a free name: says there is nothing to show and offers to claim it on the dashboard', async () => {
    fetchMock.mockReturnValue(reply({ name: 'bob', check: { status: 'free' } }));
    render(<LookupClient raw="bob" />);
    const claim = await screen.findByRole('link', { name: 'Claim bob.podu.dev' });
    expect(claim).toHaveAttribute('href', 'https://dash.podu.dev/claim?name=bob');
    expect(spoken(region())).toContain("bob.podu.dev isn't anyone's pod yet, so there is nothing to show.");
  });

  it('names are URL-encoded in every link', async () => {
    fetchMock.mockReturnValueOnce(reply({ name: 'a&b c', check: { status: 'free' } }));
    const first = render(<LookupClient raw="a&b c" />);
    await waitFor(() => expect(fetchMock).toHaveBeenCalledWith(...asked('a&b c')));
    expect(await screen.findByRole('link', { name: 'Claim a&b c.podu.dev' })).toHaveAttribute('href', 'https://dash.podu.dev/claim?name=a%26b%20c');
    first.unmount();
    fetchMock.mockReturnValueOnce(reply({ name: 'x#y', pod: { ...pod, name: 'x#y', owner: 'o/../w' } }));
    render(<LookupClient raw="x#y" />);
    await screen.findByRole('link', { name: 'Report this pod' });
    expect(screen.getByRole('link', { name: 'Report this pod' })).toHaveAttribute('href', 'https://dash.podu.dev/report?pod=x%23y');
    expect(screen.queryByRole('link', { name: '@o/../w' })).toBeNull();
  });

  it('the owner is plain text whatever the provider (the username comes partly hidden): never a profile link', async () => {
    for (const more of [{ ownerProvider: 'github' }, { ownerProvider: 'gitlab' }, {}, { ownerProvider: 'google' }]) {
      fetchMock.mockReturnValueOnce(reply({ name: 'alice', pod: { ...pod, ...more } }));
      const view = render(<LookupClient raw="alice" />);
      await screen.findByRole('heading', { level: 2, name: 'alice.podu.dev' });
      const facts = within(region()).getByText('Owner').closest('dl') as HTMLElement;
      expect(facts).toHaveTextContent('@al****h');
      expect(within(facts).queryAllByRole('link')).toEqual([]);
      view.unmount();
    }
  });

  it('a reserved name shows the message under the address', async () => {
    fetchMock.mockReturnValue(reply({ name: 'admin', check: { status: 'reserved', message: 'Reserved for the platform.' } }));
    render(<LookupClient raw="admin" />);
    await screen.findByText(para('Reserved for the platform.'));
    expect(region()).toHaveTextContent('admin.podu.dev');
    // The name check's own title for a reserved name, as on the home page, between the address and the message.
    expect(within(region()).getByText("This name can’t be claimed.").tagName).toBe('STRONG');
    expect(spoken(region())).toBe("admin.podu.devThis name can’t be claimed. Reserved for the platform.");
  });

  it('an invalid name shows the message without an address', async () => {
    fetchMock.mockReturnValue(reply({ name: 'a_b!', check: { status: 'invalid', message: 'Use letters.' } }));
    render(<LookupClient raw="a_b!" />);
    await waitFor(() => expect(region()).toHaveTextContent('Use letters.'));
    expect(region()).not.toHaveTextContent('.podu.dev');
    expect(document.title).toBe('Look up a pod · Podu');
  });

  const U = LOOKUP.result.unreachable;

  it('a refusal (4xx) shows the API words as a bold line and the line under it; Try again only for 429', async () => {
    fetchMock.mockReturnValueOnce(reply({ error: 'Type a name to look up.' }, 400));
    const first = render(<LookupClient raw="x" />);
    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent('Type a name to look up.');
    expect(within(alert).getByText('Type a name to look up.').tagName).toBe('STRONG');
    expect(screen.queryByRole('button', { name: U.retry })).toBeNull();
    first.unmount();
    fetchMock.mockReturnValueOnce(reply({ error: 'Too many lookups. Wait a minute.' }, 429));
    render(<LookupClient raw="y" />);
    const limited = await screen.findByRole('alert');
    expect(within(limited).getByText('Too many lookups.').tagName).toBe('STRONG');
    expect(within(limited).getByText(para('Wait a minute.')).tagName).toBe('P');
    expect(screen.getByRole('button', { name: U.retry })).toBeInTheDocument();
  });

  it('a network failure, any 5xx and an unreadable answer show the unreachable answer, once, with Try again', async () => {
    const cases: (() => Promise<Response>)[] = [
      () => Promise.reject(new TypeError('Failed to fetch')),
      () => reply({ error: 'Something went wrong. Please try again.' }, 500),
      () => Promise.resolve(new Response('<html>Bad Gateway</html>', { status: 502 })),
      () => reply({ name: 'z', pod: { nope: true } }),
      () => Promise.resolve(new Response('not json', { status: 200 })),
    ];
    for (const answer of cases) {
      fetchMock.mockImplementationOnce(answer);
      const { unmount } = render(<LookupClient raw="z" />);
      const alert = await screen.findByRole('alert');
      expect(within(alert).getByText(U.title).tagName).toBe('STRONG');
      const sub = [...alert.querySelectorAll('p')].find((p) => p.textContent === U.text)!;
      expect(sub.querySelector('.keep')).toHaveTextContent(/^a moment\.$/);
      expect(alert.textContent).toBe(`${U.title} ${U.text}`);
      expect(screen.getAllByRole('button', { name: U.retry })).toHaveLength(1);
      // Never the old split network line ("We couldn’t check that right now." / "Try again.").
      expect(document.body).not.toHaveTextContent(NET);
      unmount();
    }
  });

  it('Try again looks the name up again with focus on the field', async () => {
    fetchMock.mockReturnValueOnce(reply({ error: 'Something went wrong.' }, 500)).mockReturnValueOnce(reply({ name: 'alice', pod }));
    render(<LookupClient raw="alice" />);
    await screen.findByRole('alert');
    fireEvent.click(screen.getByRole('button', { name: U.retry }));
    expect(document.activeElement).toBe(screen.getByRole('textbox', { name: 'Pod name' }));
    await screen.findByRole('heading', { level: 2, name: 'alice.podu.dev' });
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(fetchMock).toHaveBeenLastCalledWith(...asked('alice'));
    expect(screen.queryByRole('button', { name: U.retry })).toBeNull();
  });
});

describe('the lookup announcement', () => {
  const announced = () => screen.getAllByRole('status').find((n) => n.id === 'lookup-announce');

  it('says the free-name sentence, the check message, and nothing extra for an error (the alert speaks)', async () => {
    fetchMock.mockReturnValueOnce(reply({ name: 'bob', check: { status: 'free' } }));
    const a = render(<LookupClient raw="bob" />);
    await screen.findByRole('link', { name: 'Claim bob.podu.dev' });
    expect(announced()).toHaveTextContent("bob.podu.dev isn't anyone's pod yet, so there is nothing to show.");
    a.unmount();
    fetchMock.mockReturnValueOnce(reply({ name: 'admin', check: { status: 'reserved', message: 'Reserved for the platform.' } }));
    const b = render(<LookupClient raw="admin" />);
    await screen.findByText(para('Reserved for the platform.'));
    expect(announced()).toHaveTextContent('admin.podu.dev: Reserved for the platform.');
    b.unmount();
    fetchMock.mockReturnValueOnce(reply({ error: 'Something went wrong.' }, 500));
    render(<LookupClient raw="down" />);
    await screen.findByRole('alert');
    expect(announced()).toHaveTextContent('');
  });

  it('a taken-down pod is announced with its chip word', async () => {
    fetchMock.mockReturnValue(reply({ name: 'bad', pod: { ...pod, name: 'bad', status: 'taken-down', records: {}, verification: [] } }));
    render(<LookupClient raw="bad" />);
    await screen.findByText('This pod was taken down for breaking the rules.');
    expect(announced()).toHaveTextContent('bad.podu.dev: Taken down');
  });

  it('without a name there is nothing to announce', () => {
    render(<LookupClient raw={null} />);
    expect(announced()).toHaveTextContent('');
  });
});

describe('a long GitHub login in the history', () => {
  it('is shown whole (39 characters), not cut', async () => {
    const login = 'a'.repeat(19) + '-' + 'b'.repeat(19);
    expect(login).toHaveLength(39);
    fetchMock.mockReturnValue(reply({ name: 'alice', pod: { ...pod, history: [{ action: 'changed', at: '2026-11-19T10:00:00Z', by: login }] } }));
    render(<LookupClient raw="alice" />);
    const table = await screen.findByRole('table', { name: 'History' });
    expect(within(table).getByText(login)).toBeInTheDocument();
  });
});

describe('lookup title', () => {
  it('stays on the pod address when something else rewrites the title', async () => {
    fetchMock.mockReturnValue(reply({ name: 'alice', check: { status: 'free' } }));
    const { unmount } = render(<LookupClient raw="alice" />);
    expect(document.title).toBe('alice.podu.dev · Podu');
    document.title = 'Look up a pod · Podu';
    await waitFor(() => expect(document.title).toBe('alice.podu.dev · Podu'));
    unmount();
    expect(document.head.querySelector('meta[name="robots"]')).toBeNull();
  });
});

describe('lookup page without JavaScript', () => {
  it('has a noscript note that says the page needs JavaScript, with no links', async () => {
    const { renderToStaticMarkup } = await import('react-dom/server');
    const { default: LookupPage } = await import('@/app/lookup/page');
    const { LOOKUP } = await import('@/content');
    const html = renderToStaticMarkup(<LookupPage />);
    const noscript = html.match(/<noscript>([\s\S]*?)<\/noscript>/)?.[1] ?? '';
    expect(noscript).toContain('Looking up a pod needs JavaScript. Turn it on and load this page again.');
    expect(noscript).toContain(LOOKUP.noScript);
    expect(noscript).not.toContain('<a ');
  });
});
