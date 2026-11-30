'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { createTokenSource, loadTurnstile, type TurnstileAction } from './turnstile';
import { turnstileSiteKey } from './turnstile-key.mjs';

export const TURNSTILE_SITE_KEY: string = turnstileSiteKey(process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY);

export function useTurnstile(action: TurnstileAction) {
  const ref = useRef<HTMLDivElement>(null);
  const [source] = useState(() => createTokenSource({ siteKey: TURNSTILE_SITE_KEY, action, container: () => ref.current }));
  useEffect(() => () => source.remove(), [source]);
  const prepare = useCallback(() => {
    if (TURNSTILE_SITE_KEY) void loadTurnstile();
  }, []);
  return { ref, prepare, token: source.token };
}
