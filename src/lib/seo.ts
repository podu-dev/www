import type { Metadata } from 'next';
import { SITE } from '@/content';

type PageMeta = { path: string; title?: string; description?: string };

export function pageMetadata({ path, title, description }: PageMeta): Metadata {
  const shareTitle = title ? `${title} · ${SITE.name}` : SITE.title;
  const { url, width, height, alt } = SITE.ogImage;
  return {
    ...(title ? { title } : {}),
    ...(description ? { description } : {}),
    alternates: { canonical: path },
    openGraph: {
      type: 'website',
      siteName: SITE.name,
      locale: SITE.locale,
      title: shareTitle,
      description: description ?? SITE.shareDescription,
      url: path,
      images: [{ url, width, height, alt }],
    },
    twitter: {
      card: 'summary_large_image',
      title: shareTitle,
      description: description ?? SITE.twitterDescription,
      images: [{ url, alt }],
    },
  };
}
