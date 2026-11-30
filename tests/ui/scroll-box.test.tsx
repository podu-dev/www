import { render } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ScrollBox } from '@/components/scroll-box';

describe('ScrollBox', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('observes the box and its content, and disconnects its ResizeObserver on unmount', () => {
    const observe = vi.fn();
    const disconnect = vi.fn();
    vi.stubGlobal(
      'ResizeObserver',
      class {
        observe = observe;
        unobserve = vi.fn();
        disconnect = disconnect;
      },
    );
    const { unmount } = render(
      <ScrollBox labelledBy="cap">
        <table />
      </ScrollBox>,
    );
    expect(observe).toHaveBeenCalledTimes(2);
    expect(disconnect).not.toHaveBeenCalled();
    unmount();
    expect(disconnect).toHaveBeenCalledTimes(1);
  });

  it('falls back to the window resize event without ResizeObserver, and removes that listener on unmount', () => {
    vi.stubGlobal('ResizeObserver', undefined);
    const add = vi.spyOn(window, 'addEventListener');
    const remove = vi.spyOn(window, 'removeEventListener');
    const { unmount } = render(
      <ScrollBox labelledBy="cap">
        <table />
      </ScrollBox>,
    );
    const handler = add.mock.calls.find(([type]) => type === 'resize')?.[1];
    expect(handler).toBeTypeOf('function');
    unmount();
    expect(remove).toHaveBeenCalledWith('resize', handler);
  });
});
