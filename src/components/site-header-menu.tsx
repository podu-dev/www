'use client';

import { useEffect, useId, useRef, useState, type FocusEvent } from 'react';
import { usePathname } from 'next/navigation';
import { NavLinks, type NavItem } from './site-nav';
import styles from './site-header.module.css';

/** Matches the CSS breakpoint where the menu button gives way to the inline nav. */
const WIDE = '(min-width: 900px)';

/** Where the overlay starts: the bottom of the header (the launch band above it may still be on screen). */
function headerBottom(from: HTMLElement | null): number | undefined {
  const header = from?.closest('header');
  return header ? Math.max(0, Math.round(header.getBoundingClientRect().bottom)) : undefined;
}

/**
 * The phone and tablet menu (below 900px): a button that opens the header's links as an overlay under the header.
 * Escape closes it and returns focus to the button; following any link in the header (even to the same page), going
 * Back or Forward, widening the window or
 * moving focus out of the header closes it too. The page behind doesn't scroll while it is open.
 */
export function SiteHeaderMenu({ links, labels }: { links: NavItem[]; labels: { menu: string; nav: string } }) {
  const [open, setOpen] = useState(false);
  const [top, setTop] = useState<number>();
  const btn = useRef<HTMLButtonElement>(null);
  const panelId = useId();

  // Close on any route change (adjusting state during render, as React recommends over an effect).
  const pathname = usePathname();
  const [lastPath, setLastPath] = useState(pathname);
  if (pathname !== lastPath) {
    setLastPath(pathname);
    setOpen(false);
  }

  useEffect(() => {
    if (!open) return;
    const root = document.documentElement;
    root.setAttribute('data-menu-open', '');
    const close = () => setOpen(false);
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      setOpen(false);
      btn.current?.focus();
    };
    // Any link in the header (wordmark, claim, menu links) closes it, even one to the page already shown, where the
    // path doesn't change.
    const header = btn.current?.closest('header');
    const onHeaderClick = (e: MouseEvent) => {
      if (e.target instanceof Element && e.target.closest('a')) close();
    };
    const onResize = () => setTop(headerBottom(btn.current));
    const mq = typeof window.matchMedia === 'function' ? window.matchMedia(WIDE) : null;
    const onWide = (e: { matches: boolean }) => {
      if (e.matches) close();
    };
    document.addEventListener('keydown', onKey);
    header?.addEventListener('click', onHeaderClick);
    window.addEventListener('popstate', close);
    window.addEventListener('resize', onResize);
    mq?.addEventListener('change', onWide);
    return () => {
      root.removeAttribute('data-menu-open');
      document.removeEventListener('keydown', onKey);
      header?.removeEventListener('click', onHeaderClick);
      window.removeEventListener('popstate', close);
      window.removeEventListener('resize', onResize);
      mq?.removeEventListener('change', onWide);
    };
  }, [open]);

  const toggle = () => {
    if (!open) setTop(headerBottom(btn.current));
    setOpen(!open);
  };

  // Tabbing out of the header (past the last link) closes the overlay, so focus never sits on a hidden page.
  const onBlur = (e: FocusEvent<HTMLDivElement>) => {
    const next = e.relatedTarget;
    if (!(next instanceof Node)) return;
    const boundary = btn.current?.closest('header') ?? e.currentTarget;
    if (!boundary.contains(next)) setOpen(false);
  };

  return (
    <div className={styles.menu} onBlur={onBlur}>
      <button
        ref={btn}
        type="button"
        className={styles.menuBtn}
        aria-label={labels.menu}
        aria-expanded={open}
        aria-controls={panelId}
        onClick={toggle}
      >
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          {open ? <path d="M6 6l12 12M18 6L6 18" /> : <path d="M4 7h16M4 12h16M4 17h16" />}
        </svg>
      </button>
      <nav id={panelId} aria-label={labels.nav} className={styles.panel} hidden={!open} style={top === undefined ? undefined : { top }}>
        <div className={styles.panelLinks}>
          <NavLinks links={links} onFollow={() => setOpen(false)} />
        </div>
      </nav>
    </div>
  );
}
