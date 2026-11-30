'use client';

import { useEffect, useRef, useState } from 'react';
import type { CopyLabels } from '@/content/types';
import s from './copy-button.module.css';

type Props = {
  value: string;
  labels: CopyLabels;
  targetId?: string;
  className?: string;
  compact?: boolean;
};

const DONE_MS = 2000;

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
