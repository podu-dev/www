/**
 * Whether a header link marks the section the current page is in: its own page or any page under it
 * (`/guides` on `/guides/vercel`). Anchors (`/#how`), the home page and links to other sites never do.
 * `pathname` is the page's path, or null when it isn't known.
 */
export function isCurrentSection(href: string, pathname: string | null): boolean {
  if (!pathname || !href.startsWith('/') || href.includes('#') || href.includes('?')) return false;
  const section = href.replace(/\/+$/, '');
  if (section === '') return false;
  const path = pathname.replace(/\/+$/, '');
  return path === section || path.startsWith(`${section}/`);
}

/**
 * The one header link to mark as current: of the links whose section holds the page, the most specific (longest)
 * one, so `/guides/https/dns-check` marks `/guides/https`, not `/guides` too. Null when none does.
 */
export function currentSection(hrefs: readonly string[], pathname: string | null): string | null {
  let best: string | null = null;
  for (const href of hrefs) {
    if (!isCurrentSection(href, pathname)) continue;
    if (best === null || href.replace(/\/+$/, '').length > best.replace(/\/+$/, '').length) best = href;
  }
  return best;
}
