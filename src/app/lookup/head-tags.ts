'use client';

import { useEffect } from 'react';

const TITLE_SAFE = /^[a-z0-9-]{1,63}$/;

export const lookupTitle = (name: string, pageTitle: string, siteName: string): string =>
  `${TITLE_SAFE.test(name) ? `${name}.podu.dev` : pageTitle} · ${siteName}`;

export function useLookupHead(name: string, pageTitle: string, siteName: string) {
  useEffect(() => {
    if (!name) return;
    const want = lookupTitle(name, pageTitle, siteName);
    const before = document.title;
    const apply = () => {
      if (document.title !== want) document.title = want;
    };
    apply();
    const observer = new MutationObserver(apply);
    observer.observe(document.head, { childList: true, subtree: true, characterData: true });
    const meta = document.createElement('meta');
    meta.name = 'robots';
    meta.content = 'noindex';
    document.head.appendChild(meta);
    return () => {
      observer.disconnect();
      meta.remove();
      document.title = before;
    };
  }, [name, pageTitle, siteName]);
}
