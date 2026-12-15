import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { OnThisPage } from '@/components/on-this-page';
import { TocHighlight } from '@/components/toc-highlight';

const ITEMS = [
  { id: 'one', title: 'First part' },
  { id: 'two', title: 'Second part' },
  { id: 'three', title: 'Last part' },
];

/** A controllable IntersectionObserver: tests fire every observer's callback by hand. */
const observers: { cb: IntersectionObserverCallback; els: Element[] }[] = [];
class FakeIO {
  els: Element[] = [];
  constructor(public cb: IntersectionObserverCallback) {
    observers.push(this);
  }
  observe(el: Element) {
    this.els.push(el);
  }
  disconnect() {}
  unobserve() {}
  takeRecords() {
    return [];
  }
}
function fire(isIntersecting = false) {
  act(() => {
    for (const o of observers) o.cb(o.els.map((target) => ({ target, isIntersecting }) as IntersectionObserverEntry), o as unknown as IntersectionObserver);
  });
}

function setTops(tops: Record<string, number>) {
  for (const [id, top] of Object.entries(tops)) {
    const el = document.getElementById(id)!;
    el.getBoundingClientRect = () => ({ top, bottom: top + 30, left: 0, right: 0, width: 0, height: 30, x: 0, y: top, toJSON: () => ({}) });
  }
}

function Page() {
  return (
    <>
      <OnThisPage title="On this page" items={ITEMS} variant="disclosure" />
      <OnThisPage title="On this page" items={ITEMS} variant="sidebar" />
      {ITEMS.map((i) => (
        <h2 key={i.id} id={i.id}>
          {i.title}
        </h2>
      ))}
      <div id="end" />
      <TocHighlight ids={ITEMS.map((i) => i.id)} endId="end" />
    </>
  );
}

beforeEach(() => {
  observers.length = 0;
  vi.stubGlobal('IntersectionObserver', FakeIO);
  Object.defineProperty(window, 'innerHeight', { value: 800, configurable: true });
});
afterEach(() => {
  vi.unstubAllGlobals();
  Object.defineProperty(window, 'scrollY', { value: 0, configurable: true });
});

describe('OnThisPage', () => {
  it('renders the sections as in-page links, in order, with nothing marked before the script runs', () => {
    render(<OnThisPage title="On this page" items={ITEMS} variant="sidebar" />);
    const nav = screen.getByRole('navigation', { name: 'On this page' });
    const links = within(nav).getAllByRole('link');
    expect(links.map((a) => [a.textContent, a.getAttribute('href')])).toEqual([
      ['First part', '#one'],
      ['Second part', '#two'],
      ['Last part', '#three'],
    ]);
    expect(within(nav).getByRole('list').tagName).toBe('OL');
    expect(links.some((a) => a.hasAttribute('aria-current'))).toBe(false);
  });

  it('the phone variant is a closed native disclosure, readable without JavaScript', () => {
    const { container } = render(<OnThisPage title="On this page" items={ITEMS} variant="disclosure" />);
    const details = container.querySelector('details')!;
    expect(details.open).toBe(false);
    expect(details.querySelector('summary')).toHaveTextContent('On this page');
    expect(details.querySelectorAll('a[href^="#"]')).toHaveLength(3);
  });
});

describe('TocHighlight', () => {
  const current = () => [...document.querySelectorAll('a[aria-current="location"]')].map((a) => a.getAttribute('href'));

  it('marks the first section at the top of the page, in both lists', () => {
    render(<Page />);
    setTops({ one: 300, two: 900, three: 1500 });
    fire();
    expect(current()).toEqual(['#one', '#one']);
  });

  it('follows the last heading that passed the reading line', () => {
    render(<Page />);
    setTops({ one: -600, two: 150, three: 700 });
    fire();
    expect(current()).toEqual(['#two', '#two']);
  });

  it('marks the last section once the page is scrolled to the very bottom', () => {
    render(<Page />);
    Object.defineProperty(window, 'scrollY', { value: 900, configurable: true });
    Object.defineProperty(document.documentElement, 'scrollHeight', { value: 1700, configurable: true });
    setTops({ one: -900, two: -100, three: 500 });
    fire(true);
    expect(current()).toEqual(['#three', '#three']);
  });

  it('does not jump to the last section just because the end is near', () => {
    render(<Page />);
    Object.defineProperty(window, 'scrollY', { value: 600, configurable: true });
    Object.defineProperty(document.documentElement, 'scrollHeight', { value: 1700, configurable: true });
    setTops({ one: -900, two: 100, three: 500 });
    fire(true);
    expect(current()).toEqual(['#two', '#two']);
  });

  it('scrolls a side column that scrolls on its own to show the current link, never the page', () => {
    const { container } = render(
      <div style={{ overflowY: 'auto' }} data-testid="col">
        <Page />
      </div>,
    );
    const col = container.firstElementChild as HTMLElement;
    Object.defineProperty(col, 'scrollHeight', { value: 900, configurable: true });
    Object.defineProperty(col, 'clientHeight', { value: 300, configurable: true });
    col.getBoundingClientRect = () => ({ top: 100, bottom: 400, left: 0, right: 0, width: 0, height: 300, x: 0, y: 100, toJSON: () => ({}) });
    const colScroll = vi.fn();
    col.scrollTo = colScroll as unknown as typeof col.scrollTo;
    const pageScroll = vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
    for (const a of col.querySelectorAll<HTMLAnchorElement>('a[href="#three"]')) {
      a.getBoundingClientRect = () => ({ top: 600, bottom: 644, left: 0, right: 0, width: 0, height: 44, x: 0, y: 600, toJSON: () => ({}) });
    }
    setTops({ one: 300, two: 900, three: 1500 });
    fire();
    expect(current()).toEqual(['#one', '#one']);
    setTops({ one: -900, two: -400, three: 100 });
    fire();
    expect(current()).toEqual(['#three', '#three']);
    expect(colScroll).toHaveBeenCalledWith({ top: 252, behavior: expect.any(String) });
    expect(pageScroll).not.toHaveBeenCalled();

    // Tabbing out of the list after the column was scrolled away brings the current link back into view.
    colScroll.mockClear();
    const side = col.querySelector<HTMLAnchorElement>('nav:not(:has(details)) a[href="#three"]')!;
    side.focus();
    side.blur();
    expect(colScroll).toHaveBeenCalledWith({ top: 252, behavior: expect.any(String) });
    expect(pageScroll).not.toHaveBeenCalled();
    pageScroll.mockRestore();
  });

  it('closes the phone list when one of its links is chosen', () => {
    const { container } = render(<Page />);
    const details = container.querySelector('details')!;
    details.open = true;
    fireEvent.click(within(details).getByRole('link', { name: 'Second part' }));
    expect(details.open).toBe(false);
  });

  it('does nothing without IntersectionObserver', () => {
    vi.stubGlobal('IntersectionObserver', undefined);
    render(<Page />);
    expect(current()).toEqual([]);
  });
});
