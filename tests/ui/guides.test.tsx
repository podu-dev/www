import { describe, expect, it, vi } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import GuidesPage from '@/app/guides/page';
import GuidePage from '@/app/guides/[slug]/page';
import HttpsGuidePage from '@/app/guides/https/page';
import { OldHashRedirect } from '@/app/guides/hash-redirect';
import { GUIDES, SITE } from '@/content';

const P = GUIDES.page;
const guide = async (slug: string) => render(await GuidePage({ params: Promise.resolve({ slug }) }));

/** No ALL-CAPS eyebrows (no uppercase-styled spans before headings) and no arrows appended to links. */
function expectNoTemplateTells(container: HTMLElement) {
  expect(container.textContent).not.toMatch(/[→←]/);
  expect(container.innerHTML).not.toMatch(/eyebrow/i);
}

describe('guides index', () => {
  it('has one h1, a card per guide grouped by content group, and no template tells', () => {
    const { container } = render(<GuidesPage />);
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
    for (const group of GUIDES.groups) {
      const section = screen.getByRole('region', { name: group.title });
      const names = within(section).getAllByRole('heading', { level: 3 }).map((h) => h.textContent);
      expect(names).toEqual(GUIDES.guides.filter((g) => g.group === group.id).map((g) => g.label));
    }
    expectNoTemplateTells(container);
  });

  it('each card links its guide by the host name and shows its record types', () => {
    render(<GuidesPage />);
    const link = screen.getByRole('link', { name: 'Zoho Mail' });
    expect(link).toHaveAttribute('href', '/guides/zoho-mail');
    const card = link.closest('li')!;
    expect([...card.querySelectorAll('p:last-child > span')].map((t) => t.textContent)).toEqual(['A', 'MX', 'TXT']);
  });

  it('a guide without record types (Google Search Console) has no tag row, not an empty one', () => {
    expect(GUIDES.guides.find((g) => g.slug === 'google-search-console')?.recordTypes).toEqual([]);
    render(<GuidesPage />);
    const card = screen.getByRole('link', { name: 'Google Search Console' }).closest('li')!;
    expect(card.querySelectorAll('p')).toHaveLength(1);
    // Every other card keeps its row of tags, none of them empty.
    for (const g of GUIDES.guides.filter((x) => x.recordTypes.length > 0)) {
      const other = screen.getByRole('link', { name: g.label }).closest('li')!;
      expect([...other.querySelectorAll('p:last-child > span')].map((t) => t.textContent)).toEqual(g.recordTypes);
    }
  });

  it('keeps the trouble checks and the still-stuck link', () => {
    render(<GuidesPage />);
    const section = screen.getByRole('region', { name: GUIDES.index.troubleTitle });
    expect(within(section).getAllByRole('listitem')).toHaveLength(GUIDES.index.trouble.length);
    expect(within(section).getByRole('link', { name: GUIDES.index.stillStuck.link.text })).toHaveAttribute('href', GUIDES.index.stillStuck.link.href);
  });
});

