import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const CONTENT = join(import.meta.dirname, '..', '..', 'content');
/** Words that name the report form in running text. */
const MENTION = /\breport forms?\b|\bwith the form\b|\bthrough the form\b/i;

/**
 * Every text part (an object with `text` and no `href`) that names the report form, with its path. FAQ structured
 * data (`jsonLd`, plain text for search engines, which can't hold links) is left out.
 */
function unlinked(node: unknown, path: string, out: string[]): string[] {
  if (Array.isArray(node)) node.forEach((n, i) => unlinked(n, `${path}[${i}]`, out));
  else if (node && typeof node === 'object') {
    const o = node as Record<string, unknown>;
    if (typeof o.text === 'string' && !('href' in o) && MENTION.test(o.text)) out.push(`${path}: ${o.text}`);
    for (const [k, v] of Object.entries(o)) if (k !== 'jsonLd') unlinked(v, `${path}.${k}`, out);
  }
  return out;
}

describe('report form mentions', () => {
  it('link to the report page wherever the site text names the report form', () => {
    const found: string[] = [];
    for (const file of readdirSync(CONTENT).filter((f) => f.endsWith('.json'))) {
      unlinked(JSON.parse(readFileSync(join(CONTENT, file), 'utf8')), file, found);
    }
    expect(found).toEqual([]);
  });
});
