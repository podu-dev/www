/**
 * Runs after `next build` (npm run build): adds each page's script-hash CSP meta to its HTML, puts the V8 compile hint
 * on the JavaScript chunks (scripts/lib/compile-hints.mjs) and writes the Cloudflare Pages files out/_headers and
 * out/_redirects for the dashboard origin in NEXT_PUBLIC_DASH_URL.
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { dashOrigin } from '../src/lib/dash-origin.mjs';
import { addCompileHint, wantsCompileHint } from './lib/compile-hints.mjs';
import { addCspMeta, headersFile, redirectsFile } from './lib/host-files.mjs';
import { walk } from './lib/walk.mjs';

const OUT = resolve(process.argv[2] ?? 'out');
if (!existsSync(OUT)) {
  console.error(`No ${OUT}: run next build first`);
  process.exit(1);
}

const dash = dashOrigin(process.env.NEXT_PUBLIC_DASH_URL);
const files = walk(OUT);
const pages = files.filter((f) => f.endsWith('.html'));
for (const rel of pages) {
  const file = join(OUT, rel);
  writeFileSync(file, addCspMeta(readFileSync(file, 'utf8')));
}
const chunks = files.filter(wantsCompileHint);
for (const rel of chunks) {
  const file = join(OUT, rel);
  writeFileSync(file, addCompileHint(readFileSync(file, 'utf8')));
}
writeFileSync(join(OUT, '_headers'), headersFile(dash));
writeFileSync(join(OUT, '_redirects'), redirectsFile(dash));
console.log(`postbuild: CSP meta on ${pages.length} pages; compile hint on ${chunks.length} scripts; wrote _headers and _redirects for ${dash}`);
