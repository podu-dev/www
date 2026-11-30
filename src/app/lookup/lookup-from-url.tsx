'use client';

import { useSearchParams } from 'next/navigation';
import { LookupClient } from './lookup-client';

export function LookupFromUrl() {
  return <LookupClient raw={useSearchParams().get('name')} />;
}
