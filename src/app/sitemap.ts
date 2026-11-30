import type { MetadataRoute } from 'next';
import { SITE } from '@/content';
import { sitePaths } from '@/lib/paths';

export const dynamic = 'force-static';

export default function sitemap(): MetadataRoute.Sitemap {
  return sitePaths().map((path) => ({ url: `${SITE.origin}${path}` }));
}
