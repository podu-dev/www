'use client';

import { useEffect } from 'react';
import { activeTocId, revealScrollTop } from '@/lib/toc';

function readingLine(): number {
  const pad = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0;
  return Math.max(pad + 8, window.innerHeight * 0.25);
}

function scroller(el: Element): HTMLElement | null {
  for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) {
    const y = getComputedStyle(p).overflowY;
    if ((y === 'auto' || y === 'scroll') && p.scrollHeight > p.clientHeight) return p;
  }
  return null;
}

function reveal(a: HTMLAnchorElement) {
  const list = scroller(a);
  if (!list) return;
  const box = list.getBoundingClientRect();
  const r = a.getBoundingClientRect();
  const top = revealScrollTop({ top: r.top - box.top, bottom: r.bottom - box.top }, { scrollTop: list.scrollTop, height: list.clientHeight });
  if (top === null) return;
  const still = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? true;
  list.scrollTo({ top, behavior: still ? 'auto' : 'smooth' });
}

function mark(id: string | null) {
  for (const a of document.querySelectorAll<HTMLAnchorElement>('a[data-toc-link]')) {
    if (id && a.getAttribute('href') === `#${id}`) {
      a.setAttribute('aria-current', 'location');
      reveal(a);
    } else a.removeAttribute('aria-current');
  }
}

export function TocHighlight({ ids, endId }: { ids: readonly string[]; endId?: string }) {
  const key = ids.join(' ');
  useEffect(() => {
    const headings = key
      .split(' ')
      .map((id) => document.getElementById(id))
      .filter((el): el is HTMLElement => el !== null);
    if (headings.length === 0 || typeof IntersectionObserver === 'undefined') return;
    const end = endId ? document.getElementById(endId) : null;

    const update = () => {
      const tops = headings.map((el) => ({ id: el.id, top: el.getBoundingClientRect().top }));
      const root = document.documentElement;
      const atEnd = window.scrollY > 0 && window.innerHeight + window.scrollY >= root.scrollHeight - 2;
      mark(activeTocId(tops, readingLine(), atEnd));
    };

    const sections = new IntersectionObserver(update, { rootMargin: '0px 0px -75% 0px', threshold: [0, 1] });
    for (const el of headings) sections.observe(el);
    const ends = new IntersectionObserver(update);
    if (end) ends.observe(end);

    const lists = [...document.querySelectorAll<HTMLDetailsElement>('details[data-toc]')];
    const close = (e: Event) => {
      if ((e.target as Element).closest('a[data-toc-link]')) (e.currentTarget as HTMLDetailsElement).open = false;
    };
    for (const d of lists) d.addEventListener('click', close);
    const back = (e: FocusEvent) => {
      const to = e.relatedTarget instanceof Element ? e.relatedTarget : null;
      if (!(e.target instanceof Element) || !e.target.closest('a[data-toc-link]') || to?.closest('a[data-toc-link]')) return;
      for (const a of document.querySelectorAll<HTMLAnchorElement>('a[data-toc-link][aria-current]')) reveal(a);
    };
    document.addEventListener('focusout', back);

    update();
    return () => {
      sections.disconnect();
      ends.disconnect();
      for (const d of lists) d.removeEventListener('click', close);
      document.removeEventListener('focusout', back);
      mark(null);
    };
  }, [key, endId]);
  return null;
}
