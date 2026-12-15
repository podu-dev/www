const DATE = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });

/** `2026-11-15T10:00:00Z` → `15 Nov 2026` (en-GB, UTC), as the app shows pod dates. */
export const claimedOn = (iso: string): string => DATE.format(new Date(iso));
