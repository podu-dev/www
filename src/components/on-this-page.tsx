import { PlusIcon } from './plus-icon';
import s from './on-this-page.module.css';

export type TocItem = { id: string; title: string };

/** The class for a page's sticky side column holding the sidebar list (and anything under it). */
export const stickyColumnClass = s.stickyColumn;

type Props = {
  /** The list's name, e.g. "On this page". */
  title: string;
  /** The page's sections in order: `id` is the heading's id. */
  items: readonly TocItem[];
  /**
   * `sidebar`: an open list for a side column (the page makes it sticky). `disclosure`: a closed `<details>` for the
   * top of the page on phones and tablets. Pages render both and show one per width with CSS.
   */
  variant: 'sidebar' | 'disclosure';
  className?: string;
};

/**
 * "On this page": in-page links to a page's sections, rendered on the server and readable without JavaScript.
 * Render `<TocHighlight ids={…} />` once on the page to mark the current section in every copy of the list.
 */
export function OnThisPage({ title, items, variant, className }: Props) {
  const list = (
    <ol className={s.list}>
      {items.map((item) => (
        <li key={item.id}>
          <a href={`#${item.id}`} className={s.link} data-toc-link="">
            {item.title}
          </a>
        </li>
      ))}
    </ol>
  );
  const cls = (base: string) => (className ? `${base} ${className}` : base);

  if (variant === 'disclosure') {
    return (
      <nav aria-label={title} className={cls(s.disclosure)}>
        <details className={s.details} data-toc="">
          <summary className={s.summary}>
            <span>{title}</span>
            <PlusIcon className={s.icon} />
          </summary>
          {list}
        </details>
      </nav>
    );
  }
  return (
    <nav aria-label={title} className={cls(s.sidebar)}>
      <p className={s.title} aria-hidden="true">
        {title}
      </p>
      {list}
    </nav>
  );
}
