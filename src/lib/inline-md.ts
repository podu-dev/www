import type { Part } from '@/content/types';

/** Rich text for the www-only guide texts: the exported parts plus bold and emphasis. */
export type MdPart = Part | { kind: 'strong'; text: string } | { kind: 'em'; text: string };
export type MdParts = MdPart[];

/** `code`, **bold**, *emphasis* and [text](href), in that order of precedence; nothing nests. */
const TOKEN = /`([^`]+)`|\*\*(.+?)\*\*|\*([^*\s][^*]*?)\*|\[([^\]]+)\]\(([^)\s]+)\)/g;

/** Straight apostrophes in prose become typographic ones, as in the exported content. Code keeps its characters. */
const prose = (text: string) => text.replace(/'/g, '’');

/**
 * A line of guide text written with a small part of Markdown, as parts. Kept as Markdown in the source so the text
 * reads as it does on the page; parsed once at build time. Code is left exactly as written.
 */
export function md(source: string): MdParts {
  const out: MdParts = [];
  let at = 0;
  for (const m of source.matchAll(TOKEN)) {
    if (m.index > at) out.push({ kind: 'text', text: prose(source.slice(at, m.index)) });
    if (m[1] !== undefined) out.push({ kind: 'code', text: m[1] });
    else if (m[2] !== undefined) out.push({ kind: 'strong', text: prose(m[2]) });
    else if (m[3] !== undefined) out.push({ kind: 'em', text: prose(m[3]) });
    else out.push({ kind: 'link', text: prose(m[4]), href: m[5] });
    at = m.index + m[0].length;
  }
  if (at < source.length) out.push({ kind: 'text', text: prose(source.slice(at)) });
  return out;
}

/** The words of some parts, as a reader sees them. */
export function mdText(parts: MdParts): string {
  return parts.map((p) => p.text).join('');
}
