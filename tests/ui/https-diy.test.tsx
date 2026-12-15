import { describe, expect, it } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import HttpsGuidePage from '@/app/guides/https/page';
import WebCheckPage, { metadata as webCheckMeta } from '@/app/guides/https/web-check/page';
import DnsCheckPage, { metadata as dnsCheckMeta } from '@/app/guides/https/dns-check/page';
import ManagePage, { metadata as manageMeta } from '@/app/guides/https/manage/page';
import TroublePage, { metadata as troubleMeta } from '@/app/guides/https/trouble/page';
import { GUIDES, SITE } from '@/content';
import { DIY_OVERVIEW, DIY_PAGES, DIY_PATHS, diyPage } from '@/content-www/https-diy';
import { mdText } from '@/lib/inline-md';
import { sitePaths } from '@/lib/paths';

const P = GUIDES.page;
const PAGES = [
  { slug: 'web-check', Page: WebCheckPage, meta: webCheckMeta },
  { slug: 'dns-check', Page: DnsCheckPage, meta: dnsCheckMeta },
  { slug: 'manage', Page: ManagePage, meta: manageMeta },
  { slug: 'trouble', Page: TroublePage, meta: troubleMeta },
] as const;

/** Every command and table cell of a page, as text. */
function allCode(slug: (typeof PAGES)[number]['slug']): string[] {
  const out: string[] = [];
  const walk = (blocks: (typeof DIY_OVERVIEW)['blocks']) => {
    for (const b of blocks) {
      if (b.kind === 'code') out.push(b.code);
      if (b.kind === 'note') walk(b.blocks);
      if (b.kind === 'p') out.push(...b.text.filter((x) => x.kind === 'code').map((x) => x.text));
    }
  };
  for (const s of diyPage(slug).sections) walk(s.blocks);
  return out;
}

describe('the four HTTPS guide pages', () => {
  for (const { slug, Page, meta } of PAGES) {
    it(`${slug}: one h1, the breadcrumb, "On this page" with every section, and canonical metadata`, () => {
      const page = diyPage(slug);
      render(<Page />);
      const h1s = screen.getAllByRole('heading', { level: 1 });
      expect(h1s).toHaveLength(1);
      expect(h1s[0]).toHaveTextContent(page.title);

      const crumbs = screen.getByRole('navigation', { name: SITE.chrome.breadcrumb });
      expect(within(crumbs).getByRole('link', { name: GUIDES.index.title })).toHaveAttribute('href', '/guides');
      expect(within(crumbs).getByRole('link', { name: GUIDES.https.title })).toHaveAttribute('href', '/guides/https');
      expect(within(crumbs).getByText(page.label)).toHaveAttribute('aria-current', 'page');

      const tocs = screen.getAllByRole('navigation', { name: P.onThisPage });
      expect(tocs).toHaveLength(2);
      for (const toc of tocs) {
        expect(within(toc).getAllByRole('link', { hidden: true }).map((a) => a.getAttribute('href'))).toEqual(page.sections.map((s) => `#${s.id}`));
      }
      for (const s of page.sections) expect(screen.getByRole('heading', { level: 2, name: s.title })).toHaveAttribute('id', s.id);

      expect(meta.alternates?.canonical).toBe(page.path);
      expect(meta.title).toBe(page.seoTitle);
    });
  }

  it('every command has a Copy button that copies it exactly, except sample output', () => {
    render(<DnsCheckPage />);
    const buttons = screen.getAllByRole('button', { name: 'Copy' });
    const codes = buttons.map((b) => document.getElementById(b.getAttribute('aria-describedby')!)!.textContent);
    expect(codes).toContain('sudo certbot certonly --manual --preferred-challenges dns -d alice.podu.dev');
    expect(codes).toContain('Set-PAServer LE_PROD\nNew-PACertificate alice.podu.dev -AcceptTOS');
    expect(codes.some((c) => c?.startsWith('Please deploy'))).toBe(false);
    expect(document.body.textContent).toContain('Please deploy a DNS TXT record under the name:');
  });

  it('puts tables in a box with a named caption, each body row headed', () => {
    render(<TroublePage />);
    const tables = screen.getAllByRole('table');
    expect(tables.length).toBe(2);
    expect(within(tables[1]).getAllByRole('rowheader').length).toBe(9);
    for (const t of tables) expect(t.querySelector('caption')?.textContent).toBeTruthy();
  });

  it('links the pages in order with previous / next, one at each end', () => {
    const pagers = PAGES.map(({ Page }) => {
      const { unmount } = render(<Page />);
      const nav = screen.getByRole('navigation', { name: P.pager.label });
      const hrefs = within(nav).getAllByRole('link').map((a) => a.getAttribute('href'));
      unmount();
      return hrefs;
    });
    expect(pagers).toEqual([
      ['/guides/https/dns-check'],
      ['/guides/https/web-check', '/guides/https/manage'],
      ['/guides/https/dns-check', '/guides/https/trouble'],
      ['/guides/https/manage'],
    ]);
  });

  it('use only the example pod alice in commands, and keep the shared tool block on both ways', () => {
    for (const { slug } of PAGES) {
      for (const c of allCode(slug)) {
        for (const m of c.matchAll(/([a-z0-9-]+)\.podu\.dev/g)) expect(['alice', 'dash'], `${slug}: ${c}`).toContain(m[1]);
      }
    }
    expect(diyPage('web-check').sections[0]).toBe(diyPage('dns-check').sections[0]);
  });

  it('show no long dashes, arrows or template eyebrows', async () => {
    const { renderToStaticMarkup } = await import('react-dom/server');
    for (const { Page } of PAGES) {
      const html = renderToStaticMarkup(<Page />);
      expect(html).not.toMatch(/[—→←]/);
      expect(html).not.toMatch(/eyebrow/i);
    }
  });

  it('are in the sitemap', () => {
    expect(DIY_PATHS).toEqual(['/guides/https/web-check', '/guides/https/dns-check', '/guides/https/manage', '/guides/https/trouble']);
    for (const p of DIY_PATHS) expect(sitePaths()).toContain(p);
  });
});

