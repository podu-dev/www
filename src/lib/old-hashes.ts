export type OldHashes = Readonly<Record<string, string>>;

export function oldHashTarget(hash: string, map: OldHashes): string | null {
  const id = hash.replace(/^#/, '');
  return Object.hasOwn(map, id) ? `/guides/${map[id]}` : null;
}
