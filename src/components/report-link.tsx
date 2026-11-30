'use client';

import { useEffect, useState, type ReactNode } from 'react';
import { reportHref } from '@/lib/report-href';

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
