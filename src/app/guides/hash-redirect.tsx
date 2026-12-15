'use client';

import { useEffect } from 'react';
import { oldHashTarget, type OldHashes } from '@/lib/old-hashes';

const replace = (url: string) => window.location.replace(url);

/** Sends an old `/guides#<id>` link on to that guide's own page. Renders nothing. `go` is swappable for tests. */
export function OldHashRedirect({ map, go = replace }: { map: OldHashes; go?: (url: string) => void }) {
  useEffect(() => {
    const to = oldHashTarget(window.location.hash, map);
    if (to) go(to);
  }, [map, go]);
  return null;
}
