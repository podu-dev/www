'use client';

import { useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import checkerJson from '@content/checker.json';
import lookupJson from '@content/lookup.json';
import type { Lookup } from '@/content/types';
import btn from '@/components/button.module.css';
import { LastWords } from '@/components/last-words';
import { lookupName } from '@/lib/lookup-name';
import { messageLines } from '@/lib/message-lines';
import { useTurnstile } from '@/lib/use-turnstile';
import { useLookupHead } from './head-tags';
import { announcement } from './announce';
import { Templated } from './address';
import { Result } from './result';
import { SearchForm } from './search-form';
import { useLookup } from './use-lookup';
import s from './lookup.module.css';

const L: Lookup = lookupJson as Lookup;
const CHECKING: string = checkerJson.checking;
const RESERVED_TITLE: string = checkerJson.reserved.title;
const UNREACHABLE = L.result.unreachable;
const SITE_NAME = 'Podu';

export function LookupClient({ raw }: { raw: string | null }) {
  const router = useRouter();
  const name = lookupName(raw);
  const [attempt, setAttempt] = useState(0);
  const fieldRef = useRef<HTMLInputElement>(null);
  const turnstile = useTurnstile('lookup');
  const state = useLookup(raw ?? '', name !== '', attempt, turnstile.token);
  useLookupHead(name, L.title, SITE_NAME);

  function search(value: string) {
    const next = lookupName(value);
    if (next && next === name) {
      setAttempt((a) => a + 1);
      return;
    }
    router.push(next ? `${L.path}?name=${encodeURIComponent(next)}` : L.path, { scroll: false });
  }

  function retry() {
    fieldRef.current?.focus();
    setAttempt((a) => a + 1);
  }

  return (
    <>
      <SearchForm key={name} initial={name} copy={L} onSearch={search} inputRef={fieldRef} onFocus={turnstile.prepare} />
      <div ref={turnstile.ref} className={s.turnstile} />
      {!name && <LookupHelp />}
      <p id="lookup-announce" role="status" className="sr-only">
        {announcement(state, name, L, CHECKING)}
      </p>
      <div className={s.slot} data-active={name ? '' : undefined}>
        {state.kind === 'loading' && (
          <section aria-label={L.result.regionLabel} aria-busy="true" className={`${s.card} ${s.quiet}`}>
            <span className={s.spinner} aria-hidden="true" />
            <p className={s.quietLine}>
              <Templated template={CHECKING} name={name} suffix={L.suffix} />
            </p>
          </section>
        )}
        {state.kind === 'unreachable' && <LookupError title={UNREACHABLE.title} sub={UNREACHABLE.text} onRetry={retry} />}
        {state.kind === 'error' && <LookupRefusal message={state.message} onRetry={state.retry ? retry : undefined} />}
        {(state.kind === 'pod' || state.kind === 'check') && <Result outcome={state} copy={L} reservedTitle={RESERVED_TITLE} />}
      </div>
    </>
  );
}

function LookupHelp() {
  const h = L.help;
  return (
    <p className={s.help}>
      {h.before} <span className={s.example}>{h.example}</span>
      {h.after}
    </p>
  );
}

function LookupRefusal({ message, onRetry }: { message: string; onRetry?: () => void }) {
  const { title, sub } = messageLines(message);
  return <LookupError title={title} sub={sub} onRetry={onRetry} />;
}

function LookupError({ title, sub, onRetry }: { title: string; sub: string | null; onRetry?: () => void }) {
  return (
    <section aria-label={L.result.regionLabel} className={`${s.card} ${s.quiet}`}>
      <span className={s.mark} aria-hidden="true" />
      <div role="alert" className={s.quietText}>
        <p>
          <strong className={s.errorTitle}>{title}</strong>
        </p>
        {sub ? ' ' : null}
        {sub ? (
          <p className={s.errorSub}>
            <LastWords text={sub} />
          </p>
        ) : null}
      </div>
      {onRetry && (
        <button type="button" className={`${btn.secondary} ${s.retry}`} onClick={onRetry}>
          {UNREACHABLE.retry}
        </button>
      )}
    </section>
  );
}
