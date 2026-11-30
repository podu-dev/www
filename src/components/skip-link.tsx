import { SITE } from '@/content';
import s from './skip-link.module.css';

export function SkipLink() {
  return (
    <a href="#main" className={s.skip}>
      {SITE.chrome.skipLink}
    </a>
  );
}
