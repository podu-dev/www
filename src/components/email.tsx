import type { ReactNode } from 'react';

/*
 * Cloudflare's Email Address Obfuscation (on by default on proxied zones) rewrites every email address in the HTML
 * into "[email protected]" plus a decoding script: the page then no longer matches what React renders (hydration
 * error), and without JavaScript the address is gone. It skips anything between `<!--email_off-->` and
 * `<!--email_on-->`. React cannot render a comment, so each marker sits alone in an empty, hidden span. The host drops
 * the email_off comment from the page, so the spans don't check their inner HTML while hydrating.
 */
const OFF = { __html: '<!--email_off-->' };
const ON = { __html: '<!--email_on-->' };

/** Keeps `children` (a mail link, an address) exactly as written: the host leaves it alone. */
export function EmailOff({ children }: { children: ReactNode }) {
  return (
    <>
      <span className="cf-mark" dangerouslySetInnerHTML={OFF} suppressHydrationWarning />
      {children}
      <span className="cf-mark" dangerouslySetInnerHTML={ON} suppressHydrationWarning />
    </>
  );
}

/** An email address shown as text. */
export function EmailText({ text }: { text: string }) {
  return <EmailOff>{text}</EmailOff>;
}
