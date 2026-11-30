import { describe, expect, it } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import AbusePage from '@/app/abuse/page';

describe('Abuse page report box', () => {
  it('links to the report form on the dashboard with the exported label, and keeps the email alternative', () => {
    render(<AbusePage />);
    const box = document.getElementById('report') as HTMLElement;
    expect(within(box).getByRole('heading', { level: 2 })).toHaveTextContent('Report a pod');
    expect(within(box).getByRole('link', { name: /Open the report form/ })).toHaveAttribute('href', 'https://dash.podu.dev/report');
    expect(box).toHaveTextContent('abuse@podu.dev');
    expect(screen.queryByRole('form')).toBeNull();
  });

  it('the email alternative is a mail link in body type, like every other podu.dev address', () => {
    render(<AbusePage />);
    const box = document.getElementById('report') as HTMLElement;
    const mail = within(box).getByRole('link', { name: 'abuse@podu.dev' });
    expect(mail).toHaveAttribute('href', 'mailto:abuse@podu.dev');
    expect(mail.closest('[class*="altEmail"]')).toBeNull();
  });

  it('every podu.dev address in the summary is a mail link', () => {
    render(<AbusePage />);
    const head = document.querySelector('header') as HTMLElement;
    for (const m of head.textContent!.match(/[a-z]+@podu\.dev/g) ?? []) {
      expect(within(head).getByRole('link', { name: m })).toHaveAttribute('href', `mailto:${m}`);
    }
  });
});
