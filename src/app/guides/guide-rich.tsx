import { CodeToken } from '@/components/code-token';
import { Rich } from '@/components/rich';
import type { Parts } from '@/content/types';
import s from './guides.module.css';

/** A word of inline code up to this many characters never breaks inside (it fits a 320px phone step). */
const SHORT_WORD = 22;
/** A longer word up to this many characters fits a full guide line from 640px: there it keeps together too (`fit`). */
const FIT_WORD = 48;

/**
 * Inline code whose words keep together: each short word (`--nginx`, `_acme-challenge`) is unbreakable, so a line
 * breaks at the spaces between words, never at a hyphen inside one. A longer token is unbreakable from 640px when it
 * fits a line there (it moves to the next line whole); on phones it breaks before "/" or ".", after "=" or ",", then
 * after a hyphen (CodeToken), never inside a label, and anywhere as a last resort, so it never makes the page scroll
 * sideways. The text (and what gets
 * copied) is unchanged.
 */
export function GuideCode({ text }: { text: string }) {
  return (
    <code>
      {text.split(/( +)/).map((word, i) =>
        !word.trim() ? (
          word
        ) : word.length <= SHORT_WORD ? (
          <span key={i} className={s.word}>
            {word}
          </span>
        ) : (
          <span key={i} className={word.length <= FIT_WORD ? s.fit : undefined}>
            <CodeToken text={word} />
          </span>
        ),
      )}
    </code>
  );
}

/** Rich text for the guides: as `Rich`, with inline code from `GuideCode`. */
export function GuideRich({ parts }: { parts: Parts }) {
  return parts.map((part, i) => (part.kind === 'code' ? <GuideCode key={i} text={part.text} /> : <Rich key={i} parts={[part]} />));
}
