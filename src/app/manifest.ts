import type { MetadataRoute } from 'next';
import { SITE } from '@/content';

export const dynamic = 'force-static';

const PAPER_LIGHT = '#F6F8F4';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: SITE.name,
    short_name: SITE.name,
    description: SITE.description,
    start_url: '/',
    display: 'browser',
    background_color: PAPER_LIGHT,
    theme_color: PAPER_LIGHT,
    icons: [
      { src: '/icon.svg', type: 'image/svg+xml', sizes: 'any' },
      { src: '/icon.png', type: 'image/png', sizes: '192x192' },
      { src: '/apple-icon.png', type: 'image/png', sizes: '180x180' },
    ],
  };
}
