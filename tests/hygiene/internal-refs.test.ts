import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

/**
 * The source is published, so comments, test names and file names say what the code does and why, never who decided
 * it, when, or in which internal document. Each pattern names one kind of internal reference.
 */
const MONTH = '(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)';
export const PATTERNS: ReadonlyArray<[string, RegExp]> = [
  ['decision by date', new RegExp(`\\b[Oo]wner(?:'s)?(?: decisions?| reviews?| rulings?)?[ ,]+(?:20\\d\\d-\\d\\d-\\d\\d|\\d{1,2} ${MONTH})`)],
  ['owner decision', /\b[Oo]wner (?:decisions?|reviews?|rulings?)\b|(?<!\w)\([Oo]wner(?:\)|\s*$)|^\s*(?:\*|\/\/)\s*20\d\d-\d\d-\d\d\)/],
  ['numbered decision', /\b[Dd]ecisions? \d+\b/],
  ['ledger', /(?<![\w-])[Ll]edger(?![\w-])/],
  ['spec section', /\b[Ss]pec (?:P\d|§|\d+\.\d|section)|\bP\d §|(?<!RFC \d{1,5} )§|\b[Tt]he spec\b/],
  ['plan reference', /\b[Pp]lan (?:[Tt]ask|[Pp]hase|20\d\d)|\b[Pp]hase \d|\bTask \d+[a-z]?\b|\bPlan \d\b|\bbase [0-9a-f]{7,40}\b|\bplan "[A-Z]|\b[Tt]he plan['’]s\b|\b(?:contract|plan|spec|design) 20\d\d-\d\d-\d\d/],
  ['design file', /\.dc\.html|\bdesign r\d\b|\br2 (?:layout|design|order|restyle|canvas|error|polish|review)\b|\(r2\)|\br2:|\bR2 (?:review|polish)\b|\bR2-\d+/],
  ['design canvas', /\bfrom the canvas\b|\bthe canvas's\b|\br2 canvas\b/],
  ['agent name', /\b(?:SENTINEL|FORGE|ATLAS)\b/],
  [
    'review label',
    /\((?:[LMHRC]\d{1,2})(?:[,/ ]+[LMHRC]\d{1,2})*\)|\b[LMHRC]\d{1,2}(?::| fix)|\b(?:review|fix|round|item|audit)\b[^\n'"%=]{0,20}\b[LMHRC]\d{1,2}\b|\b[Ff]ix (?:round|batch) \d|\b[Rr]eview fix\b|\(round \d+\)|\breview findings\b|\b[Ss]ecurity audit 20/,
  ],
  ['empty comment', /^\s*\/\*\*?\s*\*\/\s*$/],
  ['internal path', /(?<![\w./-])docs\/|(?<![\w.@/-])\/home\/|\.superpowers|bg-tasks|NEXT-SESSION|(?<![\w-])\.claude\/|(?<![\w./@-])brand\/[\w.-]+\.(?:json|md|svg|png)/],
];

const SELF = 'tests/hygiene/internal-refs.test.ts';
const SKIP = (path: string) =>
  path === SELF || path === 'package-lock.json' || /\.(png|jpe?g|gif|ico|webp|woff2?|ttf|otf)$/i.test(path);

/** Every finding in tracked text files as `path:line: kind`. */
function findings(): string[] {
  const files = execFileSync('git', ['ls-files', '-z'], { encoding: 'utf8' }).split('\0').filter(Boolean);
  const out: string[] = [];
  for (const path of files) {
    if (/(?:^|[/._-])(?:sentinel|forge|atlas|r2)(?:[/._-]|$)/i.test(path)) out.push(`${path}: agent name in the file name`);
    if (SKIP(path)) continue;
    const text = readFileSync(path, 'utf8');
    if (text.includes('\0')) continue;
    text.split('\n').forEach((line, i) => {
      for (const [kind, re] of PATTERNS) if (re.test(line)) out.push(`${path}:${i + 1}: ${kind}`);
    });
  }
  return out;
}

describe('internal references', () => {
  it('no tracked file mentions internal decisions, documents, reviews or paths', () => {
    expect(findings()).toEqual([]);
  });

  it('the patterns flag internal references and leave ordinary code alone', () => {
    const hit = (s: string) => PATTERNS.some(([, re]) => re.test(s));
    for (const s of [
      '// (owner 2026-11-22): the name only',
      '/* spec P2 §4.7 */',
      '(plan Task 10)',
      'design r2 Claim.dc.html',
      'ledger decision 15',
      "it('SENTINEL: no axe violations')",
      'fix for review item M1',
      '(L1)',
      'see docs/superpowers/plans',
      'Brand colours (brand/tokens.json).',
      'Review fix 6.2: the backfill',
      'request-only (owner approves in Plan 3)',
      ' * deletes their own account (owner',
      ' * 2026-11-20). Same-origin JSON only.',
      'The curated list (spec 5.1).',
      '// Unchanged (owner): pods',
      'Last run of each cron job (Admin system health, plan "Ops visibility").',
      "host beyond the plan's CSP",
      ' * Podu Desk intake signature (contract 2026-11-22): hex',
      "it('has the spec indexes', async () => {",
      '/** */',
    ])
      expect(hit(s), s).toBe(true);
    for (const s of [
      'RFC 7208 §4.5',
      'https://vercel.com/docs/domains',
      "import { HOME } from '@/content/site/home/copy';",
      'const r2 = await mkReport(db, p.name);',
      'ledgerlive trezor',
      'await mkPod(owner);',
      "stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M20 6 9 17l-5-5'",
      'looks like a reserved brand/',
      "new Date(`${day}T00:00:00Z`)",
      'const T0 = new Date();',
      "include: ['tests/**/*.test.ts'],",
      '"include": ["next-env.d.ts", "**/*.ts", "**/*.tsx"],',
      "'Your plan limits how many domains a project can have.',",
      'const spec = (job: string) => CRON_JOBS.find((j) => j.job === job)!;',
      '/** Pods scanned per run. */',
    ])
      expect(hit(s), s).toBe(false);
  });
});
