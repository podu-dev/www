type GuideLink = { path: string; label: string };

export function guidePager(
  guides: readonly (GuideLink & { slug: string })[],
  slug: string,
): { previous: GuideLink | null; next: GuideLink | null } {
  const i = guides.findIndex((g) => g.slug === slug);
  if (i < 0) throw new Error(`No guide "${slug}"`);
  const link = (g: GuideLink | undefined) => (g ? { path: g.path, label: g.label } : null);
  return { previous: link(guides[i - 1]), next: link(guides[i + 1]) };
}
