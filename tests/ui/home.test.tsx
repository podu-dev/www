import { describe, expect, it } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import Home from '@/app/page';
import { HostChips } from '@/app/_home/host-chips';
import { HOME, LOOKUP, SITE } from '@/content';
import { GITHUB_STAR } from '@/content-www/github-star';

describe('HostChips', () => {
  it('lists every host guide under "Guides for", then all guides', () => {
    render(<HostChips hosts={HOME.hosts} />);
    const list = screen.getByRole('list', { name: 'Guides for' });
    const links = within(list).getAllByRole('link');
    expect(links.map((a) => [a.textContent, a.getAttribute('href')])).toEqual([
      ['Vercel', '/guides/vercel'],
      ['Netlify', '/guides/netlify'],
      ['GitHub Pages', '/guides/github-pages'],
      ['Render', '/guides/render'],
      ['Cloudflare Pages', '/guides/cloudflare-pages'],
      ['Your own server', '/guides/own-server'],
      ['All guides', '/guides'],
    ]);
  });
});

describe('HostChips wrapping', () => {
  it('keeps "All guides" in the same item as the last host, so it never wraps onto a line alone', () => {
    render(<HostChips hosts={HOME.hosts} />);
    const items = within(screen.getByRole('list', { name: 'Guides for' })).getAllByRole('listitem');
    expect(items).toHaveLength(HOME.hosts.items.length);
    expect(within(items.at(-1)!).getAllByRole('link').map((a) => a.textContent)).toEqual(['Your own server', 'All guides']);
  });
});

describe('Home', () => {
  it('has one h1, no eyebrows and no arrows appended to links', () => {
    const { container } = render(<Home />);
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
    expect(container.textContent).not.toContain('→');
    for (const eyebrow of [HOME.hero.eyebrow, HOME.how.eyebrow, HOME.hosts.eyebrow, HOME.deal.eyebrow]) {
      expect(container.textContent).not.toContain(eyebrow);
    }
  });

  it('the hero shows an example pod beside the checker: the content\'s example, clearly labelled, with no network call', () => {
    render(<Home />);
    const hero = screen.getByRole('region', { name: HOME.hero.title });
    const card = within(hero).getByRole('figure', { name: `${HOME.example.label}: ${HOME.example.pod}.podu.dev` });
    expect(card).toHaveTextContent(HOME.example.label);
    expect(card).toHaveTextContent(`${HOME.example.pod}.podu.dev`);
    expect(card).toHaveTextContent(HOME.example.status);
    const facts = within(card).getByRole('list');
    const rows = within(facts).getAllByRole('listitem').map((li) => li.textContent);
    const pointer = HOME.example.records.find((r) => r.name === HOME.example.pod)!;
    expect(rows).toEqual([`${LOOKUP.result.pointsAt}${pointer.value}`, `${LOOKUP.result.records}${[...new Set(HOME.example.records.map((r) => r.type))].join('')}`]);
    expect(within(card).queryByRole('link')).toBeNull();
    // An example, not a person: no owner, no dates.
    expect(card).not.toHaveTextContent(LOOKUP.result.owner);
  });

  it('how it works is an ordered 1-2-3 sequence', () => {
    render(<Home />);
    const section = screen.getByRole('region', { name: HOME.how.title });
    const steps = within(section).getAllByRole('listitem').filter((li) => li.parentElement?.tagName === 'OL');
    expect(steps).toHaveLength(3);
    expect(steps.map((li) => within(li).getByRole('heading', { level: 3 }).textContent)).toEqual(HOME.how.steps.map((s) => s.title));
  });

  it('questions are disclosures, the first one open', () => {
    const { container } = render(<Home />);
    const details = [...container.querySelectorAll('details')];
    expect(details).toHaveLength(HOME.questions.items.length);
    expect(details.map((d) => d.open)).toEqual(HOME.questions.items.map((_, i) => i === 0));
  });

  it('every answer shows without JavaScript (the same <noscript> style as /faq)', () => {
    const { container } = render(<Home />);
    expect([...container.querySelectorAll('details')].every((d) => d.hasAttribute('data-nojs-open'))).toBe(true);
    const css = [...container.querySelectorAll('noscript')].map((n) => n.innerHTML).join('');
    expect(css).toContain('details[data-nojs-open]::details-content');
  });

  it('the closing call to action claims on the dashboard', () => {
    render(<Home />);
    const closing = screen.getByRole('region', { name: HOME.closing.title });
    expect(within(closing).getByRole('link', { name: HOME.closing.cta.text })).toHaveAttribute('href', 'https://dash.podu.dev/claim');
  });
  it('asks for a GitHub star in one quiet line in the deal section, linking to the app repo', () => {
    render(<Home />);
    const deal = screen.getByRole('region', { name: HOME.deal.title });
    const star = within(deal).getByRole('link', { name: GITHUB_STAR.home.link });
    expect(star).toHaveAttribute('href', 'https://github.com/podu-dev/app');
    expect(star).toHaveAttribute('href', SITE.urls.appRepo);
    expect(star).not.toHaveAttribute('target');
    expect(star.closest('p')).toHaveTextContent(`${GITHUB_STAR.home.lead} ${GITHUB_STAR.home.link}`);
    // It never takes over from the claim button in the closing band.
    const closing = screen.getByRole('region', { name: HOME.closing.title });
    expect(within(closing).queryByRole('link', { name: GITHUB_STAR.home.link })).toBeNull();
  });

  it('loads nothing from GitHub\'s API or a badge host (no live star count)', () => {
    const { container } = render(<Home />);
    const html = container.innerHTML;
    for (const host of ['api.github.com', 'shields.io', 'badgen.net', 'badge.fury.io']) expect(html).not.toContain(host);
    for (const el of container.querySelectorAll('img, script[src], iframe')) {
      expect(el.getAttribute('src') ?? '').not.toMatch(/github|shields|badge/);
    }
  });
});
