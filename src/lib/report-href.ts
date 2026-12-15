import { siteHref } from './site-href';

/**
 * Where "report a pod" goes: the report form on the dashboard. Old links carry the pod as `?pod=` (on /rules and
 * /abuse); it is passed on. `search` is window.location.search.
 */
export function reportHref(search: string): string {
  const pod = new URLSearchParams(search).get('pod');
  return siteHref(pod ? `/abuse?pod=${encodeURIComponent(pod)}#report` : '/abuse#report').href;
}
