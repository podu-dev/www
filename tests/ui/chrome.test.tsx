import { afterEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { SiteFooter } from '@/components/site-footer';
import { SiteHeader } from '@/components/site-header';
import { SkipLink } from '@/components/skip-link';
import { ReportLink } from '@/components/report-link';
import { OldHashRedirect } from '@/app/guides/hash-redirect';
import { GUIDES, SITE } from '@/content';
import { headerNav } from '@/lib/header-nav';
import { siteHref } from '@/lib/site-href';

const nav = vi.hoisted(() => ({ pathname: '/' }));
vi.mock('next/navigation', () => ({ usePathname: () => nav.pathname }));

afterEach(() => {
  vi.unstubAllEnvs();
  nav.pathname = '/';
  window.history.replaceState(null, '', '/');
});

const menuButton = () => screen.getByRole('button', { name: SITE.chrome.menu });
const menuPanel = () => document.getElementById(menuButton().getAttribute('aria-controls') ?? '') as HTMLElement;
/** The inline (wide-screen) nav: the main nav that isn't the menu panel. */
const inlineNav = () => screen.getAllByRole('navigation', { name: SITE.chrome.mainNav, hidden: true }).find((n) => n !== menuPanel()) as HTMLElement;

describe('SkipLink', () => {
  it('jumps to the main content', () => {
    render(<SkipLink />);
    expect(screen.getByRole('link', { name: SITE.chrome.skipLink })).toHaveAttribute('href', '#main');
  });
});

describe('SiteHeader', () => {
  it('links public pages on www, and only Sign in and claiming to the dashboard (absolute URLs)', () => {
    render(<SiteHeader />);
    expect(screen.getByRole('link', { name: SITE.chrome.home })).toHaveAttribute('href', '/');
    const n = inlineNav();
    expect(within(n).getByRole('link', { name: 'How it works' })).toHaveAttribute('href', '/#how');
    expect(within(n).getByRole('link', { name: 'Guides' })).toHaveAttribute('href', '/guides');
    expect(within(n).getByRole('link', { name: 'HTTPS' })).toHaveAttribute('href', '/guides/https');
    expect(within(n).getAllByRole('link').map((a) => a.textContent)).toEqual(['How it works', 'Guides', 'HTTPS', 'Look up a pod', 'Rules', 'Sign in']);
    expect(within(n).getByRole('link', { name: 'Look up a pod' })).toHaveAttribute('href', '/lookup');
    expect(within(n).getByRole('link', { name: 'Rules' })).toHaveAttribute('href', '/rules');
    expect(within(n).getByRole('link', { name: 'Sign in' })).toHaveAttribute('href', 'https://dash.podu.dev/signin');
    expect(within(n).queryByRole('link', { name: 'My Pods' })).toBeNull();
    const dashLinks = screen.getAllByRole('link', { hidden: true }).filter((a) => a.getAttribute('href')?.startsWith('https://dash.podu.dev'));
    expect(dashLinks.map((a) => a.getAttribute('href')).sort()).toEqual([
      'https://dash.podu.dev/claim',
      'https://dash.podu.dev/signin',
      'https://dash.podu.dev/signin',
    ]);
    const claim = screen.getByRole('link', { name: SITE.claim.label });
    expect(claim).toHaveAttribute('href', 'https://dash.podu.dev/claim');
    expect(claim).toHaveTextContent(SITE.claim.short);
  });

  it('marks the current section with aria-current, in the inline nav and in the menu', () => {
    nav.pathname = '/guides/vercel';
    render(<SiteHeader />);
    for (const list of [inlineNav(), menuPanel()]) {
      const current = within(list).getAllByRole('link', { hidden: true }).filter((a) => a.getAttribute('aria-current'));
      expect(current.map((a) => [a.textContent, a.getAttribute('aria-current')])).toEqual([['Guides', 'page']]);
    }
  });

  it('marks only the most specific section: HTTPS, not Guides, on an HTTPS guide page', () => {
    for (const path of ['/guides/https', '/guides/https/dns-check']) {
      nav.pathname = path;
      const { unmount } = render(<SiteHeader />);
      for (const list of [inlineNav(), menuPanel()]) {
        const current = within(list).getAllByRole('link', { hidden: true }).filter((a) => a.getAttribute('aria-current'));
        expect(current.map((a) => a.textContent), path).toEqual(['HTTPS']);
      }
      unmount();
    }
  });

  it('marks nothing on the home page (How it works is an anchor there)', () => {
    render(<SiteHeader />);
    expect(document.querySelectorAll('[aria-current]')).toHaveLength(0);
  });

  it('the menu button opens and closes the menu, which holds the same links', () => {
    render(<SiteHeader />);
    const button = menuButton();
    expect(button).toHaveAttribute('aria-expanded', 'false');
    expect(menuPanel()).not.toBeVisible();
    fireEvent.click(button);
    expect(button).toHaveAttribute('aria-expanded', 'true');
    expect(menuPanel()).toBeVisible();
    expect(document.documentElement).toHaveAttribute('data-menu-open');
    expect(within(menuPanel()).getAllByRole('link').map((a) => a.textContent)).toEqual([...headerNav(SITE.nav).filter((l) => siteHref(l.href).kind !== 'dash').map((l) => l.label), 'Sign in']);
    expect(within(menuPanel()).getByRole('link', { name: 'Sign in' })).toHaveAttribute('href', 'https://dash.podu.dev/signin');
    fireEvent.click(button);
    expect(button).toHaveAttribute('aria-expanded', 'false');
    expect(menuPanel()).not.toBeVisible();
    expect(document.documentElement).not.toHaveAttribute('data-menu-open');
  });

  it('Escape closes the menu and returns focus to the button', () => {
    render(<SiteHeader />);
    fireEvent.click(menuButton());
    const link = within(menuPanel()).getByRole('link', { name: 'Rules' });
    link.focus();
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(menuButton()).toHaveAttribute('aria-expanded', 'false');
    expect(menuButton()).toHaveFocus();
  });

  it('closes when a link in it is followed', () => {
    render(<SiteHeader />);
    fireEvent.click(menuButton());
    fireEvent.click(within(menuPanel()).getByRole('link', { name: 'Sign in' }));
    expect(menuButton()).toHaveAttribute('aria-expanded', 'false');
  });

  it('closes when any header link is followed, even to the same page (the wordmark on home)', () => {
    render(<SiteHeader />);
    fireEvent.click(menuButton());
    fireEvent.click(screen.getByRole('link', { name: SITE.chrome.home }));
    expect(menuButton()).toHaveAttribute('aria-expanded', 'false');
    expect(document.documentElement).not.toHaveAttribute('data-menu-open');
    fireEvent.click(menuButton());
    fireEvent.click(screen.getByRole('link', { name: SITE.claim.label }));
    expect(menuButton()).toHaveAttribute('aria-expanded', 'false');
  });

  it('closes when focus leaves the header', () => {
    render(
      <>
        <SiteHeader />
        <a href="/elsewhere">Elsewhere</a>
      </>,
    );
    fireEvent.click(menuButton());
    const last = within(menuPanel()).getByRole('link', { name: 'Sign in' });
    last.focus();
    fireEvent.blur(last, { relatedTarget: screen.getByRole('link', { name: 'Elsewhere' }) });
    expect(menuButton()).toHaveAttribute('aria-expanded', 'false');
  });

  it('stays open when focus moves within the menu', () => {
    render(<SiteHeader />);
    fireEvent.click(menuButton());
    const [first, second] = within(menuPanel()).getAllByRole('link');
    first.focus();
    fireEvent.blur(first, { relatedTarget: second });
    expect(menuButton()).toHaveAttribute('aria-expanded', 'true');
  });
});

describe('SiteFooter', () => {
  it('shows the wordmark, the description and one list of ten links in two rows of five, with no heading', () => {
    render(<SiteFooter />);
    const footer = screen.getByRole('contentinfo');
    expect(within(footer).getByRole('img', { name: 'Podu' })).toBeInTheDocument();
    expect(footer).toHaveTextContent(SITE.footer.description);
    const n = within(footer).getByRole('navigation', { name: SITE.chrome.footerNav });
    // No "Product" column or any other heading: one list.
    expect(within(footer).queryAllByRole('heading')).toEqual([]);
    expect(footer).not.toHaveTextContent('Product');
    expect(within(n).getAllByRole('list')).toHaveLength(1);
    const links = within(n).getAllByRole('link');
    expect(links.map((a) => [a.textContent, a.getAttribute('href')])).toEqual([
      ['Guides', '/guides'],
      ['HTTPS', '/guides/https'],
      ['Compare', '/compare'],
      ['Rules', '/rules'],
      ['Acceptable use', '/acceptable-use'],
      ['Terms', '/terms'],
      ['Privacy', '/privacy'],
      ['Security', '/security'],
      // Report abuse opens the report form on the dashboard.
      ['Report abuse', 'https://dash.podu.dev/report'],
      ['Transparency', '/transparency'],
    ]);
    // The column count comes from the link count: two balanced rows.
    expect(within(n).getByRole('list').style.getPropertyValue('--cols')).toBe(String(Math.ceil(links.length / 2)));
    // Footer links never say which page is open.
    for (const a of links) expect(a).not.toHaveAttribute('aria-current');
    expect(within(n).queryByRole('link', { name: 'How it works' })).toBeNull();
    expect(within(n).queryByRole('link', { name: 'FAQ' })).toBeNull();
    expect(within(n).queryByRole('link', { name: 'HTTPS guide' })).toBeNull();
    expect(within(n).queryByRole('link', { name: 'GitHub' })).toBeNull();
  });

  it('ends with the licence note, the support email and a "Star on GitHub" pill for the app repo, without the operator line', () => {
    render(<SiteFooter />);
    const footer = screen.getByRole('contentinfo');
    expect(footer).toHaveTextContent(SITE.footer.note);
    expect(within(footer).getByRole('link', { name: SITE.contacts.support })).toHaveAttribute('href', `mailto:${SITE.contacts.support}`);
    // WCAG 2.5.3 label in name: the accessible name is the visible text, with no aria-label to differ from it.
    const star = within(footer).getByRole('link', { name: 'Star on GitHub' });
    expect(star).not.toHaveAttribute('aria-label');
    expect(star).toHaveAttribute('href', 'https://github.com/podu-dev/app');
    expect(star).toHaveAttribute('href', SITE.urls.appRepo);
    expect(star).toHaveTextContent('Star on GitHub');
    // Same tab, no referrer games beyond noopener.
    expect(star).not.toHaveAttribute('target');
    expect(star).toHaveAttribute('rel', 'noopener');
    // The star icon is decoration only.
    const icon = star.querySelector('svg') as SVGElement;
    expect(icon).not.toBeNull();
    expect(icon).toHaveAttribute('aria-hidden', 'true');
    // The org link is replaced by the app repo link (the org stays in the structured data only).
    expect(within(footer).queryByRole('link', { name: 'GitHub' })).toBeNull();
    expect(footer.querySelector(`a[href="${SITE.urls.githubOrg}"]`)).toBeNull();
    // The support address and the pill sit together in the bottom row.
    expect(star.closest('p')).toBe(within(footer).getByRole('link', { name: SITE.contacts.support }).closest('p'));
    expect(footer).not.toHaveTextContent('Public register');
  });

  it('loads nothing from GitHub\'s API or a badge host (no live star count)', () => {
    const { container } = render(<SiteFooter />);
    const html = container.innerHTML;
    for (const host of ['api.github.com', 'shields.io', 'badgen.net', 'badge.fury.io', 'img.shields']) expect(html).not.toContain(host);
    expect(container.querySelectorAll('img, script, iframe')).toHaveLength(0);
  });

  it('shows the licence note as it is, with no link to a register', () => {
    render(<SiteFooter />);
    const footer = screen.getByRole('contentinfo');
    const note = Array.from(footer.querySelectorAll('p')).find((p) => p.textContent === SITE.footer.note) as HTMLElement;
    expect(note).toBeDefined();
    expect(within(note).queryByRole('link')).toBeNull();
    expect(footer.innerHTML).not.toContain('podu-dev/register');
    expect(footer).not.toHaveTextContent(SITE.operator.place);
    expect(footer).not.toHaveTextContent(SITE.operator.name);
    expect(footer.textContent).not.toMatch(/company|registered|ltd/i);
  });
});

describe('ReportLink', () => {
  it('passes the ?pod= of an old link on to the dashboard form', () => {
    window.history.replaceState(null, '', '/rules?pod=alice#report');
    render(<ReportLink>Report</ReportLink>);
    expect(screen.getByRole('link', { name: 'Report' })).toHaveAttribute('href', 'https://dash.podu.dev/report?pod=alice');
  });
});

describe('OldHashRedirect', () => {
  it('sends an old guides hash on to the guide page', () => {
    window.history.replaceState(null, '', '/guides#server');
    const go = vi.fn();
    render(<OldHashRedirect map={GUIDES.oldHashes} go={go} />);
    expect(go).toHaveBeenCalledWith('/guides/own-server');
  });
  it('leaves other hashes alone', () => {
    window.history.replaceState(null, '', '/guides#trouble');
    const go = vi.fn();
    render(<OldHashRedirect map={GUIDES.oldHashes} go={go} />);
    expect(go).not.toHaveBeenCalled();
  });
});
