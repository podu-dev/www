import type { Metadata } from 'next';
import Link from 'next/link';
import btn from '@/components/button.module.css';
import { LOOKUP, SITE } from '@/content';
import s from './not-found.module.css';

const N = SITE.notFound;

/*
 * Next marks this page noindex itself. No canonical: the layout's (the home page) would claim this page is the home
 * page.
 */
export const metadata: Metadata = { title: N.title, description: N.text, alternates: { canonical: null } };

/**
 * The 404 page: what happened, a pod name lookup and the way home. The lookup is a plain GET form to /lookup, so it
 * works without JavaScript; the field sizes itself to the name with CSS alone. No separate "Look up a pod" link: the
 * form is that lookup.
 */
export default function NotFound() {
  return (
    <div className={s.page}>
      <h1 className={s.title}>{N.heading}</h1>
      <p className={s.text}>{N.text}</p>

      <form role="search" aria-label={LOOKUP.title} method="get" action={LOOKUP.path} className={s.form}>
        <div className={s.bar}>
          <label className={s.field}>
            <span className="sr-only">{LOOKUP.inputLabel}</span>
            <input
              name="name"
              className={s.input}
              autoComplete="off"
              autoCapitalize="off"
              autoCorrect="off"
              spellCheck={false}
              inputMode="url"
              enterKeyHint="search"
              placeholder={LOOKUP.placeholder}
              maxLength={LOOKUP.maxInput}
            />
            <span className={s.suffix} aria-hidden="true">
              {LOOKUP.suffix}
            </span>
          </label>
          <button type="submit" className={s.submit}>
            {LOOKUP.submit}
          </button>
        </div>
      </form>

      <p className={s.links}>
        <Link href={N.home.href} className={btn.secondary}>
          {N.home.text}
        </Link>
      </p>
    </div>
  );
}
