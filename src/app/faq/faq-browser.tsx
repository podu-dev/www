'use client';

import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import type { LinkLine } from '@/content/types';
import { NOJS_HIDE, NOJS_SPAN } from '@/components/open-without-js';
import { faqView, fillQuery, hashId, topicCounts, type FaqEntry } from '@/lib/faq-filter';
import s from './faq.module.css';

export const LIST_ID = 'faq-questions';

type Props = {
  intro: ReactNode;
  list: ReactNode;
  more: ReactNode;
  search: { label: string; placeholder: string };
  topicsLabel: string;
  allTopics: string;
  topics: { id: string; title: string; count: number }[];
  total: number;
  noMatch: LinkLine;
};

const useBrowserLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect;

const ANNOUNCE_MS = 500;

const items = (root: HTMLElement) => [...root.querySelectorAll<HTMLDetailsElement>('details[data-faq-item]')];

export function FaqBrowser({ intro, list, more, search, topicsLabel, allTopics, topics, total, noMatch }: Props) {
  const [ready, setReady] = useState(false);
  const [query, setQuery] = useState('');
  const [topic, setTopic] = useState<string | null>(null);
  const [empty, setEmpty] = useState(false);
  const [announce, setAnnounce] = useState('');
  const listRef = useRef<HTMLDivElement>(null);
  const entries = useRef<FaqEntry[]>([]);
  const openBefore = useRef<Set<string> | null>(null);
  const pending = useRef<HTMLDetailsElement | null>(null);
  const searchId = useId();

  useEffect(() => {
    const root = listRef.current;
    const text = (d: HTMLDetailsElement) => [...d.querySelectorAll('summary, p')].map((el) => el.textContent).join(' ');
    if (root) entries.current = items(root).map((d) => ({ id: d.id, topic: d.dataset.topic ?? '', text: text(d) }));
    setReady(true);
  }, []);

  useBrowserLayoutEffect(() => {
    const root = listRef.current;
    if (!root || !ready) return;
    const searching = query.trim() !== '';
    if (searching && !openBefore.current) openBefore.current = new Set(items(root).filter((d) => d.open).map((d) => d.id));
    const view = faqView(entries.current, { query, topic });
    const shown = new Set(view.ids);
    for (const d of items(root)) {
      d.hidden = !shown.has(d.id);
      if (searching && shown.has(d.id)) d.open = true;
    }
    if (!searching && openBefore.current) {
      const before = openBefore.current;
      openBefore.current = null;
      for (const d of items(root)) d.open = before.has(d.id);
    }
    const groups = new Set(view.topics);
    for (const g of root.querySelectorAll<HTMLElement>('[data-faq-group]')) g.hidden = !groups.has(g.dataset.faqGroup ?? '');
    setEmpty(view.empty);

    const target = pending.current;
    if (target && !target.hidden) {
      pending.current = null;
      target.open = true;
      target.scrollIntoView({ block: 'start' });
    }
  }, [ready, query, topic]);

  const openHash = useCallback(() => {
    const id = hashId(window.location.hash);
    const el = id ? document.getElementById(id) : null;
    if (!(el instanceof HTMLDetailsElement) || !el.hasAttribute('data-faq-item')) return;
    if (el.hidden) {
      pending.current = el;
      setQuery('');
      setTopic(null);
      return;
    }
    el.open = true;
    el.scrollIntoView({ block: 'start' });
  }, []);

  useEffect(() => {
    if (!ready) return;
    openHash();
    window.addEventListener('hashchange', openHash);
    return () => window.removeEventListener('hashchange', openHash);
  }, [ready, openHash]);

  useEffect(() => {
    if (!empty) {
      setAnnounce('');
      return;
    }
    if (announce) return;
    const t = setTimeout(() => setAnnounce(`${fillQuery(noMatch.before, query)} ${noMatch.link.text}${noMatch.after}`), ANNOUNCE_MS);
    return () => clearTimeout(t);
  }, [empty, query, announce, noMatch]);

  const onQuery = (value: string) => {
    if (!query.trim() && value.trim()) setTopic(null);
    setQuery(value);
  };

  const searching = ready && query.trim() !== '';
  const counts = searching ? topicCounts(entries.current, query) : null;
  const chips = [
    { id: null, title: allTopics, count: counts ? counts.total : total },
    ...topics.map((t) => ({ ...t, count: counts ? (counts.byTopic[t.id] ?? 0) : t.count })),
  ];

  return (
    <>
      <div className={s.top}>
        <div className={s.intro}>{intro}</div>
        <div role="search" className={s.search} data-pending={ready ? undefined : ''} {...NOJS_HIDE}>
          <label htmlFor={searchId} className="sr-only">
            {search.label}
          </label>
          <svg className={s.searchIcon} width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <circle cx="11" cy="11" r="7" />
            <path d="m20 20-3.5-3.5" />
          </svg>
          <input
            id={searchId}
            type="search"
            className={s.searchInput}
            placeholder={search.placeholder}
            autoComplete="off"
            spellCheck={false}
            enterKeyHint="search"
            disabled={!ready}
            value={query}
            onChange={(e) => onQuery(e.target.value)}
          />
        </div>
      </div>

      <div className={s.body}>
        <div className={s.side} {...NOJS_HIDE}>
          {ready ? (
            <div role="group" aria-label={topicsLabel} className={s.topics}>
              {chips.map((c) => {
                const on = c.id === topic;
                return (
                  <button key={c.id ?? ''} type="button" className={s.topic} aria-pressed={on} onClick={() => setTopic(c.id)}>
                    <span>{c.title}</span>
                    <span className={s.count}>{c.count}</span>
                  </button>
                );
              })}
            </div>
          ) : (
            <nav aria-label={topicsLabel} className={s.topics}>
              {chips.map((c) => (
                <a key={c.id ?? ''} href={c.id ? `#topic-${c.id}` : `#${LIST_ID}`} className={s.topic}>
                  <span>{c.title}</span>
                  <span className={s.count}>{c.count}</span>
                </a>
              ))}
            </nav>
          )}
        </div>

        <div className={s.main} {...NOJS_SPAN}>
          <div id={LIST_ID} ref={listRef} className={s.groups} data-pending={ready ? undefined : ''}>
            {list}
          </div>
          {empty && (
            <p className={s.none}>
              {fillQuery(noMatch.before, query)} <a href={noMatch.link.href}>{noMatch.link.text}</a>
              {noMatch.after}
            </p>
          )}
          <p aria-live="polite" className="sr-only">
            {announce}
          </p>
          {more}
        </div>
      </div>
    </>
  );
}
