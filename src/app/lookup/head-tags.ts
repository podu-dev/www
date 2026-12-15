'use client';

import { useEffect } from 'react';

const TITLE_SAFE = /^[a-z0-9-]{1,63}$/;

/** The page title while `name` is looked up: the pod address, or the page title if the name isn't pod-shaped. */
export const lookupTitle = (name: string, pageTitle: string, siteName: string): string =>
  `${TITLE_SAFE.test(name) ? `${name}.podu.dev` : pageTitle} · ${siteName}`;

/**
 * While a name is looked up: the page title names the pod and the page asks not to be indexed (lookup results are
 * never indexed; the bare /lookup page is). The page is static, so this happens on the client. Next.js writes its own
 * static title back after hydration, so the title is re-applied whenever <head> changes, until the name goes away.
 */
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
