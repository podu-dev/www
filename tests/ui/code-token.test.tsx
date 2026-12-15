import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { GuideCode } from '@/app/guides/guide-rich';
import { RecordBlock } from '@/app/guides/record-block';
import { CodeToken } from '@/components/code-token';

const COPY = { idle: 'Copy', done: 'Copied', failed: "Couldn't copy." };
const VALUE = 'd1d4fc829fe7bc7c.vercel-dns-017.com';
const VERIFY = 'vc-domain-verify=alice.podu.dev,abc';

function setClipboard(writeText: ((text: string) => Promise<void>) | undefined) {
  Object.defineProperty(navigator, 'clipboard', { value: writeText ? { writeText } : undefined, configurable: true });
}

/** The last character before every line-break opportunity: no on-screen line may end right after a hyphen. */
function breakSides(el: Element) {
  return [...el.querySelectorAll('wbr')].map((w) => (w.previousSibling?.textContent ?? '').slice(-1));
}

/** The first character after every line-break opportunity. */
function nextStarts(el: Element) {
  return [...el.querySelectorAll('wbr')].map((w) => (w.nextSibling?.textContent ?? '').slice(0, 1));
}

afterEach(() => setClipboard(undefined));

describe('CodeToken', () => {
  it('breaks after "=", keeps each short part whole (no break inside a label or at a hyphen), and leaves the text unchanged', () => {
    const { container } = render(
      <code>
        <CodeToken text={VERIFY} />
      </code>,
    );
    const code = container.querySelector('code') as HTMLElement;
    expect(code.textContent).toBe(VERIFY);
    expect(breakSides(code)).toEqual(['=']);
    const kept = [...code.querySelectorAll('span')].map((s) => s.textContent);
    expect(kept).toEqual(['vc-domain-verify=', 'alice.podu.dev,abc']);
    for (const span of code.querySelectorAll('span')) expect(span).toHaveClass('keep');
  });
});

describe('long inline code in a guide', () => {
  it('a token over 22 characters gets the break points; a short word stays one unbreakable word', () => {
    const { container } = render(
      <p>
        <GuideCode text={`${VALUE} --nginx`} />
      </p>,
    );
    const code = container.querySelector('code') as HTMLElement;
    expect(code.textContent).toBe(`${VALUE} --nginx`);
    // One break, BEFORE the dot: never "…017." then "com" alone.
    expect(code.querySelectorAll('wbr')).toHaveLength(1);
    expect(nextStarts(code)).toEqual(['.']);
    expect(breakSides(code)).not.toContain('-');
    // A long token that fits a full line from 640px is marked to keep together there.
    expect(code.querySelector('span:has(wbr)')?.className).toMatch(/fit/);
  });

  it('a token too long for a line anywhere is never kept together', () => {
    const huge = `${'a'.repeat(30)}.${'b'.repeat(30)}`;
    const { container } = render(<GuideCode text={huge} />);
    const code = container.querySelector('code') as HTMLElement;
    expect(code.textContent).toBe(huge);
    expect(code.querySelector('span')?.className).toBe('');
  });
});

describe('the guide record panel', () => {
  it('shows the value with break points and copies it byte for byte', async () => {
    const writeText = vi.fn(() => Promise.resolve());
    setClipboard(writeText);
    render(
      <RecordBlock
        rows={[
          { name: 'alice.podu.dev', type: 'CNAME', value: VALUE, note: null },
          { name: '_vercel.podu.dev', type: 'TXT', value: VERIFY, note: null },
        ]}
        copy={COPY}
        idPrefix="t"
      />,
    );
    const first = document.getElementById('t-value-1') as HTMLElement;
    expect(first.textContent).toBe(VALUE);
    expect(first.querySelectorAll('wbr').length).toBeGreaterThan(0);
    const buttons = screen.getAllByRole('button', { name: 'Copy' });
    await act(async () => fireEvent.click(buttons[0]));
    await act(async () => fireEvent.click(buttons[1]));
    expect(writeText).toHaveBeenNthCalledWith(1, VALUE);
    expect(writeText).toHaveBeenNthCalledWith(2, VERIFY);
  });
});

describe('a record name in the guide record panel', () => {
  it('breaks only before the pod address, which stays whole with its dot in front', () => {
    const name = '_github-challenge-yourorg.alice.podu.dev';
    const { container } = render(<RecordBlock rows={[{ name, type: 'TXT', value: 'abc123', note: null }]} copy={COPY} idPrefix="n" />);
    const pod = container.querySelector('[data-pod]') as HTMLElement;
    expect(pod.textContent).toBe('alice');
    const whole = pod.parentElement as HTMLElement;
    expect(whole).toHaveClass('keep');
    expect(whole.textContent).toBe('.alice.podu.dev');
    expect(whole.previousSibling?.nodeName).toBe('WBR');
    expect(whole.parentElement?.textContent).toBe(name);
  });

  it('a plain pod address has no break at all', () => {
    const { container } = render(<RecordBlock rows={[{ name: 'alice.podu.dev', type: 'A', value: '203.0.113.10', note: null }]} copy={COPY} idPrefix="m" />);
    const pod = container.querySelector('[data-pod]') as HTMLElement;
    expect(pod.parentElement?.textContent).toBe('alice.podu.dev');
    expect(pod.closest('li')?.querySelectorAll('wbr')).toHaveLength(0);
  });
});
