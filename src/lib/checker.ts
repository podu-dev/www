import { askDash } from './dash-api';

export type Result =
  | { kind: 'idle' }
  | { kind: 'checking'; name: string }
  | { kind: 'free' | 'taken'; name: string }
  | { kind: 'request' | 'reserved' | 'invalid'; name: string; message: string }
  | { kind: 'error'; message: string }
  | { kind: 'unreachable'; name: string };

export const normaliseName = (raw: string) => raw.toLowerCase().replace(/[^a-z0-9-]/g, '');

const str = (v: unknown): string | null => (typeof v === 'string' && v.length > 0 ? v : null);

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

export function invalidReason(name: string): 'short' | 'hyphen' | null {
  if (name.length === 1) return 'short';
  if (name.startsWith('-') || name.endsWith('-')) return 'hyphen';
  return null;
}

export const showTakenHint = (name: string) => name.length <= 59;

export function suggestionPieces(name: string, rest: string): { head: string[]; tail: string } {
  const cut = name.lastIndexOf('-') + 1;
  const head = name.slice(0, cut).match(/[^-]*-+/g) ?? [];
  return { head, tail: `${name.slice(cut)}${rest}` };
}

export type TemplatePart = { kind: 'text'; text: string } | { kind: 'name'; name: string; rest: string };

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
