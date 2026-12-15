import { codePieces } from '@/lib/code-breaks';

/**
 * A code token's text with line-break hints (lib/code-breaks.ts): a line breaks at a space first; in a word longer
 * than 24 characters, before a single "/" or after "=" or ","; then before a "."; then after a hyphen. Each part of
 * up to 24 characters is kept on one line, so a DNS label is never split, and no break leaves 4 characters or fewer
 * at the end. Only <wbr> and spans are added, so the text (what a reader selects and copies) is unchanged. Render it
 * inside a <code> (or any mono element); the element keeps `overflow-wrap: anywhere` as the last resort.
 */
export function CodeToken({ text }: { text: string }) {
  return codePieces(text).map((p, i) =>
    p.kind === 'wbr' ? (
      <wbr key={i} />
    ) : p.kind === 'keep' ? (
      <span key={i} className="keep">
        {p.text}
      </span>
    ) : (
      p.text
    ),
  );
}
