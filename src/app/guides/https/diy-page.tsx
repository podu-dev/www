import type { Metadata } from 'next';
import { GUIDES } from '@/content';
import type { Link as LinkData } from '@/content/types';
import { diyPage, DIY_PAGES, type DiyPage, type DiySection } from '@/content-www/https-diy';
import { otherCaPage, OTHER_CA_PAGES, OTHER_CAS_OVERVIEW, type OtherCaPage } from '@/content-www/https-other-cas';
import type { MdParts } from '@/lib/inline-md';
import { guidePager } from '@/lib/guide-pager';
import { pageMetadata } from '@/lib/seo';
import { GuideLayout } from '../guide-layout';
import { PagerNav } from '../pager-nav';
import { DiyRich, DiySectionView } from './diy-blocks';

const P = GUIDES.page;
const I = GUIDES.index;
const H = GUIDES.https;
const HTTPS_CRUMB: LinkData = { href: H.path, text: H.title };

/** What a page under /guides/https carries: the "Do it yourself" pages and the other-CA pages. */
type HttpsPage = {
  slug: string;
  path: string;
  label: string;
  title: string;
  seoTitle: string;
  description: string;
  lede: MdParts;
  sections: DiySection[];
};

/** A page's metadata: canonical at its own path, an article. */
function httpsPageMetadata(page: HttpsPage): Metadata {
  return pageMetadata({ path: page.path, title: page.seoTitle, description: page.description, type: 'article' });
}

/**
 * A page under /guides/https: breadcrumb (guides / the pages above it / this page), title and lede, "On this page",
 * the sections, and previous / next across its own group of pages.
 */
function HttpsGuideView({ page, group, parents }: { page: HttpsPage; group: readonly HttpsPage[]; parents: readonly LinkData[] }) {
  const pager = guidePager(group, page.slug);
  return (
    <GuideLayout
      crumbs={{ index: { href: I.path, text: I.title }, parents, current: page.label }}
      title={page.title}
      lede={<DiyRich parts={page.lede} />}
      toc={{ title: P.onThisPage, items: page.sections.map((x) => ({ id: x.id, title: x.title })) }}
      claim={P.claim}
      pager={<PagerNav previous={pager.previous} next={pager.next} />}
    >
      {page.sections.map((section) => (
        <DiySectionView key={section.id} section={section} />
      ))}
    </GuideLayout>
  );
}

export function diyMetadata(slug: DiyPage['slug']): Metadata {
  return httpsPageMetadata(diyPage(slug));
}

/** One of the four "Do it yourself" pages, under the HTTPS guide. */
export function DiyGuidePage({ slug }: { slug: DiyPage['slug'] }) {
  return <HttpsGuideView page={diyPage(slug)} group={DIY_PAGES} parents={[HTTPS_CRUMB]} />;
}

export function otherCaMetadata(slug: OtherCaPage['slug']): Metadata {
  return httpsPageMetadata(otherCaPage(slug));
}

/** One of the four "Other free CAs" pages: the overview under the HTTPS guide, each CA's page under the overview. */
export function OtherCaGuidePage({ slug }: { slug: OtherCaPage['slug'] }) {
  const parents = slug === 'other-cas' ? [HTTPS_CRUMB] : [HTTPS_CRUMB, OTHER_CAS_OVERVIEW];
  return <HttpsGuideView page={otherCaPage(slug)} group={OTHER_CA_PAGES} parents={parents} />;
}
