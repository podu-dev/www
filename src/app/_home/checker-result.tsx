import { Fragment, useEffect, useLayoutEffect, useRef, type ReactNode, type RefObject } from 'react';
import btn from '@/components/button.module.css';
import { SmartLink } from '@/components/smart-link';
import type { Checker } from '@/content/types';
import { invalidReason, nameTemplate, showTakenHint, suggestionPieces, type Result } from '@/lib/checker';
import { cutNameWidth } from '@/lib/cut-fit';
import { LastWords } from '@/components/last-words';
import { messageLines } from '@/lib/message-lines';
import styles from './name-checker.module.css';

type Props = { result: Result; copy: Checker; onRetry: () => void };

/**
 * The visual copy of a pod address on one line: when space runs out the name is cut with an ellipsis and `.podu.dev`
 * still shows; the whole address is in a tooltip. Always aria-hidden: whoever renders it also gives screen readers
 * the full address (an sr-only copy, a sentence, or the link's aria-label). `plain` takes the surrounding colour
 * (inside a filled button); otherwise the name is pea-text and the suffix muted.
 */
function CutAddress({ name, suffix, plain = false }: { name: string; suffix: string; plain?: boolean }) {
  return (
    <span className={plain ? `${styles.addr} ${styles.addrPlain}` : styles.addr} title={`${name}${suffix}`} aria-hidden="true">
      <span className={styles.addrName}>{name}</span>
      <span className={styles.addrSuffix}>{suffix}</span>
    </span>
  );
}

/** A cut address inside running text: screen readers get the full address as one word. */
function Address({ name, suffix }: { name: string; suffix: string }) {
  return (
    <>
      <span className="sr-only">{`${name}${suffix}`}</span>
      <CutAddress name={name} suffix={suffix} />
    </>
  );
}

/** An address that wraps instead of being cut (for lines that may take more than one row). */
function WrapAddress({ name, suffix }: { name: string; suffix: string }) {
  return (
    <span className={styles.wrapAddr}>
      <span className={styles.addrNameText}>{name}</span>
      <span className={styles.addrSuffix}>{suffix}</span>
    </span>
  );
}

type AddressMode = 'cut' | 'visual' | 'wrap';

/** Punctuation that ends a sentence or clause right after a suggested name. */
const TRAILING = /^[.,;:!?)]+/;

/**
 * A suggested name (`{name}-dev`) in monospace, as one token (`.token`, nowrap): it moves to the next line whole. Only
 * a token wider than the whole line (marked `data-long` by useLongTokens) wraps, and then only after a hyphen of the
 * name (a <wbr> there, shown only when marked); the name's last segment, what follows it and the punctuation after it
 * (`glue`) stay together ("abcde-dev", "abcdeapp."), so no scrap or full stop ends up alone. A single segment wider
 * than the line (`data-wide`) still breaks anywhere (overflow-wrap) rather than overflow.
 */
function Suggestion({ name, rest, glue }: { name: string; rest: string; glue: string }) {
  const { head, tail } = suggestionPieces(name, rest);
  return (
    <span data-token="" className={styles.token}>
      {head.map((piece, i) => (
        <Fragment key={i}>
          <span className={styles.mono}>{piece}</span>
          <wbr />
        </Fragment>
      ))}
      <span className="keep">
        <span className={styles.mono}>{tail}</span>
        {glue}
      </span>
    </span>
  );
}

/**
 * Marks each suggestion in `ref` that is wider than its line `data-long`, so it may wrap (Suggestion), and `data-wide`
 * when even its kept last segment is. Before paint,
 * again when the window width changes and once the fonts are in. Only the width matters, so a window resize is the
 * trigger (a ResizeObserver on the line would see the height this changes).
 */
function useLongTokens(ref: RefObject<HTMLElement | null>) {
  useBrowserLayoutEffect(() => {
    const line = ref.current;
    if (!line) return;
    let width = -1;
    const mark = (force = false) => {
      if (!force && window.innerWidth === width) return;
      width = window.innerWidth;
      const tokens = [...line.querySelectorAll<HTMLElement>('[data-token]')];
      for (const t of tokens) {
        delete t.dataset.long;
        delete t.dataset.wide;
      }
      const room = line.clientWidth;
      if (room <= 0) return;
      // Read every width first, then write: one layout for all tokens.
      const sizes = tokens.map((t) => ({ t, token: t.getBoundingClientRect().width, tail: t.querySelector(':scope > .keep')?.getBoundingClientRect().width ?? 0 }));
      for (const { t, token, tail } of sizes) {
        if (token > room) t.dataset.long = '';
        // Its last segment alone is wider than the line: that segment may break anywhere too.
        if (tail > room) t.dataset.wide = '';
      }
    };
    const onResize = () => mark();
    mark(true);
    // fonts.ready never rejects (it settles once loading is done).
    void document.fonts?.ready.then(() => mark(true));
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  });
}