describe('/guides/https: Do it yourself', () => {
  it('adds the section to "On this page" after the own-server steps, and a card for each page', () => {
    render(<HttpsGuidePage />);
    for (const toc of screen.getAllByRole('navigation', { name: P.onThisPage })) {
      const hrefs = within(toc).getAllByRole('link', { hidden: true }).map((a) => a.getAttribute('href'));
      expect(hrefs).toEqual(['#at-host', '#own-server', `#${DIY_OVERVIEW.id}`, '#keys', '#trouble']);
    }
    const section = screen.getByRole('region', { name: DIY_OVERVIEW.title });
    for (const page of DIY_PAGES) {
      expect(within(section).getByRole('link', { name: page.label })).toHaveAttribute('href', page.path);
      expect(section).toHaveTextContent(mdText(page.lede));
    }
    expect(within(section).getByRole('button', { name: 'Copy' })).toBeInTheDocument();
    expect(within(section).getAllByRole('table')).toHaveLength(2);
  });

  it('keeps the exported overview content', () => {
    render(<HttpsGuidePage />);
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(GUIDES.https.title);
    expect(screen.getByRole('region', { name: GUIDES.https.hostsTitle })).toBeInTheDocument();
    expect(screen.getByRole('region', { name: GUIDES.https.ownServer.title })).toBeInTheDocument();
    expect(screen.getByRole('region', { name: GUIDES.https.keysTitle })).toBeInTheDocument();
  });
});

describe('guide text from md', () => {
  it('renders markup in the text as text, and refuses a link that is not a page, a site or an address', async () => {
    const { renderToStaticMarkup } = await import('react-dom/server');
    const { md } = await import('@/lib/inline-md');
    const { DiyRich } = await import('@/app/guides/https/diy-blocks');
    const html = renderToStaticMarkup(<DiyRich parts={md('<img src=x onerror=alert(1)> and `<b>x</b>`')} />);
    expect(html).not.toContain('<img');
    expect(html).not.toContain('<b>');
    expect(html).toContain('&lt;img');
    expect(() => renderToStaticMarkup(<DiyRich parts={md('[x](javascript:alert(1))')} />)).toThrow(/Unsupported link/);
  });
});
