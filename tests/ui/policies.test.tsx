import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it, vi } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import AbusePage from '@/app/abuse/page';
import AcceptableUsePage from '@/app/acceptable-use/page';
import PrivacyPage from '@/app/privacy/page';
import SecurityPage from '@/app/security/page';
import TermsPage from '@/app/terms/page';
import RulesPage from '@/app/rules/page';
import NotFound, { metadata as notFoundMeta } from '@/app/not-found';
import { LOOKUP, POLICIES, RULES, SITE } from '@/content';
import type { Part, Parts } from '@/content/types';

const PAGES = { terms: TermsPage, privacy: PrivacyPage, 'acceptable-use': AcceptableUsePage, abuse: AbusePage, security: SecurityPage } as const;

/** The plain text of exported rich text, as it reads on the page. */
const plain = (parts: Parts) => parts.map((p: Part) => p.text).join('');
const squash = (s: string | null) => (s ?? '').replace(/\s+/g, ' ').trim();

/** Both copies of "On this page" (side column and phone disclosure) list `expected` as [text, href], in order. */
function expectToc(name: string, expected: [string, string][]) {
  const navs = screen.getAllByRole('navigation', { name });
  expect(navs).toHaveLength(2);
  for (const nav of navs) {
    expect(within(nav).getAllByRole('link', { hidden: true }).map((a) => [a.textContent, a.getAttribute('href')])).toEqual(expected);
  }
  expect(navs.some((n) => n.querySelector('details'))).toBe(true);
}

function expectNoTemplateTells(container: HTMLElement) {
  expect(container.textContent).not.toMatch(/[→←]/);
  expect(container.innerHTML).not.toMatch(/eyebrow/i);
}

describe.each(POLICIES.policies.map((p) => [p.slug, p] as const))('policy page /%s', (slug, policy) => {
  const Page = PAGES[slug as keyof typeof PAGES];

  it('has one h1, the last-updated date from the content and the summary as its lede', () => {
    const { container } = render(<Page />);
    expect(screen.getAllByRole('heading', { level: 1 }).map((h) => h.textContent)).toEqual([policy.title]);
    const time = container.querySelector('time')!;
    expect(time).toHaveAttribute('dateTime', policy.updated);
    expect(time).toHaveTextContent(policy.updatedText);
    expect(squash(container.querySelector('header p:nth-of-type(2)')!.textContent)).toBe(squash(plain(policy.summary)));
  });

  it('lists every section in "On this page" with the content tocTitle, side column and phone disclosure', () => {
    render(<Page />);
    const extra = slug === 'abuse' ? ([[POLICIES.abuseReport.title, `#${POLICIES.abuseReport.id}`]] as [string, string][]) : [];
    expectToc(POLICIES.tocTitle, [...extra, ...policy.sections.map((s): [string, string] => [s.heading, `#${s.id}`])]);
  });

  it('shows every section heading and its first block verbatim, then the licence', () => {
    const { container } = render(<Page />);
    for (const section of policy.sections) {
      const el = document.getElementById(section.id)!;
      expect(within(el).getByRole('heading', { level: 2 })).toHaveTextContent(section.heading);
      const first = section.blocks[0];
      const expected = first.type === 'paragraph' ? plain(first.parts) : plain(first.items[0]);
      expect(squash(el.textContent)).toContain(squash(expected));
    }
    expect(squash(container.querySelector('article > * footer, article footer')!.textContent)).toBe(squash(plain(policy.licence)));
    expectNoTemplateTells(container);
  });
});

