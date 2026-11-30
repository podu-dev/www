import { Suspense } from 'react';
import { LOOKUP as L } from '@/content';
import { pageMetadata } from '@/lib/seo';
import { LookupClient } from './lookup-client';
import { LookupFromUrl } from './lookup-from-url';
import s from './lookup.module.css';

export const metadata = pageMetadata({ path: L.path, title: L.title, description: L.description });

export default function LookupPage() {
  return (
    <div className={s.main}>
      <div className={s.intro}>
        <h1 className={s.h1}>{L.heading}</h1>
        <p className={s.lede}>{L.lede}</p>
      </div>
      <Suspense fallback={<LookupClient raw={null} />}>
        <LookupFromUrl />
      </Suspense>
      <noscript>
        <p className={s.noScript}>{L.noScript}</p>
      </noscript>
    </div>
  );
}