/** Words that end a sentence: the last three stay on one line, so a wrapped title never ends on two words alone. */
function SentenceEnd({ text }: { text: string }) {
  return <LastWords text={text} words={3} />;
}

/**
 * A content template with `{name}` filled in. A name followed by `.podu.dev` becomes an address (`cut`: cut, with a
 * spoken copy; `visual`: cut only, for an aria-hidden or aria-labelled container; `wrap`: wraps, never cut); another
 * variation (`{name}-dev`) is a Suggestion. Text parts are spans marked lead/tail, so a one-line container keeps
 * them whole while only the address gives way.
 */
function Templated(props: { template: string; name: string; suffix: string; mode?: AddressMode; plain?: boolean }) {
  const { template, name, suffix, mode = 'cut', plain = false } = props;
  const parts = nameTemplate(template, name);
  /** Punctuation taken from the start of a text part by the suggestion before it. */
  const taken = parts.map((part, i) => {
    const prev = parts[i - 1];
    if (part.kind !== 'text' || !prev || prev.kind !== 'name' || prev.rest === suffix) return '';
    return TRAILING.exec(part.text)?.[0] ?? '';
  });
  return parts.map((part, i) => {
    if (part.kind === 'text') {
      const text = part.text.slice(taken[i].length);
      return text ? (
        <span key={i} data-part={i === 0 ? 'lead' : 'tail'}>
          {text}
        </span>
      ) : null;
    }
    if (part.rest === suffix) {
      if (mode === 'wrap') return <WrapAddress key={i} name={part.name} suffix={suffix} />;
      if (mode === 'visual') return <CutAddress key={i} name={part.name} suffix={suffix} plain={plain} />;
      return <Address key={i} name={part.name} suffix={suffix} />;
    }
    return <Suggestion key={i} name={part.name} rest={part.rest} glue={taken[i + 1] ?? ''} />;
  });
}

const fill = (template: string, name: string) => template.split('{name}').join(name);

// Runs before paint in the browser; on the server there is nothing to lay out.
const useBrowserLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect;

/**
 * Fits the cut name on a one-line title to whole characters of the room the line leaves it (cutNameWidth), so the
 * words after `.podu.dev` follow with their own space and no more. Before paint and on every change of the line's
 * width (or once the fonts are in); the line's height never changes, so nothing below moves. Without layout (or
 * without ResizeObserver) the CSS rounding stays in charge.
 */
function useWholeCharName(lineRef: RefObject<HTMLElement | null>, key: string) {
  useBrowserLayoutEffect(() => {
    const line = lineRef.current;
    const name = line?.querySelector<HTMLElement>(`.${styles.addrName}`);
    const suffix = line?.querySelector<HTMLElement>(`.${styles.addrSuffix}`);
    const addr = name?.parentElement;
    if (!line || !name || !suffix || !addr) return;
    let cancelled = false;
    const fit = () => {
      if (cancelled) return;
      name.style.maxWidth = '';
      const others = [...line.children].filter((c) => c !== addr).reduce((w, c) => w + c.getBoundingClientRect().width, 0);
      const width = cutNameWidth({
        line: line.clientWidth,
        others,
        suffix: suffix.getBoundingClientRect().width,
        suffixChars: suffix.textContent?.length ?? 0,
      });
      // Half a pixel over whole characters: `…` then takes the last cell instead of one more character dropping out.
      if (width !== null) name.style.maxWidth = `${width + 0.5}px`;
    };
    fit();
    // fonts.ready never rejects (it settles once loading is done).
    void document.fonts?.ready.then(fit);
    if (typeof ResizeObserver === 'undefined') return () => void (cancelled = true);
    const ro = new ResizeObserver(fit);
    ro.observe(line);
    return () => {
      cancelled = true;
      ro.disconnect();
    };
  }, [lineRef, key]);
}

type Tone = 'neutral' | 'free' | 'bad';

/** One answer: a status mark, a title line, an optional second line, an optional action, and optional extra rows. */
type AnswerProps = {
  tone: Tone;
  title: ReactNode;
  sub?: ReactNode;
  action?: ReactNode;
  children?: ReactNode;
  /**
   * Keep the title on one line (its address gives way). The visual line is aria-hidden and this sentence is what
   * screen readers read, so it is one sentence rather than a row of separate pieces.
   */
  spoken?: string;
  /** The second line holds names as code tokens (the taken hint): set as plain running text, never balanced. */
  tokenSub?: boolean;
};

