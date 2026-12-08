import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { SITE } from '@/content';

describe('early access on www', () => {
  it('the content carries the early-access note and no pre-launch fields', () => {
    expect(SITE.earlyAccessNote).toBe('Early access: up to 2 pods each until 9 February 2027, then 15.');
    expect(Object.keys(SITE).filter((k) => k.startsWith('prelaunch'))).toEqual([]);
  });
  it('the home hero shows the note', () => {
    const page = readFileSync('src/app/page.tsx', 'utf8');
    expect(page).toContain('SITE.earlyAccessNote');
  });
});
