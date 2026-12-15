/**
 * The width for a cut pod name on a one-line answer ("<name>.podu.dev is free."), in whole monospace characters.
 *
 * CSS alone can round the name down to whole characters only against the address's own box, which the line gives
 * whatever is left after the words that follow it; the fraction of a character left over then shows as extra space
 * between `.podu.dev` and those words. Measured instead: the room is the line's width less the words around the
 * address and the suffix, and the name gets as many whole characters as fit, with half a pixel to spare. The character
 * advance is read off the suffix (all monospace). Null when nothing was measured (no layout yet).
 */
export function cutNameWidth(m: { line: number; others: number; suffix: number; suffixChars: number }): number | null {
  if (m.line <= 0 || m.suffix <= 0 || m.suffixChars <= 0) return null;
  const advance = m.suffix / m.suffixChars;
  const room = m.line - m.others - m.suffix - 0.5;
  return Math.max(1, Math.floor(room / advance)) * advance;
}
