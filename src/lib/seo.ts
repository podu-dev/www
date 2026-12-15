import type { Metadata } from 'next';
import { SITE } from '@/content';

type PageMeta = {
  path: string;
  title?: string;
  description?: string;
  keywords?: string[];
  type?: 'website' | 'article';
};

/** Search phrases people use for what Podu offers. Google ignores the keywords tag; Bing and smaller engines may not. */
export const SITE_KEYWORDS = [
  'free subdomain',
  'free subdomain for developers',
  'free .dev domain',
  'free dev subdomain',
  'podu.dev',
  'custom domain for GitHub Pages',
  'custom domain for Vercel',
  'custom domain for Netlify',
  'free domain name',
  'developer portfolio domain',
];

/**
 * Per-page metadata, as the app's seo.ts: canonical, Open Graph and Twitter card per page, with the share card.
 * Leave `title` out to keep the layout's default (the home page).
 */
export function pageMetadata({
  path,
  title,
  description,
  keywords,
  type = 'website',
}: PageMeta): Metadata {
  const shareTitle = title ? `${title} · ${SITE.name}` : SITE.title;
  const { url, width, height, alt } = SITE.ogImage;
  return {
    ...(title ? { title } : {}),
    ...(description ? { description } : {}),
    keywords: [...(keywords ?? []), ...SITE_KEYWORDS],
    alternates: { canonical: path },
    openGraph: {
      type,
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

/** Guide titles get the main search phrase when it fits in about 60 characters with the site name. */
export function guideSeoTitle(title: string): string {
  const long = `${title}: free .dev subdomain`;
  return long.length + ` · ${SITE.name}`.length <= 62 ? long : title;
}

/** Short guide descriptions get one line about Podu, so search snippets say what the site is. */
export function guideSeoDescription(description: string): string {
  return description.length < 110
    ? `${description} A step-by-step guide for your free podu.dev subdomain.`
    : description;
}

/** JSON for a <script type='application/ld+json'> tag: `<` escaped so no text can close the tag. */
export function jsonLd(data: unknown): string {
  return JSON.stringify(data).replace(/</g, '\\u003c');
}

const abs = (path: string) => `${SITE.origin}${path === '/' ? '/' : path}`;

/** Home page graph: the site, the organisation behind the brand, and the free web app. No personal names. */
export function homeJsonLd() {
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebSite',
        '@id': `${SITE.origin}/#website`,
        url: abs('/'),
        name: SITE.name,
        description: SITE.description,
        inLanguage: 'en',
        publisher: { '@id': `${SITE.origin}/#organization` },
      },
      {
        '@type': 'Organization',
        '@id': `${SITE.origin}/#organization`,
        name: SITE.name,
        url: abs('/'),
        logo: abs('/podu-icon-512.png'),
        sameAs: [SITE.urls.githubOrg, SITE.urls.appRepo],
      },
      {
        '@type': 'WebApplication',
        name: SITE.name,
        url: abs('/'),
        applicationCategory: 'DeveloperApplication',
        operatingSystem: 'Any',
        description: SITE.description,
        isAccessibleForFree: true,
        offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
        publisher: { '@id': `${SITE.origin}/#organization` },
      },
    ],
  };
}

/** A guide: a technical article plus its breadcrumb trail. */
export function guideJsonLd(
  g: { path: string; title: string; description: string },
  index: { path: string; title: string },
) {
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'TechArticle',
        headline: g.title,
        description: g.description,
        url: abs(g.path),
        inLanguage: 'en',
        isAccessibleForFree: true,
        publisher: { '@id': `${SITE.origin}/#organization` },
        mainEntityOfPage: abs(g.path),
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: SITE.name, item: abs('/') },
          {
            '@type': 'ListItem',
            position: 2,
            name: index.title,
            item: abs(index.path),
          },
          {
            '@type': 'ListItem',
            position: 3,
            name: g.title,
            item: abs(g.path),
          },
        ],
      },
    ],
  };
}
