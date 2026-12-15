import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import type { TurnstileRenderOptions } from '@/lib/turnstile';

/*
 * The checker and Look up with a site key set at build time (Cloudflare's always-pass test key; never the real one)
 * and a fake window.turnstile: every request carries a fresh token from a widget rendered with the call's action.
 */
const TEST_KEY = '1x00000000000000000000AA';

vi.mock('next/navigation', () => ({ useRouter: () => ({ push: vi.fn() }), useSearchParams: () => new URLSearchParams() }));

const reply = (body: unknown, status = 200) =>
  Promise.resolve(new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } }));

let fetchMock: ReturnType<typeof vi.fn>;
let rendered: TurnstileRenderOptions[];
let runs: number;
let turnstile: { render: ReturnType<typeof vi.fn>; execute: ReturnType<typeof vi.fn>; reset: ReturnType<typeof vi.fn>; remove: ReturnType<typeof vi.fn> };

beforeEach(() => {
  vi.resetModules();
  vi.stubEnv('NEXT_PUBLIC_TURNSTILE_SITE_KEY', TEST_KEY);
  fetchMock = vi.fn();
  vi.stubGlobal('fetch', fetchMock);
  rendered = [];
  runs = 0;
  turnstile = {
    render: vi.fn((_el: HTMLElement, o: TurnstileRenderOptions) => {
      rendered.push(o);
      return `w${rendered.length}`;
    }),
    execute: vi.fn((id: string) => {
      runs += 1;
      const n = runs;
      const o = rendered[Number(id.slice(1)) - 1];
      queueMicrotask(() => o.callback(`${o.action}-token-${n}`));
    }),
    reset: vi.fn(),
    remove: vi.fn(),
  };
  (window as { turnstile?: unknown }).turnstile = turnstile;
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  delete (window as { turnstile?: unknown }).turnstile;
});

const bodyOf = (call: unknown[]) => JSON.parse((call[1] as RequestInit).body as string);

describe('with a Turnstile site key', () => {
  it('the name check sends a fresh token from a "check" widget with every request', async () => {
    const { NameChecker } = await import('@/app/_home/name-checker');
    fetchMock.mockImplementation(() => reply({ status: 'free' }));
    render(<NameChecker />);
    const field = screen.getByLabelText('Check if a name is free');
    fireEvent.change(field, { target: { value: 'alice' } });
    fireEvent.click(screen.getByRole('button', { name: 'Check' }));
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));
    expect(fetchMock.mock.calls[0][0]).toBe('https://dash.podu.dev/api/check');
    expect(bodyOf(fetchMock.mock.calls[0])).toEqual({ name: 'alice', token: 'check-token-1' });
    expect(rendered).toHaveLength(1);
    expect(rendered[0]).toMatchObject({ sitekey: TEST_KEY, action: 'check', execution: 'execute' });

    await screen.findByRole('link', { name: 'Claim alice.podu.dev' });
    fireEvent.change(field, { target: { value: 'bob' } });
    fireEvent.click(screen.getByRole('button', { name: 'Check' }));
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(2));
    expect(bodyOf(fetchMock.mock.calls[1])).toEqual({ name: 'bob', token: 'check-token-2' });
    expect(turnstile.reset).toHaveBeenCalledWith('w1');
    expect(rendered).toHaveLength(1);
  });

  it('a refused token shows the dashboard’s words, not a broken page', async () => {
    const { NameChecker } = await import('@/app/_home/name-checker');
    fetchMock.mockImplementation(() => reply({ error: "We couldn't confirm this request came from www.podu.dev. Reload the page and try again." }, 403));
    render(<NameChecker />);
    fireEvent.change(screen.getByLabelText('Check if a name is free'), { target: { value: 'alice' } });
    fireEvent.click(screen.getByRole('button', { name: 'Check' }));
    expect(await screen.findByText("We couldn't confirm this request came from www.podu.dev.")).toBeInTheDocument();
    expect(screen.getByText((_, el) => el?.tagName === 'P' && el.textContent === 'Reload the page and try again.')).toBeInTheDocument();
  });

  it('Look up sends a token from a "lookup" widget', async () => {
    const { LookupClient } = await import('@/app/lookup/lookup-client');
    fetchMock.mockImplementation(() => reply({ name: 'alice', check: { status: 'free' } }));
    render(<LookupClient raw="alice" />);
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));
    expect(fetchMock.mock.calls[0][0]).toBe('https://dash.podu.dev/api/lookup');
    expect(bodyOf(fetchMock.mock.calls[0])).toEqual({ name: 'alice', token: 'lookup-token-1' });
    expect(rendered[0]).toMatchObject({ sitekey: TEST_KEY, action: 'lookup' });
  });
});