function Answer({ tone, title, sub, action, children, spoken, tokenSub = false }: AnswerProps) {
  const lineRef = useRef<HTMLSpanElement>(null);
  const subRef = useRef<HTMLParagraphElement>(null);
  useLongTokens(subRef);
  useWholeCharName(lineRef, spoken ?? '');
  return (
    <div className={styles.box} data-tone={tone}>
      <span className={styles.mark} data-tone={tone} aria-hidden="true" />
      <div className={styles.text}>
        {spoken ? (
          <p className={styles.title}>
            <span className="sr-only">{spoken}</span>
            <span ref={lineRef} className={styles.oneLine} aria-hidden="true">
              {title}
            </span>
          </p>
        ) : (
          <p className={styles.title}>{title}</p>
        )}
        {/* A space between the lines, so the text reads (and is announced) as two sentences, not "title.Sub". */}
        {sub ? ' ' : null}
        {sub ? <p ref={subRef} className={tokenSub ? `${styles.sub} ${styles.subTokens}` : styles.sub}>
            {typeof sub === 'string' ? <LastWords text={sub} /> : sub}
          </p> : null}
      </div>
      {action ? <div className={styles.action}>{action}</div> : null}
      {children}
    </div>
  );
}

/** The result region's content for each answer of the name check. */
export function CheckerResult({ result, copy: C, onRetry }: Props) {
  switch (result.kind) {
    case 'idle':
      return null;
    case 'checking':
      return (
        <div className={styles.box} data-tone="neutral">
          <span className={styles.spinner} aria-hidden="true" />
          {/* Not the tallest answer, so it may wrap: the address is never cut (no second ellipsis). */}
          <p className={styles.checking}>
            <Templated template={C.checking} name={result.name} suffix={C.suffix} mode="wrap" />
          </p>
        </div>
      );
    case 'free':
      return (
        <Answer
          tone="free"
          spoken={`${result.name}${C.suffix}${C.free.after}`}
          title={
            <>
              <CutAddress name={result.name} suffix={C.suffix} />
              <span data-part="tail">{C.free.after}</span>
            </>
          }
          sub={C.free.sub}
          action={
            <SmartLink
              href={`${C.free.href}${encodeURIComponent(result.name)}`}
              className={`${btn.primary} ${styles.button} ${styles.claim}`}
              title={fill(C.free.claim, result.name)}
              ariaLabel={fill(C.free.claim, result.name)}
            >
              <Templated template={C.free.claim} name={result.name} suffix={C.suffix} mode="visual" plain />
            </SmartLink>
          }
        >
          <div className={styles.preview}>
            <p id="pod-name-preview" className={styles.previewLabel}>
              {C.free.record.label}
            </p>
            <div role="group" aria-labelledby="pod-name-preview" className={styles.record}>
              <span className={styles.recHead}>
                <span className="sr-only">{result.name}</span>
                <span className={styles.recName} title={`${result.name}${C.suffix}`} aria-hidden="true">
                  {result.name}
                </span>
                <span className={styles.recType}>{C.free.record.type}</span>
                <svg className={styles.recArrow} width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M5 12h14M13 6l6 6-6 6" />
                </svg>
              </span>
              <span className={styles.recValue}>{C.free.record.value}</span>
            </div>
          </div>
        </Answer>
      );
    case 'taken':
      return (
        <Answer
          tone="neutral"
          title={
            <>
              <strong>{C.taken.strong}</strong> <Address name={result.name} suffix={C.suffix} />
              <SentenceEnd text={C.taken.after} />
            </>
          }
          sub={showTakenHint(result.name) ? <Templated template={C.taken.hint} name={result.name} suffix={C.suffix} /> : undefined}
          tokenSub
          action={
            <SmartLink href={`${C.taken.href}${encodeURIComponent(result.name)}`} className={`${btn.secondary} ${styles.button}`}>
              {C.taken.lookup}
            </SmartLink>
          }
        />
      );
    case 'request':
      return (
        <Answer
          tone="neutral"
          title={<strong>{C.request.title}</strong>}
          sub={C.request.text}
          action={
            <SmartLink href={`${C.request.href}${encodeURIComponent(result.name)}`} className={`${btn.secondary} ${styles.button}`}>
              {C.request.action}
            </SmartLink>
          }
        />
      );
    case 'reserved':
      return (
        <Answer
          tone="bad"
          title={<strong>{C.reserved.title}</strong>}
          sub={
            <>
              {result.message}{' '}
              <SmartLink href={C.reserved.why.href} className={styles.inlineLink}>
                {C.reserved.why.text}
              </SmartLink>
            </>
          }
        />
      );
    case 'invalid': {
      const reason = invalidReason(result.name);
      if (!reason) return <Answer tone="bad" title={<strong>{result.message}</strong>} />;
      return <Answer tone="bad" title={<strong>{C.invalid[reason].title}</strong>} sub={C.invalid[reason].text} />;
    }
    case 'unreachable':
      return (
        <Answer
          tone="neutral"
          title={<strong>{C.unreachable.title}</strong>}
          sub={C.unreachable.text}
          action={
            <button type="button" className={`${btn.secondary} ${styles.button}`} onClick={onRetry}>
              {C.unreachable.retry}
            </button>
          }
        />
      );
    case 'error': {
      // A refusal such as a 429, in the dashboard's own words: its first sentence bold, the rest under it.
      const { title, sub } = messageLines(result.message);
      return <Answer tone="neutral" title={<strong>{title}</strong>} sub={sub ?? undefined} />;
    }
  }
}
