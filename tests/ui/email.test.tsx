import { describe, expect, it } from 'vitest';
import { act } from 'react';
import { renderToString } from 'react-dom/server';
import { hydrateRoot } from 'react-dom/client';
import { LinkLine, Rich } from '@/components/rich';
import { SmartLink } from '@/components/smart-link';
import { EmailText } from '@/components/email';
import { unguardedEmails } from '../../scripts/lib/email-guard.mjs';
import type { Parts } from '@/content/types';

const parts: Parts = [
  { kind: 'text', text: 'Write to privacy@podu.dev, or ' },
  { kind: 'link', text: 'email us', href: 'mailto:support@podu.dev' },
  { kind: 'text', text: ' or ' },
  { kind: 'link', text: 'abuse@podu.dev', href: 'mailto:abuse@podu.dev' },
  { kind: 'text', text: ' (Dhaka-1215).' },
];

const tree = (
  <div>
    <p>
      <Rich parts={parts} />
    </p>
    <p>
      <LinkLine line={{ before: 'Mail legal@podu.dev or', link: { text: 'security@podu.dev', href: 'mailto:security@podu.dev' }, after: '.' }} />
    </p>
    <p>
      Plain <EmailText text="abuse@podu.dev" />
    </p>
    <p>
      <SmartLink href="/rules">the rules</SmartLink>
    </p>
  </div>
);

describe('email addresses (kept away from the host rewriting them)', () => {
  it('puts every address, in text and in mail links, between email_off and email_on markers', () => {
    const html = renderToString(tree);
    expect(unguardedEmails(html)).toEqual([]);
    expect((html.match(/<!--email_off-->/g) ?? []).length).toBe(6);
    expect((html.match(/<!--email_on-->/g) ?? []).length).toBe(6);
    expect(html).toContain('<a href="mailto:support@podu.dev"><span class="keep">email us</span></a>');
    expect(html).toContain('<span class="keep">Dhaka-1215</span>');
    // An ordinary link carries no markers.
    expect(html).toMatch(/<a href="\/rules">the rules<\/a><\/p>/);
  });

  it('shows the real address and the same text without JavaScript', () => {
    const el = document.createElement('div');
    el.innerHTML = renderToString(tree);
    expect(el.textContent).toBe(
      'Write to privacy@podu.dev, or email us or abuse@podu.dev (Dhaka-1215).Mail legal@podu.dev or security@podu.dev.Plain abuse@podu.devthe rules',
    );
  });

  it('hydrates without a mismatch, also after the host strips the email_off comments', async () => {
    (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
    for (const strip of [false, true]) {
      const el = document.createElement('div');
      const html = renderToString(tree);
      el.innerHTML = strip ? html.replace(/<!--email_off-->/g, '') : html;
      document.body.appendChild(el);
      const errors: unknown[] = [];
      const spy = console.error;
      console.error = (...args: unknown[]) => errors.push(args);
      try {
        await act(async () => {
          hydrateRoot(el, tree, { onRecoverableError: (e) => errors.push(e) });
        });
      } finally {
        console.error = spy;
      }
      expect(errors.map((e) => String(Array.isArray(e) ? e.join(" ") : e).slice(0, 300))).toEqual([]);
      expect(el.textContent).toContain('privacy@podu.dev');
      el.remove();
    }
  });
});
