import { CodeToken } from '@/components/code-token';
import { Rich } from '@/components/rich';
import type { Parts } from '@/content/types';
import s from './guides.module.css';

const SHORT_WORD = 22;
const FIT_WORD = 48;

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

export function GuideRich({ parts }: { parts: Parts }) {
  return parts.map((part, i) => (part.kind === 'code' ? <GuideCode key={i} text={part.text} /> : <Rich key={i} parts={[part]} />));
}
