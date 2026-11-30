export type PodRecords = Record<string, Record<string, unknown>>;

export type PublicPod = {
  name: string;
  owner: string;
  ownerProvider?: string;
  status: 'reserved' | 'live' | 'setting-up' | 'not-reaching' | 'taken-down';
  records: PodRecords;
  claimedAt: string;
  lastScan: { at: string; clean: boolean } | null;
  history: { action: 'claimed' | 'changed' | 'taken-down'; at: string; by: string }[];
  verification: { name: string; value: string }[];
};

export type CheckStatus = 'free' | 'taken' | 'request' | 'reserved' | 'invalid';
export type Check = { status: CheckStatus; message?: string };

export type LookupOutcome =
  | { kind: 'pod'; name: string; pod: PublicPod }
  | { kind: 'check'; name: string; check: Check }
  | { kind: 'error'; message: string; retry: boolean }
  | { kind: 'unreachable' };
