/**
 * The two calls this site makes to the dashboard from the browser (POST /api/check and POST /api/lookup): JSON
 * `{ name, token }` with a fresh Turnstile token, no cookies. Only the parsing differs, so it is passed in.
 */

type Ask<T> = {
  /** The full API URL, such as https://dash.podu.dev/api/check. */
  url: string;
  name: string;
  signal: AbortSignal;
  /** A fresh Turnstile token for this request ('' when Turnstile is off or failed, or the request was aborted first). */
  token: (signal?: AbortSignal) => Promise<string>;
  parse: (status: number, body: unknown) => T;
  /** What a failed request (network, blocked origin without CORS) reads as. */
  unreachable: T;
  fetchImpl?: typeof fetch;
};

/** Asks the dashboard once. Answers null when the request was aborted (a newer one replaced it), so a stale answer is dropped. */
export async function askDash<T>({ url, name, signal, token, parse, unreachable, fetchImpl = fetch }: Ask<T>): Promise<T | null> {
  try {
    const t = await token(signal);
    if (signal.aborted) return null;
    const res = await fetchImpl(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, token: t }),
      signal,
      credentials: 'omit',
    });
    const body: unknown = await res.json().catch(() => null);
    return signal.aborted ? null : parse(res.status, body);
  } catch {
    // A failed fetch (offline, or the dashboard refused the origin and sent no CORS headers) or an abort.
    return signal.aborted ? null : unreachable;
  }
}
