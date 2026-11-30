const DATE = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });

export const claimedOn = (iso: string): string => DATE.format(new Date(iso));
