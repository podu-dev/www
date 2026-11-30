import { siteHref } from './site-href';

export function reportHref(search: string): string {
  const pod = new URLSearchParams(search).get('pod');
  return siteHref(pod ? `/abuse?pod=${encodeURIComponent(pod)}#report` : '/abuse#report').href;
}
