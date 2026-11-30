'use client';

import { useEffect, useState } from 'react';
import { DASH_URL } from '@/lib/dash';
import { fetchLookup } from '@/lib/lookup-api';
import type { LookupOutcome } from '@/lib/lookup-types';

export type LookupState = { kind: 'idle' } | { kind: 'loading' } | LookupOutcome;

export function useLookup(raw: string, active: boolean, attempt: number, token: (signal?: AbortSignal) => Promise<string>): LookupState {
  const [state, setState] = useState<LookupState>(active ? { kind: 'loading' } : { kind: 'idle' });
  const [key, setKey] = useState({ raw, active, attempt });

  if (key.raw !== raw || key.active !== active || key.attempt !== attempt) {
    setKey({ raw, active, attempt });
    setState(active ? { kind: 'loading' } : { kind: 'idle' });
  }

  useEffect(() => {
    if (!active) return;
    const ctrl = new AbortController();
    void fetchLookup(DASH_URL, raw, ctrl.signal, token).then((next) => {
      if (next) setState(next);
    });
    return () => ctrl.abort();
  }, [raw, active, attempt, token]);

  return state;
}
