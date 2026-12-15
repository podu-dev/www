/*
 * The "Star on GitHub" call to action: a pill in the footer and one quiet line on the home page. www-only text. Both
 * link to the public app repository (SITE.urls.appRepo). No star count is shown: that would need a request to GitHub
 * or a badge from another host, and the site makes neither (no tracking, and the CSP allows no third-party loads).
 */

export type GithubStarText = {
  /** The footer pill: its visible text is also the link's accessible name (no aria-label, so the two never differ). */
  footer: { text: string };
  /** The home page line: a plain lead, then the link. */
  home: { lead: string; link: string };
};

export const GITHUB_STAR: GithubStarText = {
  footer: { text: 'Star on GitHub' },
  home: { lead: 'Podu is open source (MIT).', link: 'Star it on GitHub' },
};
