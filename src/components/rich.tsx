import type { LinkLine as LinkLineData, Parts } from '@/content/types';
import { splitEmails } from '@/lib/email-split';
import { keepTokens, linkTail } from '@/lib/keep-together';
import { splitPods } from '@/lib/pod-split';
import { EmailText } from './email';
import { PodAddress } from './pod-address';
import { SmartLink } from './smart-link';

type Props = {
  parts: Parts;
  /** Class for code parts, where the surrounding text has no code style of its own. */
  codeClassName?: string;
  /** Render code parts as a plain span (with codeClassName) instead of <code>, as the rules lead does. */
  codeAsSpan?: boolean;
};

/** Running text without email addresses: a pod address in it is shown as one (PodAddress), the rest as Words. */
function Plain({ text }: { text: string }) {
  return splitPods(text).map((p, i) => (p.pod ? <PodAddress key={i} name={p.pod} size="inline" /> : <Words key={i} text={p.text} />));
}

/** Running text without addresses; a token such as "Dhaka-1215", "30-day", "Let's Encrypt" or "Suite 501" stays on one line. */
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

/** Podu's own addresses (support@, privacy@ …), which become mail links wherever they appear in text. */
const OWN_EMAIL = /@podu\.dev$/;

/**
 * Running text. Podu's own email addresses in it are mail links, other addresses stay text; both are kept away from
 * the host's rewriting (SmartLink, EmailText).
 */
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

/** A one-word link text up to this long (a path, an address) fits any line, so it never breaks inside (at a hyphen). */
const KEEP_WORD = 32;

/** A link's words; its last two stay on one line, so the link never leaves one word alone on the next line. */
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

/** Renders exported rich text in order: text, inline code, the example pod address and links. */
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

/** A sentence with one link: `before`, a space, the link, then `after`. */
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
