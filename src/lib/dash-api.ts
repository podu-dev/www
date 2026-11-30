type Ask<T> = {
  url: string;
  name: string;
  signal: AbortSignal;
  token: (signal?: AbortSignal) => Promise<string>;
  parse: (status: number, body: unknown) => T;
  unreachable: T;
  fetchImpl?: typeof fetch;
};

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
    return signal.aborted ? null : unreachable;
  }
}
