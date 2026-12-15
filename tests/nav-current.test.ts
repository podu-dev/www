import { describe, expect, it } from 'vitest';
import { currentSection, isCurrentSection } from '@/lib/nav-current';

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

describe('currentSection', () => {
  const links = ['/#how', '/guides', '/guides/https', '/lookup', '/rules', 'https://dash.podu.dev/signin'];

  it('marks only the most specific matching link', () => {
    expect(currentSection(links, '/guides/https/dns-check')).toBe('/guides/https');
    expect(currentSection(links, '/guides/https')).toBe('/guides/https');
    expect(currentSection(links, '/guides/https/')).toBe('/guides/https');
    expect(currentSection(links, '/guides/vercel')).toBe('/guides');
    expect(currentSection(links, '/guides')).toBe('/guides');
    expect(currentSection(links, '/rules')).toBe('/rules');
  });

  it('does not depend on the order of the links', () => {
    expect(currentSection([...links].reverse(), '/guides/https/manage')).toBe('/guides/https');
  });

  it('marks nothing where no link matches', () => {
    expect(currentSection(links, '/')).toBeNull();
    expect(currentSection(links, '/faq')).toBeNull();
    expect(currentSection(links, '/guides-old')).toBeNull();
    expect(currentSection(links, null)).toBeNull();
  });
});
