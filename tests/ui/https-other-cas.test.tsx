import { describe, expect, it } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import HttpsGuidePage from '@/app/guides/https/page';
import TroublePage from '@/app/guides/https/trouble/page';
import OverviewPage, { metadata as overviewMeta } from '@/app/guides/https/other-cas/page';
import ZeroSslPage, { metadata as zeroSslMeta } from '@/app/guides/https/other-cas/zerossl/page';
import GooglePage, { metadata as googleMeta } from '@/app/guides/https/other-cas/google/page';
import ActalisPage, { metadata as actalisMeta } from '@/app/guides/https/other-cas/actalis/page';
import { GUIDES, SITE } from '@/content';
import { DIY_OVERVIEW, DIY_PAGES, diyPage, type DiyBlock, type DiySection } from '@/content-www/https-diy';
import { OTHER_CA_PAGES, OTHER_CA_PATHS, OTHER_CAS_CARD, otherCaPage } from '@/content-www/https-other-cas';
import type { MdParts } from '@/lib/inline-md';
import { mdText } from '@/lib/inline-md';
import { sitePaths } from '@/lib/paths';

const P = GUIDES.page;
const OVERVIEW = '/guides/https/other-cas';
const PAGES = [
  { slug: 'other-cas', Page: OverviewPage, meta: overviewMeta },
  { slug: 'zerossl', Page: ZeroSslPage, meta: zeroSslMeta },
  { slug: 'google', Page: GooglePage, meta: googleMeta },
  { slug: 'actalis', Page: ActalisPage, meta: actalisMeta },
] as const;

/** Every block of some sections, nested ones included. */
function blocksOf(sections: readonly DiySection[]): DiyBlock[] {
  const out: DiyBlock[] = [];
  const walk = (blocks: readonly DiyBlock[]) => {
    for (const b of blocks) {
      out.push(b);
      if (b.kind === 'note') walk(b.blocks);
      if (b.kind === 'block-list') for (const item of b.items) walk(item.blocks);
    }
  };
  for (const s of sections) walk(s.blocks);
  return out;
}

/** Every piece of rich text in some sections (paragraphs, list items, table cells, note titles). */
function textsOf(sections: readonly DiySection[]): MdParts[] {
  const out: MdParts[] = [];
  for (const b of blocksOf(sections)) {
    if (b.kind === 'p') out.push(b.text);
    if (b.kind === 'list') out.push(...b.items);
    if (b.kind === 'block-list') out.push(...b.items.map((x) => x.text));
    if (b.kind === 'table') out.push(...b.head, ...b.rows.flat());
    if (b.kind === 'note') out.push(b.title);
  }
  return out;
}

const codeBlocks = (sections: readonly DiySection[]) =>
  blocksOf(sections).flatMap((b) => (b.kind === 'code' ? [b] : []));
const inlineCode = (sections: readonly DiySection[]) =>
  textsOf(sections).flatMap((t) => t.filter((x) => x.kind === 'code').map((x) => x.text));

/** The ids a link may point at on each page of the HTTPS guide: section ids and sub-heading ids. */
function anchorsByPath(): Map<string, Set<string>> {
  const ids = (sections: readonly DiySection[]) =>
    new Set([...sections.map((s) => s.id), ...blocksOf(sections).flatMap((b) => (b.kind === 'h3' ? [b.id] : []))]);
  const map = new Map<string, Set<string>>();
  for (const page of [...DIY_PAGES, ...OTHER_CA_PAGES]) map.set(page.path, ids(page.sections));
  map.set('/guides/https', new Set(['at-host', 'own-server', 'keys', 'trouble', ...ids([DIY_OVERVIEW])]));
  return map;
}

