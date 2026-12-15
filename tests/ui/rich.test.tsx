import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { renderToString } from 'react-dom/server';
import { unguardedEmails } from '../../scripts/lib/email-guard.mjs';
import { LinkLine, Rich } from '@/components/rich';
import type { Parts } from '@/content/types';

const parts: Parts = [
  { kind: 'text', text: 'Run ' },
  { kind: 'code', text: 'dig +short alice.podu.dev' },
  { kind: 'text', text: ' for ' },
  { kind: 'pod', name: 'alice', text: 'alice.podu.dev' },
  { kind: 'text', text: ', see ' },
  { kind: 'link', text: 'the rules', href: '/rules#limits' },
  { kind: 'text', text: ', ' },
  { kind: 'link', text: 'My Pods', href: 'https://dash.podu.dev/pods' },
  { kind: 'text', text: ', ' },
  { kind: 'link', text: 'report it', href: '/abuse#report' },
  { kind: 'text', text: ', ' },
  { kind: 'link', text: 'GitHub', href: 'https://github.com/podu-dev/app' },
  { kind: 'text', text: ', ' },
  { kind: 'link', text: 'email', href: 'mailto:support@podu.dev' },
  { kind: 'text', text: ' or ' },
  { kind: 'link', text: 'below', href: '#email' },
  { kind: 'text', text: '.' },
];

describe('Rich', () => {
  it('renders every part in order', () => {
    const { container } = render(
      <p>
        <Rich parts={parts} codeClassName="c" />
      </p>,
    );
    expect(container.textContent).toBe(
      'Run dig +short alice.podu.dev for alice.podu.dev, see the rules, My Pods, report it, GitHub, email or below.',
    );
    const code = container.querySelector('code');
    expect(code).toHaveTextContent('dig +short alice.podu.dev');
    expect(code).toHaveClass('c');
  });

  it('keeps a postcode and the last two words of a link on one line, without changing the text', () => {
    const { container } = render(
      <p>
        <Rich
          parts={[
            { kind: 'text', text: 'Our postal address is Tejgaon, Dhaka-1215, Bangladesh, see ' },
            { kind: 'link', text: 'How long we keep it', href: '#retention' },
            { kind: 'text', text: '.' },
          ]}
        />
      </p>,
    );
    expect(container.textContent).toBe('Our postal address is Tejgaon, Dhaka-1215, Bangladesh, see How long we keep it.');
    const kept = [...container.querySelectorAll('span')].map((n) => n.textContent);
    expect(kept).toEqual(['Dhaka-1215', 'keep it']);
    expect(screen.getByRole('link', { name: 'How long we keep it' })).toHaveAttribute('href', '#retention');
  });

  it('keeps "Suite 501", "Level 4", "30-day" and "Let’s Encrypt" on one line at render, the words unchanged', () => {
    const text = 'Write to Suite 501, Level 4, Dhaka-1215. Logs are kept for a 30-day window; certificates come from Let’s Encrypt.';
    const { container } = render(
      <p>
        <Rich parts={[{ kind: 'text', text }]} />
      </p>,
    );
    expect(container.textContent).toBe(text);
    expect([...container.querySelectorAll('span.keep')].map((n) => n.textContent)).toEqual([
      'Suite 501',
      'Level 4',
      'Dhaka-1215',
      '30-day',
      'Let’s Encrypt',
    ]);
  });

  it('shows the pod part as the address: the name, then .podu.dev', () => {
    const { container } = render(<Rich parts={[{ kind: 'pod', name: 'alice', text: 'alice.podu.dev' }]} />);
    const spans = container.querySelectorAll('span > span');
    expect([...spans].map((s) => s.textContent)).toEqual(['alice', '.podu.dev']);
  });

  it('sends each link where it lives now', () => {
    render(<Rich parts={parts} />);
    expect(screen.getByRole('link', { name: 'the rules' })).toHaveAttribute('href', '/rules#limits');
    expect(screen.getByRole('link', { name: 'My Pods' })).toHaveAttribute('href', 'https://dash.podu.dev/pods');
    expect(screen.getByRole('link', { name: 'report it' })).toHaveAttribute('href', 'https://dash.podu.dev/report');
    const gh = screen.getByRole('link', { name: 'GitHub' });
    expect(gh).toHaveAttribute('href', 'https://github.com/podu-dev/app');
    expect(gh).toHaveAttribute('rel', 'noopener');
    expect(screen.getByRole('link', { name: 'email' })).toHaveAttribute('href', 'mailto:support@podu.dev');
    expect(screen.getByRole('link', { name: 'email' })).not.toHaveAttribute('rel');
    expect(screen.getByRole('link', { name: 'below' })).toHaveAttribute('href', '#email');
    expect(screen.getByRole('link', { name: 'My Pods' })).not.toHaveAttribute('rel');
  });

  it('can show code as a plain span (the rules lead)', () => {
    const { container } = render(<Rich parts={[{ kind: 'code', text: 'podu.dev' }]} codeAsSpan codeClassName="mono" />);
    expect(container.querySelector('code')).toBeNull();
    expect(container.querySelector('span.mono')).toHaveTextContent('podu.dev');
  });
});

