import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { LookupClient } from '@/app/lookup/lookup-client';
import { LOOKUP } from '@/content';

vi.mock('next/navigation', () => ({ useRouter: () => ({ push: vi.fn() }) }));

beforeEach(() => {
  vi.stubGlobal(
    'fetch',
    vi.fn(() =>
      Promise.resolve(
        new Response(
          JSON.stringify({
            name: 'alice',
            pod: {
              name: 'alice',
              owner: 'alice-gh',
              status: 'live',
              records: {},
              claimedAt: '2026-11-15T10:00:00.000Z',
              lastScan: { at: 'not a date', clean: true },
              history: [],
              verification: [],
            },
          }),
          { status: 200 },
        ),
      ),
    ),
  );
});

afterEach(() => {
  vi.unstubAllGlobals();
  document.head.querySelectorAll('meta[name="robots"]').forEach((m) => m.remove());
});

it('a pod with an unreadable date shows the unreachable answer instead of crashing the page', async () => {
  render(<LookupClient raw="alice" />);
  expect(await screen.findByRole('alert')).toHaveTextContent(LOOKUP.result.unreachable.title);
});