describe('the four other-CA pages', () => {
  for (const { slug, Page, meta } of PAGES) {
    it(`${slug}: one h1, the breadcrumb, "On this page" with every section, and canonical metadata`, () => {
      const page = otherCaPage(slug);
      render(<Page />);
      const h1s = screen.getAllByRole('heading', { level: 1 });
      expect(h1s).toHaveLength(1);
      expect(h1s[0]).toHaveTextContent(page.title);

      const crumbs = screen.getByRole('navigation', { name: SITE.chrome.breadcrumb });
      const links = within(crumbs).getAllByRole('link');
      const want = [
        ['/guides', GUIDES.index.title],
        ['/guides/https', GUIDES.https.title],
        ...(slug === 'other-cas' ? [] : [[OVERVIEW, 'Other free CAs']]),
      ];
      expect(links.map((a) => [a.getAttribute('href'), a.textContent])).toEqual(want);
      expect(within(crumbs).getByText(page.label)).toHaveAttribute('aria-current', 'page');

      const tocs = screen.getAllByRole('navigation', { name: P.onThisPage });
      expect(tocs).toHaveLength(2);
      for (const toc of tocs) {
        expect(within(toc).getAllByRole('link', { hidden: true }).map((a) => a.getAttribute('href'))).toEqual(page.sections.map((s) => `#${s.id}`));
      }
      for (const s of page.sections) expect(screen.getByRole('heading', { level: 2, name: s.title })).toHaveAttribute('id', s.id);

      expect(meta.alternates?.canonical).toBe(page.path);
      expect(meta.title).toBe(page.seoTitle);
      expect(meta.description).toBe(page.description);
    });
  }

  it('links the pages in order with previous / next, one at each end', () => {
    const pagers = PAGES.map(({ Page }) => {
      const { unmount } = render(<Page />);
      const nav = screen.getByRole('navigation', { name: P.pager.label });
      const hrefs = within(nav).getAllByRole('link').map((a) => a.getAttribute('href'));
      unmount();
      return hrefs;
    });
    expect(pagers).toEqual([
      [`${OVERVIEW}/zerossl`],
      [OVERVIEW, `${OVERVIEW}/google`],
      [`${OVERVIEW}/zerossl`, `${OVERVIEW}/actalis`],
      [`${OVERVIEW}/google`],
    ]);
  });

  it('every code block has a Copy button that copies it exactly', () => {
    for (const { slug, Page } of PAGES) {
      const page = otherCaPage(slug);
      const want = codeBlocks(page.sections);
      for (const b of want) expect(b.copy, b.code).not.toBe(false);
      const { container, unmount } = render(<Page />);
      const buttons = screen.queryAllByRole('button', { name: 'Copy' });
      expect(container.querySelectorAll('[data-code]')).toHaveLength(want.length);
      expect(buttons).toHaveLength(want.length);
      const shown = buttons.map((btn) => document.getElementById(btn.getAttribute('aria-describedby')!)!.textContent);
      expect(shown).toEqual(want.map((b) => b.code));
      unmount();
    }
  });

  it('keeps addresses in commands away from the host’s email rewriting', async () => {
    const { renderToStaticMarkup } = await import('react-dom/server');
    const { unguardedEmails } = await import('../../scripts/lib/email-guard.mjs');
    for (const { Page } of PAGES) expect(unguardedEmails(renderToStaticMarkup(<Page />))).toEqual([]);
  });

  it('use only the example pod alice in commands', () => {
    for (const page of OTHER_CA_PAGES) {
      const all = [...codeBlocks(page.sections).map((b) => b.code), ...inlineCode(page.sections)];
      expect(all.length).toBeGreaterThan(0);
      for (const c of all) {
        for (const m of c.matchAll(/([a-z0-9-]+)\.podu\.dev/g)) expect(m[1], `${page.slug}: ${c}`).toBe('alice');
        for (const m of c.matchAll(/([a-z0-9]+)-podu-certs/g)) expect(m[1], `${page.slug}: ${c}`).toBe('alice');
      }
    }
  });

  it('every in-site link goes to a page in the sitemap, and to an anchor on it', () => {
    const anchors = anchorsByPath();
    const paths = sitePaths();
    const sources = [
      ...OTHER_CA_PAGES.map((page) => ({ name: page.slug, texts: [page.lede, ...textsOf(page.sections)] })),
      { name: 'trouble', texts: textsOf(diyPage('trouble').sections) },
      { name: 'card', texts: [OTHER_CAS_CARD.summary] },
    ];
    let checked = 0;
    for (const { name, texts } of sources) {
      for (const part of texts.flat()) {
        if (part.kind !== 'link' || !part.href.startsWith('/')) continue;
        const [path, hash] = part.href.split('#');
        expect(paths, `${name}: ${part.href}`).toContain(path);
        if (hash !== undefined) expect([...(anchors.get(path) ?? [])], `${name}: ${part.href}`).toContain(hash);
        checked++;
      }
    }
    expect(checked).toBeGreaterThan(30);
  });

  it('explains why SSL.com is not listed, recommends against it, and gives it no commands', () => {
    render(<ActalisPage />);
    const section = screen.getByRole('region', { name: 'Why we don’t list SSL.com' });
    expect(section).toHaveAttribute('aria-labelledby', 'ssl-com');
    expect(section).toHaveTextContent('We don’t recommend it');
    expect(section).toHaveTextContent('You pay for SSL.com certificates as normal.');
    expect(section).toHaveTextContent('you will be charged');

    const pick = otherCaPage('other-cas').sections.find((s) => s.id === 'pick')!;
    expect(textsOf([pick]).map(mdText).join(' ')).not.toMatch(/SSL\.com/i);
    const compare = blocksOf(otherCaPage('other-cas').sections).find((b) => b.kind === 'table')!;
    expect(compare.kind === 'table' && compare.rows.map((r) => r.map(mdText).join(' | ')).find((r) => r.includes('SSL.com'))).toContain(
      'Not recommended: may charge',
    );
    for (const page of OTHER_CA_PAGES) {
      for (const b of codeBlocks(page.sections)) expect(b.code).not.toMatch(/(?<![a-z])ssl\.com|sslcom/i);
    }
  });

  it('show no long dashes', async () => {
    const { renderToStaticMarkup } = await import('react-dom/server');
    for (const { Page } of PAGES) expect(renderToStaticMarkup(<Page />)).not.toMatch(/[\u2014\u2015]/);
  });

  it('are in the sitemap', () => {
    expect(OTHER_CA_PATHS).toEqual([OVERVIEW, `${OVERVIEW}/zerossl`, `${OVERVIEW}/google`, `${OVERVIEW}/actalis`]);
    for (const p of OTHER_CA_PATHS) expect(sitePaths()).toContain(p);
  });
});

describe('links to the other-CA guide', () => {
  it('/guides/https has a card for it under "Do it yourself"', () => {
    render(<HttpsGuidePage />);
    const section = screen.getByRole('region', { name: DIY_OVERVIEW.title });
    expect(within(section).getByRole('link', { name: 'Let’s Encrypt said no? Use another free CA' })).toHaveAttribute('href', OVERVIEW);
  });

  it('/guides/https/trouble links it from the shared-limit row and from the limits section', () => {
    render(<TroublePage />);
    for (const id of ['limits', 'errors']) {
      const section = screen.getByRole('region', { name: diyPage('trouble').sections.find((s) => s.id === id)!.title });
      expect(within(section).getByRole('link', { name: 'get one from another free CA today' })).toHaveAttribute('href', OVERVIEW);
    }
    const errors = screen.getByRole('region', { name: 'When something goes wrong' });
    const row = within(errors)
      .getAllByRole('row')
      .find((r) => r.textContent?.includes('too many certificates already issued for "podu.dev"'))!;
    expect(within(row).getByRole('link')).toHaveAttribute('href', OVERVIEW);
  });
});
