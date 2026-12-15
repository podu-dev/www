import type { MetadataRoute } from 'next';
import { SITE } from '@/content';

export const dynamic = 'force-static';

/** Everything on www is public; the dashboard lives on its own host with its own robots.txt. */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: '*', allow: '/' },
    sitemap: `${SITE.origin}/sitemap.xml`,
  };
}
