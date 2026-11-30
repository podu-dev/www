export type CodePiece = { kind: 'text' | 'keep'; text: string } | { kind: 'wbr' };

const KEEP = 24;
const MIN_TAIL = 4;

function majorBreaks(word: string): number[] {
  const at: number[] = [];
  for (let i = 1; i < word.length; i++) {
    const ch = word[i];
    const prev = word[i - 1];
    if (ch === '/' && prev !== '/' && prev !== ':' && word[i + 1] !== '/') at.push(i);
    else if ((prev === '=' || prev === ',') && ch !== '=' && ch !== ',') at.push(i);
  }
  return at;
}

function dotBreaks(part: string): number[] {
  const at: number[] = [];
  for (let i = 1; i < part.length; i++) if (part[i] === '.' && part[i - 1] !== '.') at.push(i);
  return at;
}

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

function mergeRight(parts: string[]): string[] {
  const out: string[] = [];
  for (let i = parts.length - 1; i >= 0; i--) {
    if (out.length && parts[i].length + out[0].length <= KEEP) out[0] = parts[i] + out[0];
    else out.unshift(parts[i]);
  }
  return out;
}

function hyphenBreaks(part: string): number[] {
  const at: number[] = [];
  for (let i = 1; i < part.length; i++) if (part[i - 1] === '-' && part[i] !== '-') at.push(i);
  return at;
}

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
