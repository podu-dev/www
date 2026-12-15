/** A pod's records as the dashboard API returns them: sub-name (`@` = the pod) → record type → value(s). */
export type PodRecords = Record<string, Record<string, unknown>>;

/** The public view of a pod, as POST /api/lookup returns it (the app's PublicPod). */
export type PublicPod = {
  name: string;
  /** The owner's login at `ownerProvider`. */
  owner: string;
  /** Where `owner` is a login ('github', 'gitlab', 'google'). An older dashboard leaves it out: then it is GitHub. */
  ownerProvider?: string;
  /** 'reserved': claimed, not pointed yet (it is released if not pointed in time). */
  status: 'reserved' | 'live' | 'setting-up' | 'not-reaching' | 'taken-down';
  records: PodRecords;
  claimedAt: string;
  lastScan: { at: string; clean: boolean } | null;
  history: { action: 'claimed' | 'changed' | 'taken-down'; at: string; by: string }[];
  verification: { name: string; value: string }[];
};

export type CheckStatus = 'free' | 'taken' | 'request' | 'reserved' | 'invalid';
export type Check = { status: CheckStatus; message?: string };

/** What the lookup page shows for a request. */
export type LookupOutcome =
  | { kind: 'pod'; name: string; pod: PublicPod }
  | { kind: 'check'; name: string; check: Check }
  /** A refusal in the dashboard's own words (4xx); `retry` when asking again later can help (429, 408). */
  | { kind: 'error'; message: string; retry: boolean }
  /** No answer the page can use: a failed fetch, a 5xx, or an answer it doesn't understand. */
  | { kind: 'unreachable' };
