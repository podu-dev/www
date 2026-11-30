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

function CutAddress({ name, suffix, plain = false }: { name: string; suffix: string; plain?: boolean }) {
  return (
    <span className={plain ? `${styles.addr} ${styles.addrPlain}` : styles.addr} title={`${name}${suffix}`} aria-hidden="true">
      <span className={styles.addrName}>{name}</span>
      <span className={styles.addrSuffix}>{suffix}</span>
    </span>
  );
}

function Address({ name, suffix }: { name: string; suffix: string }) {
  return (
    <>
      <span className="sr-only">{`${name}${suffix}`}</span>
      <CutAddress name={name} suffix={suffix} />
    </>
  );
}

function WrapAddress({ name, suffix }: { name: string; suffix: string }) {
  return (
    <span className={styles.wrapAddr}>
      <span className={styles.addrNameText}>{name}</span>
      <span className={styles.addrSuffix}>{suffix}</span>
    </span>
  );
}

type AddressMode = 'cut' | 'visual' | 'wrap';

const TRAILING = /^[.,;:!?)]+/;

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
      const sizes = tokens.map((t) => ({ t, token: t.getBoundingClientRect().width, tail: t.querySelector(':scope > .keep')?.getBoundingClientRect().width ?? 0 }));
      for (const { t, token, tail } of sizes) {
        if (token > room) t.dataset.long = '';
        if (tail > room) t.dataset.wide = '';
      }
    };
    const onResize = () => mark();
    mark(true);
    void document.fonts?.ready.then(() => mark(true));
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  });
}

function SentenceEnd({ text }: { text: string }) {
  return <LastWords text={text} words={3} />;
}

function Templated(props: { template: string; name: string; suffix: string; mode?: AddressMode; plain?: boolean }) {
  const { template, name, suffix, mode = 'cut', plain = false } = props;
  const parts = nameTemplate(template, name);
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

const useBrowserLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect;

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
      if (width !== null) name.style.maxWidth = `${width + 0.5}px`;
    };
    fit();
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

type AnswerProps = {
  tone: Tone;
  title: ReactNode;
  sub?: ReactNode;
  action?: ReactNode;
  children?: ReactNode;
  spoken?: string;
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

export function CheckerResult({ result, copy: C, onRetry }: Props) {
  switch (result.kind) {
    case 'idle':
      return null;
    case 'checking':
      return (
        <div className={styles.box} data-tone="neutral">
          <span className={styles.spinner} aria-hidden="true" />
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
      const { title, sub } = messageLines(result.message);
      return <Answer tone="neutral" title={<strong>{title}</strong>} sub={sub ?? undefined} />;
    }
  }
}
