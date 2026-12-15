/**
 * The invisible Cloudflare Turnstile widget for the two calls this site makes to the dashboard (the home name check
 * and Look up). Each call carries a fresh token: tokens are single-use and live 300 s, so every request runs the
 * widget again (reset, then execute). Cloudflare's script loads only when someone starts using one of the two.
 */

export const TURNSTILE_SCRIPT = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';

/** The widget actions the dashboard checks (one per API). */
export type TurnstileAction = 'check' | 'lookup';

export type TurnstileRenderOptions = {
  sitekey: string;
  action: TurnstileAction;
  execution: 'execute';
  appearance: 'interaction-only';
  size: 'flexible';
  'response-field': false;
  retry: 'never';
  'refresh-expired': 'never';
  callback: (token: string) => void;
  'error-callback': (code: string) => boolean;
  'timeout-callback': () => void;
};

/** The part of window.turnstile this site uses. */
export type TurnstileApi = {
  render: (el: HTMLElement, opts: TurnstileRenderOptions) => string | null | undefined;
  execute: (id: string) => void;
  reset: (id: string) => void;
  remove: (id: string) => void;
};

declare global {
  interface Window {
    turnstile?: TurnstileApi;
  }
}

/** No token within this time (a stuck or abandoned challenge): send the request without one. */
const TOKEN_TIMEOUT_MS = 20_000;

let loading: Promise<TurnstileApi | null> | null = null;

/** Adds Cloudflare's script once; answers window.turnstile, or null when it didn't load (tried again next time). */
export function loadTurnstile(): Promise<TurnstileApi | null> {
  if (window.turnstile) return Promise.resolve(window.turnstile);
  if (loading) return loading;
  loading = new Promise((resolve) => {
    const script = document.createElement('script');
    script.src = TURNSTILE_SCRIPT;
    script.async = true;
    // Once settled the promise is dropped: window.turnstile answers from then on, and a failure is tried again next time.
    const fail = (why: string) => {
      console.warn(`Turnstile: ${why}`);
      script.remove();
      resolve(null);
    };
    script.addEventListener('load', () => {
      loading = null;
      if (window.turnstile) resolve(window.turnstile);
      else fail('the Cloudflare script loaded without its API');
    });
    script.addEventListener('error', () => {
      loading = null;
      fail('the Cloudflare script did not load');
    });
    document.head.appendChild(script);
  });
  return loading;
}

type SourceOptions = {
  /** '' = Turnstile off: every token is ''. */
  siteKey: string;
  action: TurnstileAction;
  /** Where the widget renders (it only shows itself if Cloudflare needs the visitor to click). */
  container: () => HTMLElement | null;
  load?: () => Promise<TurnstileApi | null>;
  timeoutMs?: number;
};

export type TokenSource = {
  /**
   * A fresh token for one request; '' when none could be had (the dashboard then answers with its own words). Pass the
   * request's signal: a request aborted before its turn comes gets '' without running the widget.
   */
  token: (signal?: AbortSignal) => Promise<string>;
  /** Removes the widget (on unmount); the next token renders a new one. */
  remove: () => void;
};

/**
 * One widget for one action. Requests take turns, so two quick ones never wait on the same run; a request aborted while
 * it waits (a newer one replaced it) is skipped, so the latest waits at most for the run already in progress, which
 * still finishes. Every failure (script blocked, widget error, challenge timeout, no answer) gives '' rather than an
 * exception, and is logged without the token.
 */
export function createTokenSource({ siteKey, action, container, load = loadTurnstile, timeoutMs = TOKEN_TIMEOUT_MS }: SourceOptions): TokenSource {
  let api: TurnstileApi | null = null;
  let id: string | null = null;
  let used = false;
  let settle: ((token: string) => void) | null = null;
  let turn: Promise<unknown> = Promise.resolve();

  const finish = (token: string) => {
    const done = settle;
    settle = null;
    done?.(token);
  };

  async function run(): Promise<string> {
    if (!siteKey) return '';
    api = await load();
    const el = container();
    if (!api || !el) return '';
    try {
      if (id === null) {
        id =
          api.render(el, {
            sitekey: siteKey,
            action,
            execution: 'execute',
            appearance: 'interaction-only',
            size: 'flexible',
            'response-field': false,
            retry: 'never',
            'refresh-expired': 'never',
            callback: (token) => finish(token),
            'error-callback': (code) => {
              console.warn(`Turnstile: widget error ${code}`);
              finish('');
              return true;
            },
            'timeout-callback': () => finish(''),
          }) ?? null;
        used = false;
        if (id === null) return '';
      } else if (used) {
        api.reset(id);
      }
      used = true;
      const widget = id;
      const ready = api;
      return await new Promise<string>((resolve) => {
        const timer = setTimeout(() => finish(''), timeoutMs);
        settle = (token) => {
          clearTimeout(timer);
          resolve(token);
        };
        ready.execute(widget);
      });
    } catch (e) {
      console.warn(`Turnstile: ${e instanceof Error ? e.message : 'the widget failed'}`);
      finish('');
      return '';
    }
  }

  return {
    token(signal) {
      if (signal?.aborted) return Promise.resolve('');
      const go = () => (signal?.aborted ? '' : run());
      const next = turn.then(go, go);
      turn = next;
      return next;
    },
    remove() {
      if (api && id !== null) {
        try {
          api.remove(id);
        } catch (e) {
          console.warn(`Turnstile: ${e instanceof Error ? e.message : 'could not remove the widget'}`);
        }
      }
      id = null;
      used = false;
    },
  };
}
