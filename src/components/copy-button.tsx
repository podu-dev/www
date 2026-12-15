'use client';

import { useEffect, useRef, useState } from 'react';
import type { CopyLabels } from '@/content/types';
import s from './copy-button.module.css';

type Props = {
  /** The exact text put on the clipboard. */
  value: string;
  labels: CopyLabels;
  /** The element that shows the value: it describes the button, and it is selected when the clipboard can't be used. */
  targetId?: string;
  className?: string;
  /** Icon-only below 640px (a 44px square), labelled as usual from 640px. Its name is the same label (aria-label). */
  compact?: boolean;
};

/** How long the button says "Copied". */
const DONE_MS = 2000;

/**
 * A small "Copy" button for one value. On success it reads "Copied" for two seconds and a polite status line says so
 * (the label swap alone isn't announced by every screen reader). When the clipboard is missing or refuses (an
 * insecure context, a denied permission), it never claims success: it selects the shown value, so it can be copied by
 * hand, and the status line says `labels.failed`. Both labels share one grid cell, so the width never changes.
 */
export function CopyButton({ value, labels, targetId, className, compact = false }: Props) {
  const [result, setResult] = useState<'idle' | 'done' | 'failed'>('idle');
  const done = result === 'done';
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );

  function selectTarget() {
    const el = targetId ? document.getElementById(targetId) : null;
    const sel = window.getSelection();
    if (!el || !sel) return;
    sel.removeAllRanges();
    sel.selectAllChildren(el);
  }

  async function copy() {
    try {
      if (!navigator.clipboard?.writeText) throw new Error('No clipboard');
      await navigator.clipboard.writeText(value);
    } catch {
      if (timer.current) clearTimeout(timer.current);
      timer.current = null;
      setResult('failed');
      selectTarget();
      return;
    }
    setResult('done');
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      timer.current = null;
      setResult('idle');
    }, DONE_MS);
  }

  return (
    <>
      <button
        type="button"
        className={className ? `${s.button} ${className}` : s.button}
        data-done={done ? '' : undefined}
        data-compact={compact ? '' : undefined}
        aria-label={compact ? (done ? labels.done : labels.idle) : undefined}
        aria-describedby={targetId}
        onClick={() => void copy()}
      >
        <span className={s.icons} aria-hidden="true">
          <svg className={s.copyIcon} width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
            <rect x="8" y="8" width="13" height="13" rx="2" />
            <path d="M16 8V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h3" />
          </svg>
          <svg className={s.doneIcon} width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
            <path d="M20 6 9 17l-5-5" />
          </svg>
        </span>
        <span className={s.labels}>
          <span className={s.idle} aria-hidden={done || undefined}>
            {labels.idle}
          </span>
          <span className={s.done} aria-hidden={!done || undefined}>
            {labels.done}
          </span>
        </span>
      </button>
      <span role="status" className="sr-only">
        {result === 'done' ? labels.done : result === 'failed' ? labels.failed : ''}
      </span>
    </>
  );
}
