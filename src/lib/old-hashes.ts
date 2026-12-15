/**
 * The guides used to be one page with a section per host (`/guides#<id>`). Each old id maps to the guide's own page,
 * so shared links keep working. The map comes from the app's content export (content/guides.json `oldHashes`); the
 * guides page passes it in, so client code doesn't load the whole guides file.
 */
export type OldHashes = Readonly<Record<string, string>>;

/** The guide URL an old `#<id>` hash should go to, or null for any other hash. */
export function oldHashTarget(hash: string, map: OldHashes): string | null {
  const id = hash.replace(/^#/, '');
  return Object.hasOwn(map, id) ? `/guides/${map[id]}` : null;
}
