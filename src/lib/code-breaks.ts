/**
 * Where a code token (a record value, a host's target, a record name) may break on screen. The pieces only add break
 * points and mark parts kept on one line: their text joined is the token, unchanged.
 *
 * In order of preference:
 *  1. at the spaces between words (a word of up to KEEP characters is never broken);
 *  2. in a longer word, before a single "/" (never inside "//") and after "=" or ",";
 *  3. in a part of it still longer than KEEP, BEFORE a ".", so the dot starts the next line (as few of these as
 *     keep every part within KEEP, joined from the end, so "alice.podu.dev" stays together);
 *  4. in a part still longer than KEEP, AFTER a hyphen (after the last of a run like "--"), so a line ends in "-" and
 *     no label is split ("_github-pages-" / "challenge-alice", never "…challenge-al" / "ice").
 * A break is never offered when it would leave 4 characters or fewer at the end of the word or part (no "com", ".git"
 * or "-com" alone on a line). Each part between breaks of up to KEEP characters is kept whole, so a DNS label is not
 * split; a single label longer than KEEP is left to the element's `overflow-wrap: anywhere`, the last resort.
 */
export type CodePiece = { kind: 'text' | 'keep'; text: string } | { kind: 'wbr' };

/** The longest part kept on one line: it fits the narrowest value column (a 320px phone). */
const KEEP = 24;
/** A break must leave more than this many characters after it, to the end of the word. */
const MIN_TAIL = 4;

/** Offsets in `word` where a break may go (the break comes before the character at that offset). */
function majorBreaks(word: string): number[] {
  const at: number[] = [];
  for (let i = 1; i < word.length; i++) {
    const ch = word[i];
    const prev = word[i - 1];
    // Before a single "/": not inside "//", not right after "https:".
    if (ch === '/' && prev !== '/' && prev !== ':' && word[i + 1] !== '/') at.push(i);
    // After "=" or "," (not inside a run of them).
    else if ((prev === '=' || prev === ',') && ch !== '=' && ch !== ',') at.push(i);
  }
  return at;
}

/** Before each "." of a part (not the first character, not inside ".."). */
function dotBreaks(part: string): number[] {
  const at: number[] = [];
  for (let i = 1; i < part.length; i++) if (part[i] === '.' && part[i - 1] !== '.') at.push(i);
  return at;
}

/** Splits `text` at the offsets, dropping any that leave MIN_TAIL characters or fewer before `end`. */
function cut(text: string, offsets: number[], end: number): string[] {
  const out: string[] = [];
  let from = 0;
  for (const o of offsets) {
    if (end - o <= MIN_TAIL) continue;
    out.push(text.slice(from, o));
    from = o;
  }
  out.push(text.slice(from));
  return out;
}

/** Joins neighbouring parts, from the end, while the joined part still fits KEEP: fewer breaks, labels kept together. */
function mergeRight(parts: string[]): string[] {
  const out: string[] = [];
  for (let i = parts.length - 1; i >= 0; i--) {
    if (out.length && parts[i].length + out[0].length <= KEEP) out[0] = parts[i] + out[0];
    else out.unshift(parts[i]);
  }
  return out;
}

/** After each run of hyphens (not at the end of the part). */
function hyphenBreaks(part: string): number[] {
  const at: number[] = [];
  for (let i = 1; i < part.length; i++) if (part[i - 1] === '-' && part[i] !== '-') at.push(i);
  return at;
}

/** A part kept whole if it fits KEEP; otherwise its labels, each kept whole, with a break after each hyphen. */
function partPieces(part: string): CodePiece[] {
  if (part.length <= KEEP) return [{ kind: 'keep', text: part }];
  const pieces: CodePiece[] = [];
  cut(part, hyphenBreaks(part), part.length).forEach((label, i) => {
    if (i > 0) pieces.push({ kind: 'wbr' });
    pieces.push(label.length <= KEEP ? { kind: 'keep', text: label } : { kind: 'text', text: label });
  });
  return pieces;
}

function wordPieces(word: string): CodePiece[] {
  if (word.length <= KEEP) return [{ kind: 'keep', text: word }];
  const parts = cut(word, majorBreaks(word), word.length).flatMap((segment) =>
    segment.length <= KEEP ? [segment] : mergeRight(cut(segment, dotBreaks(segment), segment.length)),
  );
  const pieces: CodePiece[] = [];
  parts.forEach((part, i) => {
    if (i > 0) pieces.push({ kind: 'wbr' });
    pieces.push(...partPieces(part));
  });
  return pieces;
}

export function codePieces(text: string): CodePiece[] {
  const pieces: CodePiece[] = [];
  for (const chunk of text.split(/(\s+)/)) {
    if (!chunk) continue;
    if (/^\s+$/.test(chunk)) pieces.push({ kind: 'text', text: chunk });
    else pieces.push(...wordPieces(chunk));
  }
  return pieces;
}
