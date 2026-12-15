import { GUIDES, POLICIES } from '@/content';
import { DIY_PATHS } from '@/content-www/https-diy';
import { OTHER_CA_PATHS } from '@/content-www/https-other-cas';

/** Every public page of the static site, in sitemap order. Lookup results (`?name=`) are never indexed. */
export function sitePaths(): string[] {
  return [
    '/',
    '/guides',
    '/guides/https',
    ...DIY_PATHS,
    ...OTHER_CA_PATHS,
    ...GUIDES.guides.map((g) => g.path),
    '/faq',
    '/rules',
    '/lookup',
    ...POLICIES.policies.map((p) => p.path),
    '/transparency',
    '/compare',
    '/compare/is-a-dev',
    '/compare/duckdns',
    '/compare/freedns',
  ];
}