describe('Rich: addresses in running text', () => {
  it('makes a podu.dev email address in plain text a mail link, kept away from the host rewriting it', () => {
    const html = renderToString(<p><Rich parts={[{ kind: 'text', text: 'Found a problem? Email security@podu.dev. Or me@example.com.' }]} /></p>);
    expect(unguardedEmails(html)).toEqual([]);
    const { container } = render(<p><Rich parts={[{ kind: 'text', text: 'Found a problem? Email security@podu.dev. Or me@example.com.' }]} /></p>);
    expect(container.textContent).toBe('Found a problem? Email security@podu.dev. Or me@example.com.');
    expect(screen.getByRole('link', { name: 'security@podu.dev' })).toHaveAttribute('href', 'mailto:security@podu.dev');
    // Only Podu's own addresses become links.
    expect(screen.queryByRole('link', { name: 'me@example.com' })).toBeNull();
  });

  it('shows a pod address in text as an address (name, then .podu.dev), words unchanged; site names stay text', () => {
    const t = 'Podu gives you free name.podu.dev addresses at www.podu.dev.';
    const { container } = render(<p><Rich parts={[{ kind: 'text', text: t }]} /></p>);
    expect(container.textContent).toBe(t);
    const addr = [...container.querySelectorAll('[data-address]')];
    expect(addr.map((a) => a.textContent)).toEqual(['name.podu.dev']);
    expect([...addr[0].children].map((c) => c.textContent)).toEqual(['name', '.podu.dev']);
  });

  it('sets an inline address at the size of inline code next to it, not a fixed 14px', () => {
    const { container } = render(<p><Rich parts={[{ kind: 'pod', name: 'alice', text: 'alice.podu.dev' }]} /></p>);
    const addr = container.querySelector('[data-address]') as HTMLElement;
    expect(addr.style.fontSize).toBe('var(--code-size)');
    expect(addr.style.fontWeight).toBe('500');
  });

  it('keeps a short one-word link text (a path or an address) on one line', () => {
    const { container } = render(
      <p>
        <Rich
          parts={[
            { kind: 'link', text: 'github.com/podu-dev/app', href: 'https://github.com/podu-dev/app' },
            { kind: 'text', text: ' and ' },
            { kind: 'link', text: '/.well-known/security.txt', href: '/.well-known/security.txt' },
            { kind: 'text', text: ' and ' },
            { kind: 'link', text: 'x'.repeat(40), href: '/x' },
          ]}
        />
      </p>,
    );
    const kept = [...container.querySelectorAll('a > span.keep')].map((n) => n.textContent);
    expect(kept).toEqual(['github.com/podu-dev/app', '/.well-known/security.txt']);
  });
});

describe('LinkLine', () => {
  it('reads before, a space, the link, then after', () => {
    const { container } = render(
      <p>
        <LinkLine line={{ before: 'Still stuck?', link: { text: 'Open an issue', href: 'https://github.com/podu-dev/app/issues' }, after: '.' }} />
      </p>,
    );
    expect(container.textContent).toBe('Still stuck? Open an issue.');
    expect(screen.getByRole('link', { name: 'Open an issue' })).toHaveAttribute('href', 'https://github.com/podu-dev/app/issues');
  });
});
