import { SITE } from '@/content';
import s from './skip-link.module.css';

/** The first focusable element on every page: jumps past the header to the main content. */
export function SkipLink() {
  return (
    <a href="#main" className={s.skip}>
      {SITE.chrome.skipLink}
    </a>
  );
}
