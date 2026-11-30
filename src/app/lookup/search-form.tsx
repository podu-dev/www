'use client';

import { useState, type FormEvent, type MouseEvent, type RefObject } from 'react';
import type { Lookup } from '@/content/types';
import s from './lookup.module.css';

const fieldWidth = (value: string, placeholder: string) => `calc(${value.length || placeholder.length}ch + 2px)`;

type Props = {
  initial: string;
  copy: Lookup;
  onSearch: (value: string) => void;
  inputRef: RefObject<HTMLInputElement | null>;
  onFocus?: () => void;
};

export function SearchForm({ initial, copy: L, onSearch, inputRef, onFocus }: Props) {
  const [value, setValue] = useState(initial);

  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    onSearch(value);
  }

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
