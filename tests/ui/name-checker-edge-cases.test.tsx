import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { NameChecker } from '@/app/_home/name-checker';

const reply = (body: unknown, status = 200) =>
  Promise.resolve(new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } }));

let fetchMock: ReturnType<typeof vi.fn>;
beforeEach(() => {
  fetchMock = vi.fn();
  vi.stubGlobal('fetch', fetchMock);
});
afterEach(() => vi.unstubAllGlobals());

const input = () => screen.getByLabelText('Check if a name is free') as HTMLInputElement;

describe('NameChecker (edge cases)', () => {
  it('renders the API message as text, never as markup', async () => {
    const evil = '<img src=x onerror="window.__pwned=1">Nope';
    fetchMock.mockReturnValue(reply({ status: 'reserved', message: evil }));
    const { container } = render(<NameChecker />);
    fireEvent.change(input(), { target: { value: 'admin' } });
    fireEvent.click(screen.getByRole('button', { name: 'Check' }));
    expect(await screen.findByText(evil, { exact: false })).toBeInTheDocument();
    expect(container.querySelector('img')).toBeNull();
  });

  it('Try again keeps keyboard focus in the checker instead of dropping it to the page', async () => {
    fetchMock.mockRejectedValueOnce(new TypeError('Failed to fetch')).mockReturnValueOnce(new Promise(() => {}));
    render(<NameChecker />);
    fireEvent.change(input(), { target: { value: 'alice' } });
    fireEvent.click(screen.getByRole('button', { name: 'Check' }));
    const retry = await screen.findByRole('button', { name: 'Try again' });
    retry.focus();
    expect(document.activeElement).toBe(retry);
    fireEvent.click(retry);
    await screen.findByText(/Checking/);
    expect(document.activeElement).not.toBe(document.body);
  });
});