describe('a guide page', () => {
  it('has a breadcrumb (Host guides / label), one h1 and no eyebrows or arrows', async () => {
    const { container } = await guide('vercel');
    const crumbs = screen.getByRole('navigation', { name: SITE.chrome.breadcrumb });
    expect(within(crumbs).getByRole('link', { name: 'Host guides' })).toHaveAttribute('href', '/guides');
    expect(within(crumbs).getByText('Vercel')).toHaveAttribute('aria-current', 'page');
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
    expectNoTemplateTells(container);
  });

  it('numbers the steps as one sequence: host steps first, then Podu', async () => {
    const g = GUIDES.guides.find((x) => x.slug === 'bluesky')!;
    await guide('bluesky');
    const host = screen.getByRole('region', { name: g.setupTitle });
    const podu = screen.getByRole('region', { name: P.inPodu });
    const hostOl = within(host).getByRole('list');
    const poduOl = within(podu).getAllByRole('list')[0];
    expect(hostOl.tagName).toBe('OL');
    expect(poduOl.tagName).toBe('OL');
    expect(poduOl).toHaveAttribute('start', String(g.setup.length + 1));
    const nums = [...host.querySelectorAll('ol > li > span[aria-hidden="true"]'), ...podu.querySelectorAll('ol > li > span[aria-hidden="true"]')].map((n) => n.textContent);
    expect(nums).toEqual(['1', '2', '3', '4', '5']);
  });

  it('shows every record with its own Copy button, described by the value it copies', async () => {
    const g = GUIDES.guides.find((x) => x.slug === 'zoho-mail')!;
    const { container } = await guide('zoho-mail');
    const buttons = screen.getAllByRole('button', { name: P.copy.idle });
    expect(buttons).toHaveLength(g.records.length);
    buttons.forEach((b, i) => {
      const value = document.getElementById(b.getAttribute('aria-describedby')!)!;
      expect(value.textContent).toBe(g.records[i].value);
    });
    expect(container.querySelectorAll('[data-records]')).toHaveLength(1);
    expect(within(container.querySelector('[data-records]') as HTMLElement).getByText('optional')).toBeInTheDocument();
  });

  it('lists every fix as an always-visible row, a short lead in bold, no disclosures', async () => {
    await guide('vercel');
    const section = screen.getByRole('region', { name: P.troubleTitle });
    expect(section.querySelectorAll('details')).toHaveLength(0);
    const rows = within(section).getAllByRole('listitem');
    expect(rows).toHaveLength(3);
    expect(rows[0].querySelector('strong')).toHaveTextContent(/^Invalid configuration:$/);
    expect(rows[2].querySelector('strong')).toBeNull();
  });

  it('shows the pod name of a record in its own colour part', async () => {
    await guide('bluesky');
    const block = document.querySelector('[data-records]') as HTMLElement;
    const pod = block.querySelector('[data-pod]')!;
    expect(pod.textContent).toBe('alice');
    expect(pod.closest('[class*="recName"]')!.textContent).toBe('_atproto.alice.podu.dev');
  });

  it('has "On this page" twice (side column and phone disclosure) with the same section links', async () => {
    await guide('vercel');
    const navs = screen.getAllByRole('navigation', { name: P.onThisPage });
    expect(navs).toHaveLength(2);
    for (const nav of navs) {
      const hrefs = within(nav).getAllByRole('link').map((a) => a.getAttribute('href'));
      expect(hrefs).toEqual(['#at-host', '#in-podu', '#https', '#trouble']);
      for (const h of hrefs) expect(document.getElementById(h!.slice(1))?.tagName).toBe('H2');
    }
  });

  it('links the previous and next guide in index order, and only one at the ends', async () => {
    const first = GUIDES.guides[0];
    const last = GUIDES.guides[GUIDES.guides.length - 1];
    const { unmount } = await guide(first.slug);
    let pager = screen.getByRole('navigation', { name: P.pager.label });
    expect(within(pager).getAllByRole('link').map((a) => [a.getAttribute('href'), a.textContent])).toEqual([[GUIDES.guides[1].path, `${P.pager.next}${GUIDES.guides[1].label}`]]);
    unmount();
    await guide(last.slug);
    pager = screen.getByRole('navigation', { name: P.pager.label });
    const prev = GUIDES.guides[GUIDES.guides.length - 2];
    expect(within(pager).getAllByRole('link').map((a) => [a.getAttribute('href'), a.textContent])).toEqual([[prev.path, `${P.pager.previous}${prev.label}`]]);
  });

  it('renders every guide', async () => {
    for (const g of GUIDES.guides) {
      const { unmount } = await guide(g.slug);
      expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(g.title);
      unmount();
    }
  });
});

describe('/guides/https', () => {
  it('has the breadcrumb, the TOC, the own-server steps with a copyable record, and disclosures', () => {
    const { container } = render(<HttpsGuidePage />);
    const G = GUIDES.https;
    expect(within(screen.getByRole('navigation', { name: SITE.chrome.breadcrumb })).getByText(G.title)).toHaveAttribute('aria-current', 'page');
    expect(screen.getAllByRole('navigation', { name: P.onThisPage })).toHaveLength(2);
    const own = screen.getByRole('region', { name: G.ownServer.title });
    expect(within(own).getAllByRole('heading', { level: 3 }).map((h) => h.textContent)).toEqual(G.ownServer.steps.map((s) => s.title));
    expect(within(own).getAllByRole('button', { name: P.copy.idle })).toHaveLength(G.ownServer.steps.flatMap((s) => s.records ?? []).length);
    expect(screen.queryByRole('navigation', { name: P.pager.label })).toBeNull();
    expectNoTemplateTells(container);
  });
});

/** The words a list row shows, as the reader sees them. */
const rowText = (li: Element) => li.textContent;
const plain = (parts: { text: string }[]) => parts.map((p) => p.text).join('');

describe('trouble items are shown verbatim', () => {
  it('on every guide, /guides/https and the index', async () => {
    for (const g of GUIDES.guides) {
      const { unmount } = await guide(g.slug);
      const rows = within(screen.getByRole('region', { name: P.troubleTitle })).getAllByRole('listitem');
      expect(rows.map(rowText), g.slug).toEqual(g.troubleshooting.map(plain));
      unmount();
    }
    const https = render(<HttpsGuidePage />);
    expect(within(screen.getByRole('region', { name: P.troubleTitle })).getAllByRole('listitem').map(rowText)).toEqual(GUIDES.https.troubleshooting.map(plain));
    https.unmount();
    render(<GuidesPage />);
    expect(within(screen.getByRole('region', { name: GUIDES.index.troubleTitle })).getAllByRole('listitem').map(rowText)).toEqual(GUIDES.index.trouble.map(plain));
  });
});

describe('old /guides#id links', () => {
  it('still go to the guide page', () => {
    const go = vi.fn();
    window.location.hash = '#server';
    render(<OldHashRedirect map={GUIDES.oldHashes} go={go} />);
    expect(go).toHaveBeenCalledWith('/guides/own-server');
    window.location.hash = '';
  });
});
