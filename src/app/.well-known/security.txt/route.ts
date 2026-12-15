import { readFileSync } from 'node:fs';
import { join } from 'node:path';

export const dynamic = 'force-static';

/** RFC 9116 contact file: the exact bytes of content/security.txt, written once at build time. */
export function GET() {
  const body = readFileSync(join(process.cwd(), 'content', 'security.txt'));
  return new Response(body, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
}
