import { PlusIcon } from './plus-icon';
import s from './on-this-page.module.css';

export type TocItem = { id: string; title: string };

export const stickyColumnClass = s.stickyColumn;

type Props = {
  title: string;
  items: readonly TocItem[];
  variant: 'sidebar' | 'disclosure';
  className?: string;
};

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
