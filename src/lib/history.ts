import type { PublicPod } from './lookup-types';

type Entry = PublicPod['history'][number];

export const newestFirst = <T extends Entry>(history: readonly T[]): T[] =>
  [...history].reverse().sort((a, b) => Date.parse(b.at) - Date.parse(a.at));
