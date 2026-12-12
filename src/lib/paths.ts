import { GUIDES, POLICIES } from '@/content';

export function sitePaths(): string[] {
  return [
    '/',
    '/guides',
    '/guides/https',
    ...GUIDES.guides.map((g) => g.path),
    '/faq',
    '/rules',
    '/lookup',
    ...POLICIES.policies.map((p) => p.path),
    '/transparency',
    '/compare',
  ];
}
