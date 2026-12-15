import { describe, expect, it } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import IsADevPage, { metadata as isADevMeta } from '@/app/compare/is-a-dev/page';
import DuckDnsPage, { metadata as duckDnsMeta } from '@/app/compare/duckdns/page';
import FreeDnsPage, { metadata as freeDnsMeta } from '@/app/compare/freedns/page';
import { ROW_LABELS } from '@/app/compare/compare-data';

const PAGES = [
  { Page: IsADevPage, meta: isADevMeta, name: 'is-a.dev', path: '/compare/is-a-dev' },
  { Page: DuckDnsPage, meta: duckDnsMeta, name: 'DuckDNS', path: '/compare/duckdns' },
  { Page: FreeDnsPage, meta: freeDnsMeta, name: 'FreeDNS', path: '/compare/freedns' },
];

describe.each(PAGES)('/compare sub page for $name', ({ Page, meta, name, path }) => {
  it('has the h1, the dated lede and a two-column table with every row', () => {
    render(<Page />);
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(`Podu vs ${name}`);
    expect(screen.getByText(/from the services’ own pages on 15 December 2026/)).toBeInTheDocument();
    const region = screen.getByRole('region', { name: `Podu vs ${name}, side by side` });
    expect(region).toHaveAttribute('tabindex', '0');
    const table = within(region).getByRole('table');
    expect(within(table).getAllByRole('columnheader').map((h) => h.textContent)).toEqual(['Feature', 'Podu', name]);
    expect(within(table).getAllByRole('rowheader').map((h) => h.textContent)).toEqual(Object.values(ROW_LABELS));
    for (const h of within(table).getAllByRole('columnheader')) expect(h).toHaveAttribute('scope', 'col');
    for (const h of within(table).getAllByRole('rowheader')) expect(h).toHaveAttribute('scope', 'row');
  });

  it('names the table with a caption, as the guide tables do', () => {
    render(<Page />);
    expect(screen.getByRole('table', { name: `Podu vs ${name}, side by side` })).toBeInTheDocument();
  });

  it('links to the HTTPS guide and back to /compare, and says which one fits', () => {
    render(<Page />);
    expect(screen.getByRole('link', { name: 'HTTPS guide' })).toHaveAttribute('href', '/guides/https');
    expect(screen.getAllByRole('link', { name: /all comparisons/i })[0]).toHaveAttribute('href', '/compare');
    expect(screen.getByRole('heading', { level: 2, name: 'Which one fits' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 3, name: `Pick ${name} if` })).toBeInTheDocument();
  });

  it('has Article and BreadcrumbList JSON-LD (Podu › Compare › this page) and its own canonical', () => {
    const { container } = render(<Page />);
    const script = container.querySelector('script[type="application/ld+json"]');
    const data = JSON.parse(script?.textContent ?? '{}');
    const types = data['@graph'].map((n: { '@type': string }) => n['@type']);
    expect(types).toEqual(['Article', 'BreadcrumbList']);
    const crumbs = data['@graph'][1].itemListElement.map((i: { name: string; item: string }) => [i.name, i.item]);
    expect(crumbs).toEqual([
      ['Podu', 'https://www.podu.dev/'],
      ['Compare', 'https://www.podu.dev/compare'],
      [`Podu vs ${name}`, `https://www.podu.dev${path}`],
    ]);
    expect(data['@graph'][0].dateModified).toBe('2026-12-15');
    expect(meta.alternates?.canonical).toBe(path);
    expect(meta.keywords).toContain(`${name} alternative`);
  });

  it('has no long dashes', async () => {
    const { renderToStaticMarkup } = await import('react-dom/server');
    expect(renderToStaticMarkup(<Page />)).not.toMatch(/[–—]/);
  });
});
