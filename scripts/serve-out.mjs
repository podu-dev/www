/**
 * A small local server for out/ (npm run serve:out -- [port]), for checks and Lighthouse only. It resolves paths the
 * way Cloudflare Pages does (file, file.html, dir/index.html, else 404.html with status 404) and applies the path
 * rules of out/_headers (same-name headers joined with ", ", as Pages does). Text files are compressed (brotli or gzip,
 * per Accept-Encoding) as the host does, so Lighthouse sees realistic transfer sizes. Each compressed body is kept in
 * memory until its file changes: a host serves cached compressed files, and compressing a large script on every request
 * (a quarter of a second at brotli's top level) would hold up the requests behind it and skew Lighthouse.
 * Listens on 127.0.0.1 only.
 */
import { createServer } from 'node:http';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { extname, join, normalize, resolve } from 'node:path';
import { brotliCompressSync, gzipSync } from 'node:zlib';

const OUT = resolve(import.meta.dirname, '..', 'out');
const PORT = Number(process.argv[2] ?? 4173);
const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json',
  '.txt': 'text/plain; charset=utf-8',
  '.xml': 'application/xml',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.woff2': 'font/woff2',
  '.webmanifest': 'application/manifest+json',
};

const COMPRESS = new Set(['.html', '.js', '.css', '.json', '.txt', '.xml', '.svg', '.webmanifest']);

/** [{ pattern: RegExp, headers: [name, value][] }] from out/_headers; host-specific rules are skipped. */
function readRules() {
  const rules = [];
  let current = null;
  for (const line of readFileSync(join(OUT, '_headers'), 'utf8').split('\n')) {
    if (!line.trim()) continue;
    if (!line.startsWith(' ')) {
      const local = line.startsWith('/');
      const re = new RegExp(`^${line.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*')}$`);
      current = local ? { pattern: re, headers: [] } : null;
      if (current) rules.push(current);
    } else if (current) {
      const i = line.indexOf(':');
      current.headers.push([line.slice(0, i).trim(), line.slice(i + 1).trim()]);
    }
  }
  return rules;
}

const rules = readRules();

/** Compressed bodies by file and encoding, kept while the file's mtime and size are unchanged. */
const compressed = new Map();

function compress(file, encoding) {
  const full = join(OUT, file);
  const { mtimeMs, size } = statSync(full);
  const key = `${encoding}:${full}`;
  const hit = compressed.get(key);
  if (hit && hit.mtimeMs === mtimeMs && hit.size === size) return hit.body;
  const raw = readFileSync(full);
  const body = encoding === 'br' ? brotliCompressSync(raw) : gzipSync(raw);
  compressed.set(key, { mtimeMs, size, body });
  return body;
}

function fileFor(path) {
  const clean = path.replace(/\/+$/, '') || '/';
  if (clean === '/') return 'index.html';
  const rel = normalize(clean.slice(1));
  if (rel.startsWith('..')) return null;
  for (const c of [rel, `${rel}.html`, join(rel, 'index.html')]) {
    const full = join(OUT, c);
    if (existsSync(full) && statSync(full).isFile()) return c;
  }
  return null;
}

createServer((req, res) => {
  const path = decodeURIComponent(new URL(req.url ?? '/', 'http://localhost').pathname);
  const found = fileFor(path);
  const file = found ?? '404.html';
  const headers = { 'Content-Type': TYPES[extname(file)] ?? 'application/octet-stream' };
  for (const rule of rules) {
    if (!rule.pattern.test(path)) continue;
    for (const [name, value] of rule.headers) headers[name] = headers[name] && name !== 'Content-Type' ? `${headers[name]}, ${value}` : value;
  }
  let body = null;
  const accept = String(req.headers['accept-encoding'] ?? '');
  if (COMPRESS.has(extname(file))) {
    headers['Vary'] = 'Accept-Encoding';
    const encoding = /\bbr\b/.test(accept) ? 'br' : /\bgzip\b/.test(accept) ? 'gzip' : null;
    if (encoding) {
      body = compress(file, encoding);
      headers['Content-Encoding'] = encoding;
    }
  }
  body ??= readFileSync(join(OUT, file));
  res.writeHead(found ? 200 : 404, headers);
  res.end(body);
}).listen(PORT, '127.0.0.1', () => console.log(`Serving out/ on http://127.0.0.1:${PORT}`));
