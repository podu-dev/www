import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { CopyButton } from '@/components/copy-button';

const FAILED = "Couldn't copy. The value is selected, so you can copy it yourself.";
const LABELS = { idle: 'Copy', done: 'Copied', failed: FAILED };

function setClipboard(writeText: ((text: string) => Promise<void>) | undefined) {
  Object.defineProperty(navigator, 'clipboard', { value: writeText ? { writeText } : undefined, configurable: true });
}

function renderWithValue() {
  return render(
    <div>
      <code id="v1">vc-domain-verify=alice.podu.dev,abc</code>
      <CopyButton value="vc-domain-verify=alice.podu.dev,abc" labels={LABELS} targetId="v1" />
    </div>,
  );
}

beforeEach(() => {
  vi.useFakeTimers({ shouldAdvanceTime: true });
});

afterEach(() => {
  vi.useRealTimers();
  setClipboard(undefined);
  window.getSelection()?.removeAllRanges();
});

describe('CopyButton', () => {
  it('names the button by its visible label and describes it by the value it copies', () => {
    renderWithValue();
    const button = screen.getByRole('button', { name: 'Copy' });
    expect(button).toHaveAttribute('type', 'button');
    expect(button).toHaveAttribute('aria-describedby', 'v1');
    expect(screen.getByRole('status')).toHaveTextContent('');
  });

  it('copies the value, says Copied (and announces it) for about two seconds, then goes back to Copy', async () => {
    const writeText = vi.fn(() => Promise.resolve());
    setClipboard(writeText);
    renderWithValue();
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Copy' }));
    });
    expect(writeText).toHaveBeenCalledWith('vc-domain-verify=alice.podu.dev,abc');
    expect(screen.getByRole('button', { name: 'Copied' })).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent('Copied');
    await act(async () => {
      vi.advanceTimersByTime(1900);
    });
    expect(screen.getByRole('button', { name: 'Copied' })).toBeInTheDocument();
    await act(async () => {
      vi.advanceTimersByTime(200);
    });
    expect(screen.getByRole('button', { name: 'Copy' })).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent('');
  });

  it('when the clipboard refuses: never claims Copied, says it failed, and selects the value so it can be copied by hand', async () => {
    setClipboard(vi.fn(() => Promise.reject(new Error('NotAllowedError'))));
    renderWithValue();
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Copy' }));
    });
    expect(screen.getByRole('button', { name: 'Copy' })).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent(FAILED);
    expect(screen.queryByText('Copied', { selector: '[role=status]' })).toBeNull();
    expect(window.getSelection()?.toString()).toBe('vc-domain-verify=alice.podu.dev,abc');
  });

  it('without a clipboard API at all: the same graceful fallback, no error', async () => {
    setClipboard(undefined);
    renderWithValue();
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Copy' }));
    });
    expect(screen.getByRole('button', { name: 'Copy' })).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent(FAILED);
    expect(window.getSelection()?.toString()).toBe('vc-domain-verify=alice.podu.dev,abc');
  });

  it('a success after a failure replaces the failure message with Copied', async () => {
    const writeText = vi.fn((): Promise<void> => Promise.reject(new Error('NotAllowedError')));
    setClipboard(writeText);
    renderWithValue();
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Copy' }));
    });
    writeText.mockImplementation(() => Promise.resolve());
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Copy' }));
    });
    expect(screen.getByRole('status')).toHaveTextContent('Copied');
    expect(screen.getByRole('status')).not.toHaveTextContent(FAILED);
  });

  it('a second copy restarts the two seconds', async () => {
    setClipboard(vi.fn(() => Promise.resolve()));
    renderWithValue();
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Copy' }));
    });
    await act(async () => {
      vi.advanceTimersByTime(1500);
    });
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Copied' }));
    });
    await act(async () => {
      vi.advanceTimersByTime(1500);
    });
    expect(screen.getByRole('button', { name: 'Copied' })).toBeInTheDocument();
  });

  it('clears its timer when it unmounts while saying Copied', async () => {
    setClipboard(vi.fn(() => Promise.resolve()));
    const { unmount } = renderWithValue();
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Copy' }));
    });
    expect(vi.getTimerCount()).toBe(1);
    unmount();
    expect(vi.getTimerCount()).toBe(0);
  });

  it('compact: same name, description and status; only the look changes (icon-only on phones)', async () => {
    const writeText = vi.fn(() => Promise.resolve());
    setClipboard(writeText);
    render(
      <div>
        <code id="v2">abc</code>
        <CopyButton value="abc" labels={LABELS} targetId="v2" compact />
      </div>,
    );
    const button = screen.getByRole('button', { name: 'Copy' });
    expect(button).toHaveAttribute('aria-describedby', 'v2');
    expect(button).toHaveAttribute('data-compact');
    await act(async () => {
      fireEvent.click(button);
    });
    expect(screen.getByRole('button', { name: 'Copied' })).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent('Copied');
  });
});
