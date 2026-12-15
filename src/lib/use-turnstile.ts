'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { createTokenSource, loadTurnstile, type TurnstileAction } from './turnstile';
import { turnstileSiteKey } from './turnstile-key.mjs';

/** The widget's site key, fixed at build time ('' = Turnstile off; next.config.ts warns about that). */
export const TURNSTILE_SITE_KEY: string = turnstileSiteKey(process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY);

/**
 * The invisible Turnstile widget for one action. `ref` goes on an empty element where the widget renders (it shows
 * itself only if Cloudflare needs a click); `prepare` starts loading Cloudflare's script when someone starts typing;
 * `token` gets a fresh token for one request (stable across renders).
 */
export function useTurnstile(action: TurnstileAction) {
  const ref = useRef<HTMLDivElement>(null);
  const [source] = useState(() => createTokenSource({ siteKey: TURNSTILE_SITE_KEY, action, container: () => ref.current }));
  useEffect(() => () => source.remove(), [source]);
  const prepare = useCallback(() => {
    if (TURNSTILE_SITE_KEY) void loadTurnstile();
  }, []);
  return { ref, prepare, token: source.token };
}
