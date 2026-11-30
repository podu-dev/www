import { linkTail } from '@/lib/keep-together';

export function LastWords({ text, words = 2 }: { text: string; words?: number }) {
  const { head, tail } = linkTail(text, words);
  return (
    <>
      {head}
      <span className="keep">{tail}</span>
    </>
  );
}
