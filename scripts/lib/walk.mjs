import { readdirSync } from 'node:fs';
import { join, relative } from 'node:path';

/** Every file under `dir` (relative paths, `/` separators), sorted. */
export function walk(dir, base = dir) {
  const out = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walk(full, base));
    else out.push(relative(base, full).split('\\').join('/'));
  }
  return out.sort();
}
