import { describe, expect, it } from 'vitest';
import { isCurrentSection } from '@/lib/nav-current';

describe('isCurrentSection', () => {
  it('marks a section on its own page and on the pages under it', () => {
    expect(isCurrentSection('/guides', '/guides')).toBe(true);
    expect(isCurrentSection('/guides', '/guides/vercel')).toBe(true);
    expect(isCurrentSection('/guides', '/guides/https/')).toBe(true);
    expect(isCurrentSection('/lookup', '/lookup')).toBe(true);
    expect(isCurrentSection('/rules', '/rules/')).toBe(true);
  });

  it('does not mark a section on a page that only shares its prefix', () => {
    expect(isCurrentSection('/rules', '/rulesets')).toBe(false);
    expect(isCurrentSection('/guides', '/faq')).toBe(false);
    expect(isCurrentSection('/rules', '/acceptable-use')).toBe(false);
  });

  it('never marks anchors, the home page or other sites', () => {
    expect(isCurrentSection('/#how', '/')).toBe(false);
    expect(isCurrentSection('/', '/')).toBe(false);
    expect(isCurrentSection('https://dash.podu.dev/pods', '/pods')).toBe(false);
    expect(isCurrentSection('/guides', null)).toBe(false);
  });
});
