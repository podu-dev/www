/**
 * The home page name checker's logic, kept out of the component so every answer can be tested: input clean-up, the
 * POST /api/check call and its boundary validation, and the small rules that pick which words to show.
 */

import { askDash } from './dash-api';

export type Result =
  | { kind: 'idle' }
  | { kind: 'checking'; name: string }
  | { kind: 'free' | 'taken'; name: string }
  | { kind: 'request' | 'reserved' | 'invalid'; name: string; message: string }
  /** A refusal from the dashboard with its own words, such as a 429 (too many checks). */
  | { kind: 'error'; message: string }
  /** The check didn't answer: a failed fetch, a 5xx, or an answer the site doesn't understand. */
  | { kind: 'unreachable'; name: string };

/** Lower-case and keep only what a pod name can hold. */
export const normaliseName = (raw: string) => raw.toLowerCase().replace(/[^a-z0-9-]/g, '');

const str = (v: unknown): string | null => (typeof v === 'string' && v.length > 0 ? v : null);

/** Validates the POST /api/check response at the boundary; anything unexpected reads as unreachable. */
export function toResult(name: string, status: number, body: unknown): Result {
  const b = (body && typeof body === 'object' ? body : {}) as Record<string, unknown>;
  const unreachable: Result = { kind: 'unreachable', name };
  if (status >= 500) return unreachable;
  if (status < 200 || status > 299) {
    const error = str(b.error);
    return error ? { kind: 'error', message: error } : unreachable;
  }
  if (b.status === 'free' || b.status === 'taken') return { kind: b.status, name };
  const message = str(b.message);
  if ((b.status === 'request' || b.status === 'reserved' || b.status === 'invalid') && message) {
    return { kind: b.status, name, message };
  }
  return unreachable;
}

/**
 * Asks the dashboard about one name (POST, with a fresh Turnstile token from `token`). Answers null when the check was
 * aborted (a newer one replaced it), so a stale answer can never overwrite a fresh one.
 */
export function fetchCheck(
  origin: string,
  name: string,
  signal: AbortSignal,
  token: (signal?: AbortSignal) => Promise<string>,
  fetchImpl: typeof fetch = fetch,
): Promise<Result | null> {
  return askDash<Result>({
    url: `${origin}/api/check`,
    name,
    signal,
    token,
    parse: (status, body) => toResult(name, status, body),
    unreachable: { kind: 'unreachable', name },
    fetchImpl,
  });
}

/** Which of the site's own invalid-name texts fits the typed name; null = show the API's message. */
export function invalidReason(name: string): 'short' | 'hyphen' | null {
  if (name.length === 1) return 'short';
  if (name.startsWith('-') || name.endsWith('-')) return 'hyphen';
  return null;
}

/** The taken hint suggests `{name}-dev`; it shows only while that stays within 63 characters. */
export const showTakenHint = (name: string) => name.length <= 59;

/**
 * A suggested name (`{name}-dev`, `{name}app`) in pieces: the name's segments up to each hyphen (where a suggestion
 * wider than the line may break, after the hyphen), then its last segment with what follows it, which stays whole.
 */
export function suggestionPieces(name: string, rest: string): { head: string[]; tail: string } {
  const cut = name.lastIndexOf('-') + 1;
  const head = name.slice(0, cut).match(/[^-]*-+/g) ?? [];
  return { head, tail: `${name.slice(cut)}${rest}` };
}

export type TemplatePart = { kind: 'text'; text: string } | { kind: 'name'; name: string; rest: string };

/**
 * Splits a content template around each `{name}`. Whatever is joined to the placeholder (`.podu.dev`, `-dev`, `app`)
 * stays with the name, so the whole address or variation can be set in monospace.
 */
export function nameTemplate(template: string, name: string): TemplatePart[] {
  const parts: TemplatePart[] = [];
  const pieces = template.split('{name}');
  pieces.forEach((piece, i) => {
    let text = piece;
    if (i > 0) {
      const rest = /^(\.podu\.dev|[a-z0-9-]*)/.exec(text)?.[0] ?? '';
      parts.push({ kind: 'name', name, rest });
      text = text.slice(rest.length);
    }
    if (text) parts.push({ kind: 'text', text });
  });
  return parts;
}
