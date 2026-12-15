import { linkTail } from '@/lib/keep-together';

/**
 * A sentence whose last `words` words stay on one line (two by default), so a wrapped line never ends with one word
 * alone on the next ("like / my-app."). Display only: the text is unchanged.
 */
export function LastWords({ text, words = 2 }: { text: string; words?: number }) {
  const { head, tail } = linkTail(text, words);
  return (
    <>
      {head}
      <span className="keep">{tail}</span>
    </>
  );
}
