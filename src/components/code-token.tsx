import { codePieces } from '@/lib/code-breaks';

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
