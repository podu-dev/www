'use client';

import { useEffect, useId, useRef, useState } from 'react';
import btn from '@/components/button.module.css';
import { afterLoadAndIdle } from '@/lib/after-load-idle';
import { fetchAnnouncements, seenKey, type Announcement, type AnnouncementLink, type Announcements as Picks } from '@/lib/announcements-api';
import s from './announcement.module.css';

function seen(key: string): boolean {
  try {
    return window.localStorage.getItem(key) === '1';
  } catch {
    return false;
  }
}

function markSeen(key: string): void {
  try {
    window.localStorage.setItem(key, '1');
  } catch {
    // Storage blocked (private window): the popup may show again next visit. Harmless.
  }
}

function Link({ link, className }: { link: AnnouncementLink; className: string }) {
  return (
    <a href={link.href} rel={link.rel} className={className}>
      {link.text}
    </a>
  );
}

/** Calendar (info) or alert (warning), 16px, decorative. */
function ToneIcon({ tone }: { tone: Announcement['tone'] }) {
  return (
    <svg className={s.icon} width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {tone === 'warning' ? (
        <>
          <path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3" />
          <path d="M12 9v4" />
          <path d="M12 17h.01" />
        </>
      ) : (
        <>
          <rect width="18" height="18" x="3" y="4" rx="2" ry="2" />
          <path d="M16 2v4M8 2v4M3 10h18" />
        </>
      )}
    </svg>
  );
}

/**
 * The bar: a quiet band above the header, in the page flow (the sticky header still sticks below it once scrolled).
 * It can't be closed and is a static note (no live region). The title is bold and the text follows; phones show the
 * title only, while screen readers always get both. Everything is rendered as text.
 */
function Bar({ a }: { a: Announcement }) {
  return (
    <aside className={a.tone === 'warning' ? `${s.bar} ${s.warning}` : s.bar} aria-label="Announcement" data-tone={a.tone}>
      <p className={s.barText}>
        <ToneIcon tone={a.tone} />
        <span className={s.barLine}>
          <b>{a.title}</b>
          {a.body && <span className={s.barBody}> {a.body}</span>}
        </span>
        {a.link && <Link link={a.link} className={s.barLink} />}
      </p>
    </aside>
  );
}

/**
 * The popup: a native modal <dialog> (focus moves to Close, Escape closes, the page behind is inert), opened as soon
 * as it arrives, which is already after load and an idle moment. A show-once popup is remembered in this browser when
 * closed and stays closed until the message is edited; any other opens on every page load.
 */
function Popup({ a }: { a: Announcement }) {
  const ref = useRef<HTMLDialogElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const titleId = useId();
  const key = seenKey(a.id, a.version);
  const [skip] = useState(() => a.showOnce && seen(key));

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog || dialog.open || typeof dialog.showModal !== 'function') return;
    dialog.showModal();
    // showModal focuses the first focusable element (the link, if any); the Close button is the safe first stop.
    closeRef.current?.focus();
  }, []);

  if (skip) return null;
  const warning = a.tone === 'warning';
  return (
    <dialog ref={ref} className={s.dialog} aria-labelledby={titleId} data-tone={a.tone} onClose={() => a.showOnce && markSeen(key)}>
      <p className={warning ? `${s.kicker} ${s.kickerWarning}` : s.kicker}>{warning ? 'Important' : 'Announcement'}</p>
      <h2 id={titleId} className={s.title}>
        {a.title}
      </h2>
      {a.body && <p className={s.body}>{a.body}</p>}
      {a.link && (
        <p className={s.linkLine}>
          <Link link={a.link} className={s.link} />
        </p>
      )}
      <form method="dialog" className={s.actions}>
        <button ref={closeRef} type="submit" className={btn.primary}>
          Close
        </button>
      </form>
    </dialog>
  );
}

/**
 * The dashboard's current bar and popup for www, asked for after the page has loaded and the browser is idle. Nothing
 * is drawn until the answer arrives; a failed, slow or odd answer draws nothing.
 */
export function Announcements() {
  const [picks, setPicks] = useState<Picks | null>(null);

  useEffect(() => {
    const ctl = new AbortController();
    const cancel = afterLoadAndIdle(() => {
      void fetchAnnouncements(ctl.signal).then((p) => {
        if (!ctl.signal.aborted) setPicks(p);
      });
    });
    return () => {
      cancel();
      ctl.abort();
    };
  }, []);

  if (!picks) return null;
  return (
    <>
      {picks.bar && <Bar a={picks.bar} />}
      {picks.popup && <Popup key={seenKey(picks.popup.id, picks.popup.version)} a={picks.popup} />}
    </>
  );
}
