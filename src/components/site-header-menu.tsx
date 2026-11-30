'use client';

import { useEffect, useId, useRef, useState, type FocusEvent } from 'react';
import { usePathname } from 'next/navigation';
import { NavLinks, type NavItem } from './site-nav';
import styles from './site-header.module.css';

const WIDE = '(min-width: 900px)';

function headerBottom(from: HTMLElement | null): number | undefined {
  const header = from?.closest('header');
  return header ? Math.max(0, Math.round(header.getBoundingClientRect().bottom)) : undefined;
}

export function SiteHeaderMenu({ links, labels }: { links: NavItem[]; labels: { menu: string; nav: string } }) {
  const [open, setOpen] = useState(false);
  const [top, setTop] = useState<number>();
  const btn = useRef<HTMLButtonElement>(null);
  const panelId = useId();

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
