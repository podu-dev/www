'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';

type Props = { className?: string; labelledBy: string; children: ReactNode };

/**
 * A box that scrolls sideways when its content (a table) is wider than the screen. Only while it really overflows is
 * it a named region in the tab order, so keyboard users can scroll it; otherwise it adds no tab stop. Only
 * attributes change, so nothing moves.
 */
export function ScrollBox({ className, labelledBy, children }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const [overflows, setOverflows] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const check = () => setOverflows(el.scrollWidth > el.clientWidth + 1);
    check();
    if (typeof ResizeObserver === 'undefined') {
      window.addEventListener('resize', check);
      return () => window.removeEventListener('resize', check);
    }
    const ro = new ResizeObserver(check);
    ro.observe(el);
    if (el.firstElementChild) ro.observe(el.firstElementChild);
    return () => ro.disconnect();
  }, []);

  return (
    <div ref={ref} className={className} {...(overflows ? { role: 'region', 'aria-labelledby': labelledBy, tabIndex: 0 } : {})}>
      {children}
    </div>
  );
}
