import type { PublicPod } from './lookup-types';

type Entry = PublicPod['history'][number];

/**
 * A pod's history newest first, by date. The API lists it oldest first, so it is reversed before the (stable) sort:
 * two changes at the same moment show the later-listed one first. Returns a new array.
 */
export const newestFirst = <T extends Entry>(history: readonly T[]): T[] =>
  [...history].reverse().sort((a, b) => Date.parse(b.at) - Date.parse(a.at));
