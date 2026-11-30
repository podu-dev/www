import type { LinkLine as LinkLineData, Parts } from '@/content/types';
import { splitEmails } from '@/lib/email-split';
import { keepTokens, linkTail } from '@/lib/keep-together';
import { splitPods } from '@/lib/pod-split';
import { EmailText } from './email';
import { PodAddress } from './pod-address';
import { SmartLink } from './smart-link';

type Props = {
  parts: Parts;
  codeClassName?: string;
  codeAsSpan?: boolean;
};

function Plain({ text }: { text: string }) {
  return splitPods(text).map((p, i) => (p.pod ? <PodAddress key={i} name={p.pod} size="inline" /> : <Words key={i} text={p.text} />));
}

function Words({ text }: { text: string }) {
  return keepTokens(text).map((p, i) =>
    p.keep ? (
      <span key={i} className="keep">
        {p.text}
      </span>
    ) : (
      p.text
    ),
  );
}

const OWN_EMAIL = /@podu\.dev$/;

export function Text({ text }: { text: string }) {
  return splitEmails(text).map((p, i) =>
    !p.email ? (
      <Plain key={i} text={p.text} />
    ) : OWN_EMAIL.test(p.text) ? (
      <SmartLink key={i} href={`mailto:${p.text}`}>
        {p.text}
      </SmartLink>
    ) : (
      <EmailText key={i} text={p.text} />
    ),
  );
}

const KEEP_WORD = 32;

function LinkText({ text }: { text: string }) {
  const { head, tail } = linkTail(text);
  if (!head && !/\s/.test(tail)) return tail.length <= KEEP_WORD ? <span className="keep">{tail}</span> : text;
  return (
    <>
      {head}
      <span className="keep">{tail}</span>
    </>
  );
}

export function Rich({ parts, codeClassName, codeAsSpan = false }: Props) {
  return parts.map((part, i) => {
    switch (part.kind) {
      case 'pod':
        return <PodAddress key={i} name={part.name} size="inline" />;
      case 'code':
        return codeAsSpan ? (
          <span key={i} className={codeClassName}>
            {part.text}
          </span>
        ) : (
          <code key={i} className={codeClassName}>
            {part.text}
          </code>
        );
      case 'link':
        return (
          <SmartLink key={i} href={part.href}>
            <LinkText text={part.text} />
          </SmartLink>
        );
      default:
        return <Text key={i} text={part.text} />;
    }
  });
}

export function LinkLine({ line }: { line: LinkLineData }) {
  return (
    <>
      <Text text={line.before} />{' '}
      <SmartLink href={line.link.href}>
        <LinkText text={line.link.text} />
      </SmartLink>
      <Text text={line.after} />
    </>
  );
}
