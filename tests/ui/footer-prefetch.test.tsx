import { describe, expect, it, vi } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import type { ReactNode } from 'react';

// next/link stand-in that shows the prefetch setting each link was given.
vi.mock('next/link', () => ({
  default: ({ href, prefetch, children, ...rest }: { href: string; prefetch?: boolean | null; children: ReactNode }) => (
    <a href={href} data-prefetch={prefetch === undefined ? 'auto' : String(prefetch)} {...rest}>
      {children}
    </a>
  ),
}));

const { SiteFooter } = await import('@/components/site-footer');
const { SmartLink } = await import('@/components/smart-link');
const { SITE } = await import('@/content');

describe('footer links and prefetch (performance: the footer is in view at once on short pages)', () => {
  it("the footer's links to this site's pages are not prefetched", () => {
    render(<SiteFooter />);
    const nav = within(screen.getByRole('contentinfo')).getByRole('navigation', { name: SITE.chrome.footerNav });
    const internal = within(nav)
      .getAllByRole('link')
      .filter((a) => a.getAttribute('href')!.startsWith('/'));
    // All ten but Report abuse, which opens the dashboard.
    expect(internal).toHaveLength(9);
    for (const a of internal) expect(a).toHaveAttribute('data-prefetch', 'false');
  });

  it('other site links keep the default prefetch', () => {
    render(<SmartLink href="/faq">FAQ</SmartLink>);
    expect(screen.getByRole('link', { name: 'FAQ' })).toHaveAttribute('data-prefetch', 'auto');
  });
});
