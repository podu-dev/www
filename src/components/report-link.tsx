'use client';

import { useEffect, useState, type ReactNode } from 'react';
import { reportHref } from '@/lib/report-href';

/**
 * A link to the report form on the dashboard. The static HTML links to the form; after load, a `?pod=` in this
 * page's URL (old "/rules?pod=name#report" and "/abuse?pod=name#report" links) is passed on.
 */
export function ReportLink({ className, children }: { className?: string; children: ReactNode }) {
  const [href, setHref] = useState(() => reportHref(''));
  useEffect(() => {
    setHref(reportHref(window.location.search));
  }, []);
  return (
    <a href={href} className={className}>
      {children}
    </a>
  );
}
