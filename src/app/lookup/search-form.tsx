'use client';

import { useState, type FormEvent, type MouseEvent, type RefObject } from 'react';
import type { Lookup } from '@/content/types';
import s from './lookup.module.css';

/** Field width: what is typed (or the placeholder) in ch plus room for the caret, so `.podu.dev` follows the name. */
const fieldWidth = (value: string, placeholder: string) => `calc(${value.length || placeholder.length}ch + 2px)`;

type Props = {
  initial: string;
  copy: Lookup;
  onSearch: (value: string) => void;
  /** The text field, so the page can put focus back on it (after Try again). */
  inputRef: RefObject<HTMLInputElement | null>;
  /** The field got focus: someone is about to look up (the page starts loading the Turnstile script). */
  onFocus?: () => void;
};

/**
 * The lookup's address field, in the same language as the home checker: one pill holding the name (pea-text) with
 * `.podu.dev` following it, and "Look up" inside the pill on wide screens / under it on phones. It is a plain GET
 * form to /lookup, so it works before (and without) JavaScript; once hydrated, `onSearch` takes over.
 */
export function SearchForm({ initial, copy: L, onSearch, inputRef, onFocus }: Props) {
  const [value, setValue] = useState(initial);

  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    onSearch(value);
  }

  /** The whole field is one target: a click on the suffix or the empty end puts the caret after the name. */
  function focusField(e: MouseEvent<HTMLDivElement>) {
    const el = inputRef.current;
    if (!el || e.target === el) return;
    el.focus();
    el.setSelectionRange(el.value.length, el.value.length);
  }

  return (
    <form role="search" aria-label={L.title} method="get" action="/lookup" className={s.form} onSubmit={submit}>
      <label htmlFor="lookup-name" className="sr-only">
        {L.inputLabel}
      </label>
      <div className={s.bar}>
        {/* Clicks only: the input inside is the keyboard target. */}
        <div className={s.field} onClick={focusField}>
          <input
            ref={inputRef}
            id="lookup-name"
            name="name"
            className={s.input}
            style={{ width: fieldWidth(value, L.placeholder) }}
            value={value}
            onChange={(e) => setValue(e.target.value)}
            onFocus={onFocus}
            autoComplete="off"
            autoCapitalize="off"
            autoCorrect="off"
            spellCheck={false}
            inputMode="url"
            enterKeyHint="search"
            placeholder={L.placeholder}
            maxLength={L.maxInput}
          />
          <span className={s.suffix} aria-hidden="true">
            {L.suffix}
          </span>
        </div>
        <button type="submit" className={s.submit}>
          {L.submit}
        </button>
      </div>
    </form>
  );
}
