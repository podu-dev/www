import { afterEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { SiteFooter } from '@/components/site-footer';
import { SiteHeader } from '@/components/site-header';
import { SkipLink } from '@/components/skip-link';
import { ReportLink } from '@/components/report-link';
import { OldHashRedirect } from '@/app/guides/hash-redirect';
import { GUIDES, SITE } from '@/content';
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
    expect(within(n).getByRole('link', { name: 'Host guides' })).toHaveAttribute('href', '/guides');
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
      expect(current.map((a) => [a.textContent, a.getAttribute('aria-current')])).toEqual([['Host guides', 'page']]);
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
    expect(within(menuPanel()).getAllByRole('link').map((a) => a.textContent)).toEqual([...SITE.nav.filter((l) => siteHref(l.href).kind !== 'dash').map((l) => l.label), 'Sign in']);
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
  it('shows the wordmark, the description and only the rules and policies links, with no heading', () => {
    render(<SiteFooter />);
    const footer = screen.getByRole('contentinfo');
    expect(within(footer).getByRole('img', { name: 'Podu' })).toBeInTheDocument();
    expect(footer).toHaveTextContent(SITE.footer.description);
    const n = within(footer).getByRole('navigation', { name: SITE.chrome.footerNav });
    expect(within(n).queryAllByRole('heading')).toEqual([]);
    const policies = SITE.footer.groups.find((g) => g.links.some((l) => l.href === '/abuse'));
    expect(policies).toBeDefined();
    const labels = policies!.links.map((l) => l.label);
    labels.splice(labels.indexOf('Report abuse') + 1, 0, 'Transparency');
    expect(within(n).getAllByRole('link').map((a) => a.textContent)).toEqual(labels);
    expect(within(n).queryByRole('link', { name: 'How it works' })).toBeNull();
    expect(within(n).queryByRole('link', { name: 'FAQ' })).toBeNull();
    expect(within(n).getByRole('link', { name: 'Report abuse' })).toHaveAttribute('href', 'https://dash.podu.dev/report');
    expect(within(n).getByRole('link', { name: 'Transparency' })).toHaveAttribute('href', '/transparency');
    expect(within(n).queryByRole('link', { name: 'GitHub' })).toBeNull();
  });

  it('ends with the licence note and the support email and the GitHub org link, without the operator line', () => {
    render(<SiteFooter />);
    const footer = screen.getByRole('contentinfo');
    expect(footer).toHaveTextContent(SITE.footer.note);
    expect(within(footer).getByRole('link', { name: SITE.contacts.support })).toHaveAttribute('href', `mailto:${SITE.contacts.support}`);
    const github = within(footer).getAllByRole('link', { name: 'GitHub' });
    expect(github).toHaveLength(1);
    expect(github[0]).toHaveAttribute('href', SITE.urls.githubOrg);
    expect(github[0]).toHaveAttribute('rel', 'noopener');
    expect(footer).not.toHaveTextContent('Public register');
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
