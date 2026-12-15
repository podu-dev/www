'use client';

import { useEffect, useRef, useState, type ChangeEvent, type FormEvent, type MouseEvent } from 'react';
import checker from '@content/checker.json';
import type { Checker } from '@/content/types';
import { fetchCheck, normaliseName, type Result } from '@/lib/checker';
import { DASH_URL } from '@/lib/dash';
import { useTurnstile } from '@/lib/use-turnstile';
import { CheckerResult } from './checker-result';
import styles from './name-checker.module.css';

const C: Checker = checker;
const IDLE: Result = { kind: 'idle' };

/** Field width: the typed name (or the placeholder) in ch plus room for the caret, so `.podu.dev` follows the name. */
const fieldWidth = (name: string) => `calc(${name.length || C.placeholder.length}ch + 2px)`;

/**
 * The home page name checker: asks the dashboard's POST /api/check from the browser, each check with a fresh invisible
 * Turnstile token (Cloudflare's script loads once someone starts typing).
 */
export function NameChecker() {
  const [name, setName] = useState('');
  const [result, setResult] = useState<Result>(IDLE);
  const inputRef = useRef<HTMLInputElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const inflight = useRef<AbortController | null>(null);
  const turnstile = useTurnstile('check');

  const cancel = () => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
    inflight.current?.abort();
    inflight.current = null;
  };

  useEffect(() => cancel, []);

  async function check(n: string) {
    cancel();
    if (!n) {
      setResult(IDLE);
      return;
    }
    const ctrl = new AbortController();
    inflight.current = ctrl;
    setResult({ kind: 'checking', name: n });
    const next = await fetchCheck(DASH_URL, n, ctrl.signal, turnstile.token);
    if (inflight.current === ctrl) inflight.current = null;
    if (next) setResult(next);
  }

  function onChange(e: ChangeEvent<HTMLInputElement>) {
    const n = normaliseName(e.target.value).slice(0, C.maxLength);
    turnstile.prepare();
    setName(n);
    setResult(IDLE);
    cancel();
    if (n) timer.current = setTimeout(() => void check(n), C.debounceMs);
  }

  function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    void check(name);
  }

  /** Try again unmounts its own button: keep keyboard focus in the checker (on the field) instead of losing it to the page. */
  function retry() {
    inputRef.current?.focus();
    void check(name);
  }

  /** The whole field is one target: a click on the suffix or the empty end puts the caret after the name. */
  function focusField(e: MouseEvent<HTMLDivElement>) {
    const el = inputRef.current;
    if (!el || e.target === el) return;
    el.focus();
    el.setSelectionRange(el.value.length, el.value.length);
  }

  const tone = result.kind === 'free' ? 'free' : result.kind === 'reserved' || result.kind === 'invalid' ? 'bad' : undefined;

  return (
    <form className={styles.form} onSubmit={onSubmit} role="search" aria-label={C.formLabel}>
      <label htmlFor="pod-name" className={styles.label}>
        {C.label}
      </label>
      <div className={styles.bar} data-tone={tone}>
        {/* Clicks only: the input inside is the keyboard target. */}
        <div className={styles.field} onClick={focusField}>
          <input
            ref={inputRef}
            id="pod-name"
            name="name"
            className={styles.input}
            style={{ width: fieldWidth(name) }}
            value={name}
            onChange={onChange}
            onFocus={turnstile.prepare}
            autoComplete="off"
            autoCapitalize="off"
            autoCorrect="off"
            spellCheck={false}
            inputMode="url"
            enterKeyHint="search"
            maxLength={C.maxLength}
            placeholder={C.placeholder}
            aria-describedby="pod-name-hint pod-name-result"
          />
          <span className={styles.suffix} aria-hidden="true">
            {C.suffix}
          </span>
        </div>
        <button type="submit" className={styles.submit}>
          {C.submit}
        </button>
      </div>
      {/* The invisible Turnstile widget; it shows itself only if Cloudflare needs a click. */}
      <div ref={turnstile.ref} className={styles.turnstile} />
      {/*
        One slot holds the hint or a result. From the first keystroke it reserves the height of the tallest answer, so a
        result arriving later never moves the page; it grows in answer to typing only.
      */}
      <div className={styles.slot} data-active={name ? '' : undefined}>
        <p id="pod-name-hint" className={styles.hint} hidden={result.kind !== 'idle'}>
          {C.hint}
        </p>
        <div id="pod-name-result" className={styles.result} aria-live="polite">
          <CheckerResult result={result} copy={C} onRetry={retry} />
        </div>
      </div>
    </form>
  );
}
