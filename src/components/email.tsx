import type { ReactNode } from 'react';

const OFF = { __html: '<!--email_off-->' };
const ON = { __html: '<!--email_on-->' };

export function EmailOff({ children }: { children: ReactNode }) {
  return (
    <>
      <span className="cf-mark" dangerouslySetInnerHTML={OFF} suppressHydrationWarning />
      {children}
      <span className="cf-mark" dangerouslySetInnerHTML={ON} suppressHydrationWarning />
    </>
  );
}

export function EmailText({ text }: { text: string }) {
  return <EmailOff>{text}</EmailOff>;
}
