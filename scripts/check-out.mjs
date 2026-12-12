import { existsSync, readFileSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { hasCompileHint, wantsCompileHint } from './lib/compile-hints.mjs';
import { hasLegacyPolyfill } from './lib/legacy-polyfill.mjs';
import { unguardedEmails } from './lib/email-guard.mjs';
import { CSP_META_PREFIX, cspHash, inlineScripts, localTargets, routeOf } from './lib/host-files.mjs';
import { walk } from './lib/walk.mjs';

const ROOT = resolve(import.meta.dirname, '..');
const OUT = join(ROOT, 'out');
const ORIGIN = 'https://www.podu.dev';
const problems = [];
const fail = (msg) => problems.push(msg);

if (!existsSync(OUT)) {
  console.error('No out/: run npm run build first');
  process.exit(1);
}

const json = (name) => JSON.parse(readFileSync(join(ROOT, 'content', name), 'utf8'));
const guides = json('guides.json');
const policies = json('policies.json');

function fileFor(path) {
  const clean = decodeURIComponent(path).replace(/\/+$/, '') || '/';
  if (clean === '/') return 'index.html';
  const rel = clean.slice(1);
  for (const candidate of [rel, `${rel}.html`, `${rel}/index.html`]) {
    const full = join(OUT, candidate);
    if (existsSync(full) && statSync(full).isFile()) return candidate;
  }
  return null;
}

const expectedPages = [
  '/',
  '/guides',
  '/guides/https',
  ...guides.guides.map((g) => g.path),
  '/faq',
  '/rules',
  '/lookup',
  ...policies.policies.map((p) => p.path),
  '/transparency',
  '/compare',
  '/404',
];
for (const path of expectedPages) {
  const file = fileFor(path);
  if (!file || !file.endsWith('.html')) fail(`missing page ${path}`);
}
const expectedFiles = ['sitemap.xml', 'robots.txt', '.well-known/security.txt', 'manifest.webmanifest', 'icon.svg', 'icon.png', 'apple-icon.png', 'podu-social-card.png', '_headers', '_redirects'];
for (const f of expectedFiles) if (!existsSync(join(OUT, f))) fail(`missing file ${f}`);

const sec = join(OUT, '.well-known/security.txt');
if (existsSync(sec) && !readFileSync(sec).equals(readFileSync(join(ROOT, 'content', 'security.txt')))) {
  fail('.well-known/security.txt differs from content/security.txt');
}

const pages = walk(OUT).filter((f) => f.endsWith('.html'));
let links = 0;
let emailPages = 0;
for (const rel of pages) {
  const html = readFileSync(join(OUT, rel), 'utf8');
  const loose = unguardedEmails(html);
  if (loose.length) fail(`${rel}: email address outside email_off/email_on: ${[...new Set(loose)].join(', ')}`);
  if (html.includes('<!--email_off-->')) emailPages++;
  for (const target of localTargets(html)) {
    links++;
    if (target.startsWith('//')) fail(`${rel}: protocol-relative link ${target}`);
    else if (!fileFor(target)) fail(`${rel}: broken link ${target}`);
  }

  const route = routeOf(rel);
  if (route !== '/404') {
    const canonical = /<link rel="canonical" href="([^"]*)"/.exec(html)?.[1];
    const want = route === '/' ? `${ORIGIN}` : `${ORIGIN}${route}`;
    if (canonical !== want && canonical !== `${want}/`) fail(`${rel}: canonical is ${canonical}, want ${want}`);
  }

  const metaAt = html.indexOf(CSP_META_PREFIX);
  if (metaAt < 0) {
    fail(`${rel}: no CSP meta`);
    continue;
  }
  const meta = html.slice(metaAt, html.indexOf('"/>', metaAt));
  const firstScript = html.indexOf('<script');
  if (firstScript >= 0 && firstScript < metaAt) fail(`${rel}: a script comes before the CSP meta`);
  for (const script of inlineScripts(html)) {
    if (!meta.includes(cspHash(script))) fail(`${rel}: CSP meta does not allow an inline script (${script.slice(0, 40)}…)`);
  }
}

const chunks = walk(OUT).filter(wantsCompileHint);
if (!chunks.length) fail('no JavaScript chunks under _next/static/chunks');
for (const rel of chunks) {
  const js = readFileSync(join(OUT, rel), 'utf8');
  if (!hasCompileHint(js)) fail(`${rel}: no compile hint on the first line`);
  if (hasLegacyPolyfill(js)) fail(`${rel}: has Next.js's legacy polyfill module (the swap in next.config.ts no longer matches)`);
}

const sitemap = existsSync(join(OUT, 'sitemap.xml')) ? readFileSync(join(OUT, 'sitemap.xml'), 'utf8') : '';
const locs = [...sitemap.matchAll(/<loc>([^<]*)<\/loc>/g)].map((m) => m[1]);
for (const loc of locs) {
  if (!loc.startsWith(ORIGIN)) fail(`sitemap: ${loc} is not on ${ORIGIN}`);
  else if (!fileFor(loc.slice(ORIGIN.length) || '/')?.endsWith('.html')) fail(`sitemap: ${loc} has no page`);
}
if (locs.length !== expectedPages.length - 1) fail(`sitemap: ${locs.length} URLs, want ${expectedPages.length - 1}`);

if (problems.length) {
  console.error(`check:out found ${problems.length} problem(s):`);
  for (const p of problems) console.error(`  - ${p}`);
  process.exit(1);
}
console.log(`check:out OK: ${expectedPages.length} expected pages, ${pages.length} HTML files, ${links} internal links, ${locs.length} sitemap URLs, ${chunks.length} scripts with the compile hint, security.txt identical, every address guarded (${emailPages} pages with addresses)`);
