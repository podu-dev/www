import { describe, expect, it } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import ComparePage, { metadata } from '@/app/compare/page';
import GuidesPage from '@/app/guides/page';
import { sitePaths } from '@/lib/paths';

describe('the /compare page', () => {
  it('has a title, a table with Podu and the three services, and no long dashes', async () => {
    render(<ComparePage />);
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Podu compared with is-a.dev, DuckDNS and FreeDNS');
    const table = screen.getByRole('table');
    const heads = within(table).getAllByRole('columnheader').map((h) => h.textContent);
    expect(heads).toEqual(['Feature', 'Podu', 'is-a.dev', 'DuckDNS', 'FreeDNS']);
    expect(within(table).getAllByRole('rowheader').length).toBeGreaterThanOrEqual(6);
    const { renderToStaticMarkup } = await import('react-dom/server');
    expect(renderToStaticMarkup(<ComparePage />)).not.toMatch(/[–—]/);
  });

  it('is canonical at /compare, in the sitemap and linked from the guides index', () => {
    expect(metadata.alternates?.canonical).toBe('/compare');
    expect(sitePaths()).toContain('/compare');
    render(<GuidesPage />);
    expect(screen.getByRole('link', { name: /Podu compared with/ })).toHaveAttribute('href', '/compare');
  });

  it('has the HTTPS certificates row and links to the three in-depth pages', () => {
    render(<ComparePage />);
    const table = screen.getByRole('table');
    const row = within(table).getByRole('rowheader', { name: 'HTTPS certificates' }).closest('tr')!;
    expect(row).toHaveTextContent(/Public Suffix List/);
    expect(screen.getByRole('heading', { level: 2, name: 'Compare in depth' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Podu vs is-a.dev' })).toHaveAttribute('href', '/compare/is-a-dev');
    expect(screen.getByRole('link', { name: 'Podu vs DuckDNS' })).toHaveAttribute('href', '/compare/duckdns');
    expect(screen.getByRole('link', { name: 'Podu vs FreeDNS' })).toHaveAttribute('href', '/compare/freedns');
    expect(screen.getByText(/from the services’ own pages on 15 December 2026/)).toBeInTheDocument();
  });
});
