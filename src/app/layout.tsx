import type { Metadata, Viewport } from 'next';
import { display, body, mono } from './fonts';
import { SiteHeader } from '@/components/site-header';
import { SiteFooter } from '@/components/site-footer';
import { Announcements } from '@/components/announcement';
import { SkipLink } from '@/components/skip-link';
import { SITE } from '@/content';
import { pageMetadata } from '@/lib/seo';
import './font-fallbacks.css';
import './globals.css';

export const metadata: Metadata = {
  metadataBase: new URL(SITE.origin),
  title: { default: SITE.title, template: `%s · ${SITE.name}` },
  description: SITE.description,
  ...pageMetadata({ path: '/' }),
};

export const viewport: Viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#F6F8F4' },
    { media: '(prefers-color-scheme: dark)', color: '#0C1511' },
  ],
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${display.variable} ${body.variable} ${mono.variable}`}>
      <body>
        <SkipLink />
        <Announcements />
        <SiteHeader />
        <main id="main" tabIndex={-1}>{children}</main>
        <SiteFooter />
      </body>
    </html>
  );
}
