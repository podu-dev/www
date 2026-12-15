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
/** "Checking {name}.podu.dev…": the name check's words for an answer on its way. */
const CHECKING: string = checkerJson.checking;
/** "This name can't be claimed.": the name check's title for a reserved name. */
const RESERVED_TITLE: string = checkerJson.reserved.title;
/** The lookup didn't answer: its title, the line under it and "Try again". */
const UNREACHABLE = L.result.unreachable;
/** The site name for the title; kept here so the client bundle doesn't load site.json. */
const SITE_NAME = 'Podu';

/**
 * The lookup form and its result. `raw` is the `?name=` of the URL (null when there is none). Submitting puts the
 * name in the URL (so back and forward move between lookups); submitting the name already shown asks again (a
 * retry). The result is fetched from the dashboard after load (POST, with a fresh invisible Turnstile token). Before a
 * search, a help line gives an example name.
 */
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

  /** Try again unmounts its own button: keep keyboard focus in the lookup (on the field) instead of losing it to the page. */
  function retry() {
    fieldRef.current?.focus();
    setAttempt((a) => a + 1);
  }

  return (
    <>
      <SearchForm key={name} initial={name} copy={L} onSearch={search} inputRef={fieldRef} onFocus={turnstile.prepare} />
      {/* The invisible Turnstile widget; it shows itself only if Cloudflare needs a click. */}
      <div ref={turnstile.ref} className={s.turnstile} />
      {!name && <LookupHelp />}
      {/*
        One polite status line that stays in the page: it says "Checking…" and then, in a few words, what was found. The
        card itself is not a live region, so a screen reader doesn't read it all twice.
      */}
      <p id="lookup-announce" role="status" className="sr-only">
        {announcement(state, name, L, CHECKING)}
      </p>
      {/* The result slot: while a name is shown it keeps a minimum height, so the page below doesn't jump between states. */}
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

/** Before a search: an example name (lookup.json `help`). */
function LookupHelp() {
  const h = L.help;
  return (
    <p className={s.help}>
      {h.before} <span className={s.example}>{h.example}</span>
      {h.after}
    </p>
  );
}

/**
 * A refusal from the dashboard (4xx) in its own words, set as the name check's answers are: its first sentence bold, the
 * rest under it, word for word. Try again only where asking again can help (too many lookups), not for a bad name.
 */
function LookupRefusal({ message, onRetry }: { message: string; onRetry?: () => void }) {
  const { title, sub } = messageLines(message);
  return <LookupError title={title} sub={sub} onRetry={onRetry} />;
}

/** An answer the lookup can't show: a bold line, the line under it, and Try again (asks again for the same name). */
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
