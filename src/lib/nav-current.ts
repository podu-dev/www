export function isCurrentSection(href: string, pathname: string | null): boolean {
  if (!pathname || !href.startsWith('/') || href.includes('#') || href.includes('?')) return false;
  const section = href.replace(/\/+$/, '');
  if (section === '') return false;
  const path = pathname.replace(/\/+$/, '');
  return path === section || path.startsWith(`${section}/`);
}
