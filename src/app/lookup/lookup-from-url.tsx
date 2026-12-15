'use client';

import { useSearchParams } from 'next/navigation';
import { LookupClient } from './lookup-client';

/** Reads `?name=` from the URL (client only: the page is static) and hands it to the lookup. */
export function LookupFromUrl() {
  return <LookupClient raw={useSearchParams().get('name')} />;
}