describe('/rules', () => {
  it('lists its sections in "On this page" with the content tocTitle', () => {
    const { container } = render(<RulesPage />);
    expectToc(RULES.tocTitle, RULES.sections.map((s): [string, string] => [s.title, `#${s.id}`]));
    for (const s of RULES.sections) expect(within(document.getElementById(s.id)!).getAllByRole('heading', { level: 2 })[0]).toHaveTextContent(s.title);
    expectNoTemplateTells(container);
  });

  it('puts the limits table in a box that is a focusable region only while it overflows', () => {
    const sizes = { scroll: 0, client: 0 };
    const sw = vi.spyOn(HTMLElement.prototype, 'scrollWidth', 'get').mockImplementation(() => sizes.scroll);
    const cw = vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockImplementation(() => sizes.client);
    try {
      sizes.scroll = 600;
      sizes.client = 600;
      const { unmount } = render(<RulesPage />);
      const table = screen.getByRole('table', { name: RULES.limitsTable.caption });
      expect(table.parentElement).not.toHaveAttribute('tabIndex');
      expect(screen.queryByRole('region', { name: RULES.limitsTable.caption })).toBeNull();
      expect(within(table).getAllByRole('columnheader').map((h) => h.textContent)).toEqual([RULES.limitsTable.what, RULES.limitsTable.limit]);
      expect(within(table).getAllByRole('rowheader').map((h) => h.textContent)).toEqual(RULES.limits.map((l) => l.what));
      unmount();

      sizes.scroll = 700;
      sizes.client = 340;
      render(<RulesPage />);
      const region = screen.getByRole('region', { name: RULES.limitsTable.caption });
      expect(region).toHaveAttribute('tabIndex', '0');
      expect(within(region).getByRole('table')).toBeInTheDocument();
    } finally {
      sw.mockRestore();
      cw.mockRestore();
    }
  });

  it('shows each request checklist as named accepted and refused lists, in the content words', () => {
    render(<RulesPage />);
    for (const c of RULES.checklists) {
      const box = document.getElementById(`requests-${c.id}`)!;
      expect(within(box).getByRole('heading', { level: 3 })).toHaveTextContent(c.title);
      const accepted = within(box).getByRole('list', { name: RULES.acceptedTitle });
      const refused = within(box).getByRole('list', { name: RULES.refusedTitle });
      expect(within(accepted).getAllByRole('listitem').map((li) => squash(li.textContent))).toEqual(c.accepted.map((p) => squash(plain(p))));
      expect(within(refused).getAllByRole('listitem').map((li) => squash(li.textContent))).toEqual(c.refused.map((p) => squash(plain(p))));
    }
  });

  it('links each policy summary by its title, says the official names once (no chips repeating them) and links the report form', () => {
    render(<RulesPage />);
    for (const p of RULES.policySummaries) {
      expect(screen.getByRole('link', { name: p.title })).toHaveAttribute('href', p.href);
      expect(document.getElementById(p.id)).toHaveTextContent(plain(p.text));
    }
    // The abuse summary links "the form" to the report page on the dashboard.
    const abuse = document.getElementById('abuse')!;
    expect(within(abuse).getByRole('link', { name: 'the form' })).toHaveAttribute('href', 'https://dash.podu.dev/report');
    const official = document.getElementById('official-names')!;
    expect(within(official).queryByRole('list')).toBeNull();
    const para = official.querySelector('p')!;
    expect(squash(official.textContent)).toBe(squash(`${RULES.sections.find((x) => x.id === 'official-names')!.title}${plain(RULES.officialNames.text)}`));
    // Muted like the other sections' paragraphs.
    expect(para.className).toMatch(/muted/);
    const report = document.getElementById('report')!;
    expect(report).toHaveTextContent(RULES.reportMoved);
    expect(within(report).getByRole('link', { name: RULES.reportLink.text })).toHaveAttribute('href', 'https://dash.podu.dev/report');
  });
});

describe('/rules open source', () => {
  it('links Look up a pod, with no link to a register', () => {
    render(<RulesPage />);
    const open = document.getElementById('open-source')!;
    expect(within(open).getByRole('link', { name: RULES.lookupLink.text })).toHaveAttribute('href', '/lookup');
    for (const a of within(open).getAllByRole('link')) expect(a.getAttribute('href')).not.toMatch(/register/);
  });
});

describe('404', () => {
  it('uses the content words and offers a name lookup that works without JavaScript', () => {
    const { container } = render(<NotFound />);
    const N = SITE.notFound;
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(N.heading);
    expect(container).toHaveTextContent(N.text);
    const form = screen.getByRole('search', { name: LOOKUP.title });
    expect(form).toHaveAttribute('method', 'get');
    expect(form).toHaveAttribute('action', LOOKUP.path);
    const input = within(form).getByRole('textbox', { name: LOOKUP.inputLabel });
    expect(input).toHaveAttribute('name', 'name');
    expect(within(form).getByRole('button', { name: LOOKUP.submit })).toHaveAttribute('type', 'submit');
    expect(screen.getByRole('link', { name: N.home.text })).toHaveAttribute('href', N.home.href);
    // The form is the lookup: no second "Look up a pod" text link beside it.
    expect(screen.queryByRole('link', { name: N.lookup.text })).toBeNull();
    expect(screen.getAllByRole('link')).toHaveLength(1);
    expectNoTemplateTells(container);
  });

  it('takes its tab title from the content and has no canonical pointing at the home page', () => {
    expect(notFoundMeta.title).toBe(SITE.notFound.title);
    expect(notFoundMeta.alternates?.canonical).toBeNull();
  });
});

describe('no hard-coded English in these components', () => {
  const FILES = ['src/components/policy-page.tsx', 'src/components/doc-layout.tsx', 'src/app/rules/page.tsx', 'src/app/abuse/page.tsx', 'src/app/not-found.tsx'];
  /** JSX text between tags, and string literals in aria-label / title props. */
  const ALLOWED = new Set<string>([]);

  it.each(FILES)('%s', (file) => {
    const src = readFileSync(join(process.cwd(), file), 'utf8').replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, '');
    const jsxText = [...src.matchAll(/>([^<>{}=;()]*[A-Za-z]{2,}[^<>{}=;()]*)</g)].map((m) => m[1].trim()).filter(Boolean);
    const props = [...src.matchAll(/(?:aria-label|title|placeholder)="([^"]*)"/g)].map((m) => m[1]);
    expect([...jsxText, ...props].filter((t) => !ALLOWED.has(t))).toEqual([]);
    expect(src).not.toMatch(/→/);
  });
});
