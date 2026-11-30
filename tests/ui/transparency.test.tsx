import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import TransparencyPage, { metadata } from '@/app/transparency/page';
import { TransparencyCounts } from '@/app/transparency/transparency-counts';
import { SiteFooter } from '@/components/site-footer';
import { sitePaths } from '@/lib/paths';

const API = 'https://dash.podu.dev/api/transparency';
const reply = (body: unknown, status = 200) =>
  Promise.resolve(new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } }));
const FAIL = 'The counts can’t be loaded right now. Try again later.';

let fetchMock: ReturnType<typeof vi.fn>;
beforeEach(() => {
  fetchMock = vi.fn();
  vi.stubGlobal('fetch', fetchMock);
});
afterEach(() => vi.unstubAllGlobals());

describe('the /transparency page', () => {
  it('has the title, the intro, a link to the Abuse policy and a note for when JavaScript is off', async () => {
    fetchMock.mockReturnValue(new Promise(() => {}));
    const { container } = render(<TransparencyPage />);
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Takedowns and releases');
    expect(container).toHaveTextContent('counts only');
    expect(screen.getByRole('link', { name: 'Abuse policy' })).toHaveAttribute('href', '/abuse');
    const { renderToStaticMarkup } = await import('react-dom/server');
    const html = renderToStaticMarkup(<TransparencyPage />);
    expect(html).toContain('This page needs JavaScript to load the counts.');
    expect(html).not.toMatch(/[–—]/);
  });

  it('has its own metadata, a sitemap entry and a footer link', () => {
    expect(metadata.title).toBe('Takedowns and releases');
    expect(metadata.alternates?.canonical).toBe('/transparency');
    expect(sitePaths()).toContain('/transparency');
    render(<SiteFooter />);
    expect(screen.getByRole('link', { name: 'Transparency' })).toHaveAttribute('href', '/transparency');
  });
});

describe('TransparencyCounts', () => {
  it('says it is loading in a polite status line, and asks the dashboard once with a GET and no credentials', () => {
    fetchMock.mockReturnValue(new Promise(() => {}));
    render(<TransparencyCounts />);
    expect(screen.getByRole('status')).toHaveTextContent('Loading the counts…');
    expect(screen.getByRole('status')).toHaveAttribute('aria-live', 'polite');
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock).toHaveBeenCalledWith(API, expect.objectContaining({ method: 'GET', credentials: 'omit' }));
  });

  it('shows one row per month, newest first, with totals and the reasons as small text', async () => {
    fetchMock.mockReturnValue(
      reply({
        months: {
          '2026-10': { release: { unpointed: 2 } },
          '2026-11': { takedown: { report: 2, admin: 1 }, release: { dangling: 1 } },
        },
        generatedAt: '2026-11-24T10:00:00.000Z',
      }),
    );
    render(<TransparencyCounts />);
    const table = await screen.findByRole('table');
    expect(within(table).getAllByRole('columnheader').map((h) => h.textContent)).toEqual(['Month', 'Taken down', 'Released']);
    const rows = within(table).getAllByRole('row').slice(1);
    expect(rows.map((r) => within(r).getByRole('rowheader').textContent)).toEqual(['November 2026', 'October 2026']);
    const [nov, oct] = rows.map((r) => within(r).getAllByRole('cell'));
    expect(nov[0]).toHaveTextContent(/^3Abuse report: 2Podu decision: 1$/);
    expect(nov[1]).toHaveTextContent(/^1Host no longer answers: 1$/);
    expect(oct[0]).toHaveTextContent(/^0$/);
    expect(oct[1]).toHaveTextContent(/^2Not pointed within 14 days: 2$/);
    expect(screen.getByRole('status')).not.toHaveTextContent('Loading');
  });

  it('labels the month in UTC whatever the time zone', async () => {
    vi.stubEnv('TZ', 'Pacific/Kiritimati');
    try {
      fetchMock.mockReturnValue(reply({ months: { '2027-01': { takedown: { ban: 1 } } }, generatedAt: '2027-01-01T00:00:00.000Z' }));
      render(<TransparencyCounts />);
      expect(await screen.findByRole('rowheader')).toHaveTextContent('January 2027');
    } finally {
      vi.unstubAllEnvs();
    }
  });

  it('reads an unknown reason as Other', async () => {
    fetchMock.mockReturnValue(reply({ months: { '2026-11': { takedown: { phishing_kit: 4 } } }, generatedAt: 'x' }));
    render(<TransparencyCounts />);
    const cell = within(await screen.findByRole('table')).getAllByRole('cell')[0];
    expect(cell).toHaveTextContent(/^4Other: 4$/);
  });

  it('says so when nothing has been taken down or released yet', async () => {
    fetchMock.mockReturnValue(reply({ months: {}, generatedAt: '2026-11-24T10:00:00.000Z' }));
    render(<TransparencyCounts />);
    expect(await screen.findByText('Nothing has been taken down or released yet.')).toBeInTheDocument();
    expect(screen.queryByRole('table')).toBeNull();
  });

  it.each([
    ['a 503', () => reply({ error: 'Try again in a moment.' }, 503)],
    ['a failed fetch', () => Promise.reject(new TypeError('Failed to fetch'))],
    ['bad JSON', () => Promise.resolve(new Response('not json', { status: 200 }))],
  ])('says the counts can’t be loaded after %s', async (_, answer) => {
    fetchMock.mockImplementation(answer);
    render(<TransparencyCounts />);
    expect(await screen.findByText(FAIL)).toBeInTheDocument();
    expect(screen.queryByRole('table')).toBeNull();
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});
