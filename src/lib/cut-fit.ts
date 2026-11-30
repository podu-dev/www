export function cutNameWidth(m: { line: number; others: number; suffix: number; suffixChars: number }): number | null {
  if (m.line <= 0 || m.suffix <= 0 || m.suffixChars <= 0) return null;
  const advance = m.suffix / m.suffixChars;
  const room = m.line - m.others - m.suffix - 0.5;
  return Math.max(1, Math.floor(room / advance)) * advance;
}
