import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { renderToStaticMarkup } from 'react-dom/server';
import FaqPage from '@/app/faq/page';
import { FAQ } from '@/content';
import { fillQuery } from '@/lib/faq-filter';

const scrolled: string[] = [];
beforeEach(() => {
  scrolled.length = 0;
  Element.prototype.scrollIntoView = function (this: Element) {
    scrolled.push(this.id);
  };
});
afterEach(() => {
  window.history.replaceState(null, '', '/');
});

const item = (id: string) => document.getElementById(id) as HTMLDetailsElement;
const group = (topic: string) => document.getElementById(`topic-${topic}`) as HTMLElement;
const topicButton = (name: string) => screen.getByRole('button', { name: new RegExp(`^${name}`) });
const search = () => screen.getByRole('searchbox', { name: FAQ.search.label });
const shownIds = () => FAQ.items.filter((i) => !item(i.id).hidden).map((i) => i.id);

describe('FAQ page without JavaScript (server HTML)', () => {
  const html = renderToStaticMarkup(<FaqPage />);
  const doc = new DOMParser().parseFromString(html, 'text/html');

  it('has every question as a <details> with its id, question and answer in the HTML', () => {
    const details = [...doc.querySelectorAll('details')];
    expect(details.map((d) => d.id).sort()).toEqual(FAQ.items.map((i) => i.id).sort());
    for (const i of FAQ.items) {
      const d = doc.getElementById(i.id)!;
      expect(d.tagName).toBe('DETAILS');
      expect(d.querySelector('summary')!.textContent).toBe(i.q);
      const firstText = i.a[0].map((p) => p.text).join('');
      expect(d.textContent).toContain(firstText);
      expect(d.hasAttribute('hidden')).toBe(false);
    }
  });

  it('shows every answer without JavaScript: a <noscript> style opens the content of each closed question', () => {
    const css = [...doc.querySelectorAll('noscript')].map((n) => n.textContent ?? n.innerHTML).join('');
    expect(css).toContain('details[data-nojs-open]::details-content');
    expect(css).toMatch(/content-visibility:\s*visible/);
    // The plus/cross means nothing when every answer shows: it is hidden then.
    expect(css).toMatch(/details\[data-nojs-open\]\s*>\s*summary\s*>\s*svg\s*\{\s*display:\s*none/);
    const details = [...doc.querySelectorAll('details')];
    expect(details.every((d) => d.hasAttribute('data-nojs-open'))).toBe(true);
    // With JavaScript nothing changes: the answers start closed.
    expect(details.some((d) => d.hasAttribute('open'))).toBe(false);
  });

  it('hides the search field and the topics without JavaScript (the same <noscript> style), the list then spans the page', () => {
    const css = [...doc.querySelectorAll('noscript')].map((n) => n.textContent ?? n.innerHTML).join('');
    expect(css).toMatch(/\[data-nojs-hide\]\s*\{\s*display:\s*none/);
    expect(css).toMatch(/\[data-nojs-span\]\s*\{\s*grid-column:\s*1\s*\/\s*-1/);
    expect(doc.querySelector('[role="search"]')!.hasAttribute('data-nojs-hide')).toBe(true);
    expect(doc.querySelector(`nav[aria-label="${FAQ.topicsLabel}"]`)!.parentElement!.hasAttribute('data-nojs-hide')).toBe(true);
    expect(doc.getElementById('faq-questions')!.parentElement!.hasAttribute('data-nojs-span')).toBe(true);
    // Only these: no question, answer or heading is hidden.
    expect(doc.querySelectorAll('[data-nojs-hide]')).toHaveLength(2);
  });

  it('groups the questions under one h2 per topic, in topic order', () => {
    const titles = [...doc.querySelectorAll('h2')].map((h) => h.textContent);
    expect(titles).toEqual(FAQ.topics.map((t) => t.title));
    for (const t of FAQ.topics) {
      const ids = [...doc.getElementById(`topic-${t.id}`)!.querySelectorAll('details')].map((d) => d.id);
      expect(ids).toEqual(FAQ.items.filter((i) => i.topic === t.id).map((i) => i.id));
    }
  });

  it('keeps the search field\'s place but hides and disables it until the script runs', () => {
    const box = doc.querySelector('[role="search"]')!;
    expect(box.hasAttribute('data-pending')).toBe(true);
    expect(box.querySelector('input')!.hasAttribute('disabled')).toBe(true);
    expect(doc.getElementById('faq-questions')!.hasAttribute('data-pending')).toBe(true);
  });

  it('the topics are plain links to each group until the script runs', () => {
    const nav = doc.querySelector(`nav[aria-label="${FAQ.topicsLabel}"]`)!;
    const hrefs = [...nav.querySelectorAll('a')].map((a) => a.getAttribute('href'));
    expect(hrefs).toEqual(['#faq-questions', ...FAQ.topics.map((t) => `#topic-${t.id}`)]);
    expect(nav.querySelectorAll('button')).toHaveLength(0);
  });

  it('keeps the FAQPage JSON-LD exactly as the content gives it', () => {
    const script = doc.querySelector('script[type="application/ld+json"]')!;
    expect(JSON.parse(script.textContent!)).toEqual(FAQ.jsonLd);
    expect(script.textContent).not.toContain('<');
  });
});

describe('FAQ page with JavaScript', () => {
  it('has one h1, the search field and the topic buttons with All questions first and pressed', () => {
    render(<FaqPage />);
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
    expect(search()).toHaveAttribute('placeholder', FAQ.search.placeholder);
    const buttons = within(screen.getByRole('group', { name: FAQ.topicsLabel })).getAllByRole('button');
    expect(buttons.map((b) => b.getAttribute('aria-pressed'))).toEqual(['true', ...FAQ.topics.map(() => 'false')]);
    expect(buttons[0]).toHaveTextContent(FAQ.allTopics);
  });

  it('a topic shows only its group and is the one pressed', () => {
    render(<FaqPage />);
    const email = FAQ.topics.find((t) => t.id === 'email')!;
    fireEvent.click(topicButton(email.title));
    expect(topicButton(email.title)).toHaveAttribute('aria-pressed', 'true');
    expect(topicButton(FAQ.allTopics)).toHaveAttribute('aria-pressed', 'false');
    for (const t of FAQ.topics) expect(group(t.id).hidden).toBe(t.id !== 'email');
    fireEvent.click(topicButton(FAQ.allTopics));
    for (const t of FAQ.topics) expect(group(t.id).hidden).toBe(false);
  });

  it('search keeps and opens the matches, hides empty groups, and closes them again when cleared', () => {
    render(<FaqPage />);
    fireEvent.change(search(), { target: { value: 'NAMESERVERS' } });
    const ids = shownIds();
    expect(ids).toContain('nameservers');
    for (const id of ids) expect(item(id).open).toBe(true);
    expect(group('https').hidden).toBe(true);
    fireEvent.change(search(), { target: { value: '' } });
    expect(shownIds()).toHaveLength(FAQ.items.length);
    expect(FAQ.items.every((i) => !item(i.id).open)).toBe(true);
  });

  it('shows the no-match line with the query filled in and the support link', () => {
    render(<FaqPage />);
    fireEvent.change(search(), { target: { value: 'zzqx' } });
    const none = screen.getByText((_, el) => el?.tagName === 'P' && !!el.textContent?.startsWith(fillQuery(FAQ.noMatch.before, 'zzqx')));
    expect(within(none).getByRole('link', { name: FAQ.noMatch.link.text })).toHaveAttribute('href', FAQ.noMatch.link.href);
    expect(none.textContent).not.toContain('{query}');
    expect(shownIds()).toEqual([]);
  });

  it('announces no match once, politely, half a second after typing stops, and not again while still typing', () => {
    vi.useFakeTimers();
    try {
      render(<FaqPage />);
      const live = document.querySelector('[aria-live="polite"]') as HTMLElement;
      const watch = new MutationObserver(() => {});
      watch.observe(live, { childList: true, subtree: true, characterData: true });
      for (const value of ['z', 'zz', 'zzq', 'zzqx']) {
        fireEvent.change(search(), { target: { value } });
        act(() => vi.advanceTimersByTime(200));
      }
      expect(live).toBeEmptyDOMElement();
      act(() => vi.advanceTimersByTime(500));
      const said = `${fillQuery(FAQ.noMatch.before, 'zzqx')} ${FAQ.noMatch.link.text}${FAQ.noMatch.after}`;
      expect(live).toHaveTextContent(said);
      watch.takeRecords();
      // Still no match while typing on: the live region doesn't change at all.
      for (const value of ['zzqxw', 'zzqxwv', 'zzqxwvu']) {
        fireEvent.change(search(), { target: { value } });
        act(() => vi.advanceTimersByTime(800));
      }
      expect(watch.takeRecords()).toHaveLength(0);
      expect(live).toHaveTextContent(said);
      // Matches again: the region empties.
      fireEvent.change(search(), { target: { value: 'email' } });
      expect(live).toBeEmptyDOMElement();
      watch.disconnect();
    } finally {
      vi.useRealTimers();
    }
  });

  it('a search looks in every topic: starting one sets the topic back to All questions', () => {
    render(<FaqPage />);
    fireEvent.click(topicButton(FAQ.topics.find((t) => t.id === 'email')!.title));
    fireEvent.change(search(), { target: { value: 'ssl' } });
    expect(topicButton(FAQ.allTopics)).toHaveAttribute('aria-pressed', 'true');
    expect(item('ssl').hidden).toBe(false);
  });

  it('the topic counts follow the search', () => {
    render(<FaqPage />);
    const https = FAQ.topics.find((t) => t.id === 'https')!;
    fireEvent.change(search(), { target: { value: 'certificate' } });
    const shown = shownIds();
    expect(topicButton(FAQ.allTopics)).toHaveTextContent(new RegExp(`${shown.length}$`));
    const inHttps = shown.filter((id) => FAQ.items.find((i) => i.id === id)!.topic === 'https').length;
    expect(topicButton(https.title)).toHaveTextContent(new RegExp(`${inHttps}$`));
    fireEvent.change(search(), { target: { value: '' } });
    expect(topicButton(FAQ.allTopics)).toHaveTextContent(new RegExp(`${FAQ.items.length}$`));
  });

  it('shows and enables the search field once the script runs', () => {
    render(<FaqPage />);
    expect(search()).toBeEnabled();
    expect(screen.getByRole('search')).not.toHaveAttribute('data-pending');
    expect(document.getElementById('faq-questions')).not.toHaveAttribute('data-pending');
  });

  it('says nothing in the live region while there are matches', () => {
    render(<FaqPage />);
    fireEvent.change(search(), { target: { value: 'email' } });
    expect(document.querySelector('[aria-live="polite"]')).toBeEmptyDOMElement();
  });

  it('a deep link opens that answer and scrolls to it', () => {
    window.history.replaceState(null, '', '/faq#refused');
    render(<FaqPage />);
    expect(item('refused').open).toBe(true);
    expect(scrolled).toContain('refused');
  });

  it('a hash change opens the answer, clearing a filter that hides it', () => {
    render(<FaqPage />);
    fireEvent.click(topicButton(FAQ.topics.find((t) => t.id === 'email')!.title));
    expect(item('ssl').hidden).toBe(true);
    act(() => {
      window.history.replaceState(null, '', '/faq#ssl');
      window.dispatchEvent(new HashChangeEvent('hashchange'));
    });
    expect(item('ssl').hidden).toBe(false);
    expect(item('ssl').open).toBe(true);
    expect(topicButton(FAQ.allTopics)).toHaveAttribute('aria-pressed', 'true');
    expect(scrolled).toContain('ssl');
  });

  it('a deep link during a search clears it, closes what the search opened and opens only the target', () => {
    render(<FaqPage />);
    fireEvent.change(search(), { target: { value: 'delete' } });
    expect(item('delete').open).toBe(true);
    fireEvent.change(search(), { target: { value: 'zzqx' } });
    act(() => {
      window.history.replaceState(null, '', '/faq#delete-account');
      window.dispatchEvent(new HashChangeEvent('hashchange'));
    });
    expect(search()).toHaveValue('');
    expect(shownIds()).toHaveLength(FAQ.items.length);
    expect(FAQ.items.filter((i) => item(i.id).open).map((i) => i.id)).toEqual(['delete-account']);
  });

  it('answers have no "link to this answer" link, but keep their id for deep links', () => {
    render(<FaqPage />);
    for (const i of FAQ.items) {
      expect(within(item(i.id)).queryByRole('link', { name: FAQ.linkToAnswer })).toBeNull();
      expect(item(i.id)).toHaveAttribute('id', i.id);
    }
  });

  it('has no eyebrows or arrows', () => {
    const { container } = render(<FaqPage />);
    expect(container.textContent).not.toMatch(/[→←]/);
    expect(container.innerHTML).not.toMatch(/eyebrow/i);
  });
});

vi.mock('next/navigation', () => ({ usePathname: () => '/faq' }));
