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
});
