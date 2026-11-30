export const TURNSTILE_SCRIPT = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';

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

const TOKEN_TIMEOUT_MS = 20_000;

let loading: Promise<TurnstileApi | null> | null = null;

export function loadTurnstile(): Promise<TurnstileApi | null> {
  if (window.turnstile) return Promise.resolve(window.turnstile);
  if (loading) return loading;
  loading = new Promise((resolve) => {
    const script = document.createElement('script');
    script.src = TURNSTILE_SCRIPT;
    script.async = true;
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
  siteKey: string;
  action: TurnstileAction;
  container: () => HTMLElement | null;
  load?: () => Promise<TurnstileApi | null>;
  timeoutMs?: number;
};

export type TokenSource = {
  token: (signal?: AbortSignal) => Promise<string>;
  remove: () => void;
};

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
