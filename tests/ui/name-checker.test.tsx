import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { NameChecker } from '@/app/_home/name-checker';

/** A paragraph whose whole text is `text` (its last words sit in a keep-together span). */
const para = (text: string) => (_: string, el: Element | null) => el?.tagName === 'P' && el.textContent === text;


const API = 'https://dash.podu.dev/api/check';
/** The call for one name: POST JSON with the name and a Turnstile token ('' here: no site key in tests), no cookies. */
const asked = (name: string, more: Record<string, unknown> = {}) =>
  [API, expect.objectContaining({ method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name, token: '' }), credentials: 'omit', ...more })] as const;
const UNREACHABLE = "The name check didn’t answer.";

const reply = (body: unknown, status = 200) =>
  Promise.resolve(new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } }));

let fetchMock: ReturnType<typeof vi.fn>;

beforeEach(() => {
  fetchMock = vi.fn();
  vi.stubGlobal('fetch', fetchMock);
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

const input = () => screen.getByLabelText('Check if a name is free') as HTMLInputElement;
const liveRegion = (container: HTMLElement) => container.querySelector('[aria-live="polite"]') as HTMLElement;
const slot = (container: HTMLElement) => liveRegion(container).parentElement as HTMLElement;
/** What a screen reader gets: the text without aria-hidden parts, whitespace collapsed. */
const said = (el: Element) => {
  const copy = el.cloneNode(true) as Element;
  copy.querySelectorAll('[aria-hidden="true"]').forEach((n) => n.remove());
  return (copy.textContent ?? '').replace(/\s+/g, ' ').trim();
};

function checkNow(name: string) {
  fireEvent.change(input(), { target: { value: name } });
  fireEvent.click(screen.getByRole('button', { name: 'Check' }));
}

describe('NameChecker', () => {
  it('shows the idle hint outside the live region, linked to the input', () => {
    const { container } = render(<NameChecker />);
    const hint = screen.getByText('Lowercase letters, numbers and hyphens. Up to 15 pods per person (2 during early access).');
    expect(hint).toBeVisible();
    expect(input().getAttribute('aria-describedby')?.split(' ')).toEqual([hint.id, liveRegion(container).id]);
    const region = liveRegion(container);
    expect(region).not.toContainElement(hint);
    expect(region).toBeEmptyDOMElement();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('reserves the result height from the first keystroke and releases it when the field is cleared', () => {
    vi.useFakeTimers();
    const { container } = render(<NameChecker />);
    expect(slot(container)).not.toHaveAttribute('data-active');
    fireEvent.change(input(), { target: { value: 'a' } });
    expect(slot(container)).toHaveAttribute('data-active');
    fireEvent.change(input(), { target: { value: '' } });
    expect(slot(container)).not.toHaveAttribute('data-active');
  });

  it('a click anywhere on the address field focuses the input', () => {
    render(<NameChecker />);
    const suffix = screen.getByText('.podu.dev');
    fireEvent.click(suffix);
    expect(document.activeElement).toBe(input());
  });

  it('checking: says which address it is checking while the answer is on its way', async () => {
    fetchMock.mockReturnValue(new Promise(() => {}));
    const { container } = render(<NameChecker />);
    checkNow('alice');
    await act(async () => {});
    expect(said(liveRegion(container))).toContain('Checking alice.podu.dev…');
  });

  it('hides the hint while a result shows and brings it back when the name changes', async () => {
    fetchMock.mockReturnValue(reply({ status: 'free' }));
    render(<NameChecker />);
    const hint = screen.getByText(/Up to 15 pods per person/);
    checkNow('alice');
    await screen.findByRole('link', { name: 'Claim alice.podu.dev' });
    expect(hint).not.toBeVisible();
    fireEvent.change(input(), { target: { value: 'alic' } });
    expect(hint).toBeVisible();
  });

  it('free: the address, the sub-line, the record preview and a claim button for that name', async () => {
    fetchMock.mockReturnValue(reply({ status: 'free' }));
    const { container } = render(<NameChecker />);
    checkNow('alice-dev');
    const link = await screen.findByRole('link', { name: 'Claim alice-dev.podu.dev' });
    expect(link).toHaveAttribute('href', 'https://dash.podu.dev/claim?name=alice-dev');
    const region = liveRegion(container);
    expect(said(region)).toContain('alice-dev.podu.dev is free.');
    expect(said(region)).toContain('Sign in with GitHub or GitLab and it’s yours at once. Point it within 14 days or it’s released.');
    const preview = within(region).getByRole('group', { name: "The record we’ll create" });
    expect(said(preview)).toBe('alice-devCNAMEthe address your host gives you');
    expect(fetchMock).toHaveBeenCalledWith(...asked('alice-dev', { signal: expect.any(AbortSignal) }));
  });

  it('free with a 63-character name: the full address stays in the text and a title; "Claim" is its own unbroken word', async () => {
    const long = 'a'.repeat(63);
    fetchMock.mockReturnValue(reply({ status: 'free' }));
    const { container } = render(<NameChecker />);
    checkNow(long);
    const link = await screen.findByRole('link', { name: `Claim ${long}.podu.dev` });
    // The address may be cut short on screen (one line, ellipsis); the whole of it stays in the DOM and in a tooltip.
    const addresses = liveRegion(container).querySelectorAll(`[title="${long}.podu.dev"]`);
    expect(addresses.length).toBe(3); // title line, record preview, claim button
    expect(link.querySelector('[data-part="lead"]')).toHaveTextContent(/^Claim$/);
    expect(link).toHaveAttribute('title', `Claim ${long}.podu.dev`);
  });

  it('free: the title is one spoken sentence; the one-line visual copy (with a cut address) is hidden from screen readers', async () => {
    fetchMock.mockReturnValue(reply({ status: 'free' }));
    const { container } = render(<NameChecker />);
    checkNow('alice-dev');
    await screen.findByRole('link', { name: 'Claim alice-dev.podu.dev' });
    const region = liveRegion(container);
    const sentences = [...region.querySelectorAll('.sr-only')].map((n) => n.textContent);
    expect(sentences).toContain('alice-dev.podu.dev is free.');
    // Every visual (possibly truncated) address sits inside aria-hidden.
    for (const el of region.querySelectorAll('[title="alice-dev.podu.dev"]')) expect(el.closest('[aria-hidden="true"]')).not.toBeNull();
    // The record preview still reads the full name.
    expect(said(within(region).getByRole('group', { name: "The record we’ll create" }))).toContain('alice-dev');
  });

  it('taken: the address is read as one word, with the visual copy hidden', async () => {
    fetchMock.mockReturnValue(reply({ status: 'taken', message: 'Taken.' }));
    const { container } = render(<NameChecker />);
    checkNow('alice');
    await screen.findByRole('link', { name: 'See who owns it' });
    expect([...liveRegion(container).querySelectorAll('.sr-only')].map((n) => n.textContent)).toContain('alice.podu.dev');
  });

  it('checking: the line may wrap, so the address is never cut (no second ellipsis)', async () => {
    fetchMock.mockReturnValue(new Promise(() => {}));
    const { container } = render(<NameChecker />);
    checkNow('slowpoke');
    await act(async () => {});
    const region = liveRegion(container);
    expect(said(region)).toBe('Checking slowpoke.podu.dev…');
    expect(region.querySelector('[title]')).toBeNull();
    expect(region.querySelector('[aria-hidden="true"]:not([class*="spinner"])')).toBeNull();
  });

  it('taken: says so, suggests variations and links to who owns it', async () => {
    fetchMock.mockReturnValue(reply({ status: 'taken', message: 'Taken.' }));
    const { container } = render(<NameChecker />);
    checkNow('alice');
    const link = await screen.findByRole('link', { name: 'See who owns it' });
    expect(link).toHaveAttribute('href', '/lookup?name=alice');
    expect(said(liveRegion(container))).toContain('Taken. alice.podu.dev already belongs to someone.');
    expect(said(liveRegion(container))).toContain('Try a variation, like alice-dev or aliceapp.');
  });

  it('taken: each suggested name is one token that never breaks at a hyphen, and the hint is never cut', async () => {
    fetchMock.mockReturnValue(reply({ status: 'taken', message: 'Taken.' }));
    const { container } = render(<NameChecker />);
    checkNow('taken-my-portfolio');
    await screen.findByRole('link', { name: 'See who owns it' });
    const region = liveRegion(container);
    expect(said(region)).toContain('Try a variation, like taken-my-portfolio-dev or taken-my-portfolioapp.');
    const hint = [...region.querySelectorAll('p')].find((p) => p.textContent?.startsWith('Try a variation'))!;
    // Not clamped (the whole hint shows) and not balanced (the clamp class carried both).
    expect(hint.className).not.toMatch(/clamp/);
    const tokens = [...hint.querySelectorAll('[data-token]')];
    expect(tokens.map((t) => t.textContent)).toEqual(['taken-my-portfolio-dev', 'taken-my-portfolioapp.']);
    for (const t of tokens) {
      // One unbreakable token (nowrap) while it fits the line; a break point after each hyphen of the name, used only
      // once the token is marked wider than the line (no layout here, so never marked).
      expect(t.className).toMatch(/token/);
      expect(t.hasAttribute('data-long')).toBe(false);
      expect(t.querySelectorAll('wbr')).toHaveLength(2);
      for (const w of t.querySelectorAll('wbr')) expect(w.previousSibling?.textContent).toMatch(/-$/);
    }
    // The name's last segment with what follows it (and the full stop) stays whole: never "e-dev" or a lone "p.".
    expect(tokens.map((t) => t.querySelector(':scope > .keep')?.textContent)).toEqual(['portfolio-dev', 'portfolioapp.']);
    expect(hint.textContent).toBe('Try a variation, like taken-my-portfolio-dev or taken-my-portfolioapp.');
  });

  it('taken: the title keeps its last three words together, so "to someone." never sits alone on a line', async () => {
    fetchMock.mockReturnValue(reply({ status: 'taken', message: 'Taken.' }));
    const { container } = render(<NameChecker />);
    checkNow('taken-my-portfolio1');
    await screen.findByRole('link', { name: 'See who owns it' });
    const region = liveRegion(container);
    expect(said(region)).toContain('Taken. taken-my-portfolio1.podu.dev already belongs to someone.');
    const kept = [...region.querySelectorAll('.keep')].map((k) => k.textContent);
    expect(kept).toContain('belongs to someone.');
  });

  it('taken: a name longer than 59 characters gets no variation hint', async () => {
    fetchMock.mockReturnValue(reply({ status: 'taken', message: 'Taken.' }));
    const { container } = render(<NameChecker />);
    checkNow('x'.repeat(60));
    await screen.findByRole('link', { name: 'See who owns it' });
    expect(said(liveRegion(container))).not.toContain('Try a variation');
  });

  it('request: the site title and text, and a link to ask for that name', async () => {
    fetchMock.mockReturnValue(reply({ status: 'request', message: 'Two-letter names are available on request.' }));
    const { container } = render(<NameChecker />);
    checkNow('ab');
    const link = await screen.findByRole('link', { name: 'Ask for it' });
    expect(link).toHaveAttribute('href', 'https://dash.podu.dev/claim?name=ab');
    expect(said(liveRegion(container))).toContain('This name is available on request.');
    expect(said(liveRegion(container))).toContain('A person reads every request');
  });

  it('reserved: the title, the API message and the link to why names are refused', async () => {
    const message = 'Names like admin and api are kept for the platform.';
    fetchMock.mockReturnValue(reply({ status: 'reserved', message }));
    const { container } = render(<NameChecker />);
    checkNow('admin');
    expect(await screen.findByText(message)).toBeInTheDocument();
    expect(said(liveRegion(container))).toContain("This name can’t be claimed.");
    expect(screen.getByRole('link', { name: 'Why names are refused' })).toHaveAttribute('href', '/faq#refused');
  });

  it('invalid: one character gets the short text, an edge hyphen the hyphen text, anything else the API message', async () => {
    const message = 'Use 2–63 lowercase letters, numbers or hyphens.';
    fetchMock.mockImplementation(() => reply({ status: 'invalid', message }));
    const { container } = render(<NameChecker />);
    checkNow('a');
    expect(await screen.findByText('One character is too short.')).toBeInTheDocument();
    expect(said(liveRegion(container))).toContain('Pod names need at least two characters.');
    expect(said(liveRegion(container))).not.toContain(message);

    checkNow('-ab');
    expect(await screen.findByText("Names can’t start or end with a hyphen.")).toBeInTheDocument();
    expect(said(liveRegion(container))).toContain('Move the hyphen inside the name, like my-app.');
    // The line under the title keeps its last two words together: never "my-app." alone on a line.
    const sub = [...container.querySelectorAll('p')].find((p) => p.textContent === 'Move the hyphen inside the name, like my-app.')!;
    expect(sub.querySelector('.keep')).toHaveTextContent(/^like my-app\.$/);

    checkNow('a--b');
    expect(await screen.findByText(message)).toBeInTheDocument();
  });

  it('unreachable on a network error, and Try again runs the check again', async () => {
    fetchMock.mockRejectedValueOnce(new TypeError('Failed to fetch')).mockReturnValueOnce(reply({ status: 'free' }));
    const { container } = render(<NameChecker />);
    checkNow('alice');
    expect(await screen.findByText(UNREACHABLE)).toBeInTheDocument();
    expect(said(liveRegion(container))).toContain('Nothing is wrong with the name. Try again in a moment.');
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(await screen.findByRole('link', { name: 'Claim alice.podu.dev' })).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(fetchMock).toHaveBeenLastCalledWith(...asked('alice'));
  });

  it('unreachable on a 500 and on a body that is not JSON', async () => {
    fetchMock.mockReturnValueOnce(reply({ error: 'Something went wrong. Please try again.' }, 500));
    render(<NameChecker />);
    checkNow('alice');
    expect(await screen.findByText(UNREACHABLE)).toBeInTheDocument();
    fetchMock.mockReturnValueOnce(Promise.resolve(new Response('<html>Bad Gateway</html>', { status: 502 })));
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
    await act(async () => {});
    expect(await screen.findByText(UNREACHABLE)).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it('429 from the throttle: shows the API message as a bold line and a line under it, with no retry button', async () => {
    fetchMock.mockReturnValue(reply({ error: 'Too many checks. Wait a minute and try again.' }, 429));
    const { container } = render(<NameChecker />);
    checkNow('alice');
    const title = await screen.findByText('Too many checks.');
    expect(title.tagName).toBe('STRONG');
    expect(screen.getByText(para('Wait a minute and try again.')).tagName).toBe('P');
    expect(said(liveRegion(container))).toContain('Too many checks. Wait a minute and try again.');
    expect(screen.queryByText(UNREACHABLE)).toBeNull();
    expect(screen.queryByRole('button', { name: 'Try again' })).toBeNull();
  });

  it('Enter submits at once, without waiting for the debounce', async () => {
    vi.useFakeTimers();
    fetchMock.mockReturnValue(reply({ status: 'free' }));
    const { container } = render(<NameChecker />);
    fireEvent.change(input(), { target: { value: 'alice' } });
    fireEvent.submit(screen.getByRole('search', { name: 'Check a name' }));
    await act(() => vi.advanceTimersByTimeAsync(0));
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock).toHaveBeenLastCalledWith(...asked('alice'));
    expect(said(liveRegion(container))).toContain('alice.podu.dev is free.');
    // The pending debounce was cancelled, so no second request follows.
    await act(() => vi.advanceTimersByTimeAsync(400));
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('empty name: submitting stays idle and sends nothing', async () => {
    const { container } = render(<NameChecker />);
    fireEvent.click(screen.getByRole('button', { name: 'Check' }));
    fireEvent.submit(screen.getByRole('search', { name: 'Check a name' }));
    await act(async () => {});
    expect(fetchMock).not.toHaveBeenCalled();
    expect(liveRegion(container)).toBeEmptyDOMElement();
    expect(screen.getByText(/Up to 15 pods per person/)).toBeVisible();
  });

  it('debounces typing by 400ms and aborts the stale request', async () => {
    vi.useFakeTimers();
    let firstSignal: AbortSignal | undefined;
    let releaseFirst: (r: Response) => void = () => {};
    fetchMock
      .mockImplementationOnce((_url: string, init: RequestInit) => {
        firstSignal = init.signal ?? undefined;
        return new Promise<Response>((resolve) => {
          releaseFirst = resolve;
        });
      })
      .mockImplementationOnce(() => reply({ status: 'free' }));
    const { container } = render(<NameChecker />);

    fireEvent.change(input(), { target: { value: 'alic' } });
    await act(() => vi.advanceTimersByTimeAsync(399));
    expect(fetchMock).not.toHaveBeenCalled();
    await act(() => vi.advanceTimersByTimeAsync(1));
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock).toHaveBeenLastCalledWith(...asked('alic'));

    fireEvent.change(input(), { target: { value: 'alice' } });
    expect(firstSignal?.aborted).toBe(true);
    await act(() => vi.advanceTimersByTimeAsync(400));
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(fetchMock).toHaveBeenLastCalledWith(...asked('alice'));
    expect(said(liveRegion(container))).toContain('alice.podu.dev is free.');

    // The stale answer arriving late never replaces the fresh one.
    await act(async () => {
      releaseFirst(new Response(JSON.stringify({ status: 'taken', message: 'Taken.' }), { status: 200 }));
      await vi.advanceTimersByTimeAsync(0);
    });
    expect(said(liveRegion(container))).toContain('alice.podu.dev is free.');
    expect(said(liveRegion(container))).not.toContain('Taken.');
  });

  it('normalises the input to lower-case letters, digits and hyphens, within the max length', () => {
    render(<NameChecker />);
    fireEvent.change(input(), { target: { value: 'Alice_Dev 2!' } });
    expect(input().value).toBe('alicedev2');
    expect(input()).toHaveAttribute('maxLength', '63');
  });
});
