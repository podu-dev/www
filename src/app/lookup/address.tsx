import { nameTemplate } from '@/lib/checker';
import s from './lookup.module.css';

/**
 * A pod address that wraps when it must (never cut): the name in pea-text, the suffix muted, always monospace. The
 * coloured halves are aria-hidden and screen readers get the address as one word from an sr-only copy.
 */
export function Address({ name, suffix }: { name: string; suffix: string }) {
  return (
    <>
      <span className="sr-only">{`${name}${suffix}`}</span>
      <span className={s.addr} aria-hidden="true">
        <span className={s.addrName}>{name}</span>
        <span className={s.addrSuffix}>{suffix}</span>
      </span>
    </>
  );
}

/**
 * The visual copy of a pod address on one line, for a button: the name gives way with an ellipsis and the suffix
 * always shows. aria-hidden: the button carries the full words in its aria-label.
 */
export function CutAddress({ name, suffix }: { name: string; suffix: string }) {
  return (
    <span className={s.cut} aria-hidden="true">
      <span className={s.cutName}>{name}</span>
      <span className={s.cutSuffix}>{suffix}</span>
    </span>
  );
}

/** A content template with `{name}` filled in; `{name}.podu.dev` becomes an address (`cut` for one-line buttons). */
export function Templated({ template, name, suffix, cut = false }: { template: string; name: string; suffix: string; cut?: boolean }) {
  return nameTemplate(template, name).map((part, i) => {
    if (part.kind === 'text') {
      return (
        <span key={i} className={s.part}>
          {part.text}
        </span>
      );
    }
    if (part.rest === suffix) {
      return cut ? <CutAddress key={i} name={part.name} suffix={suffix} /> : <Address key={i} name={part.name} suffix={suffix} />;
    }
    return (
      <span key={i} className={s.addr}>
        {part.name}
        {part.rest}
      </span>
    );
  });
}

/** `{name}` filled in, as plain text (titles and accessible names). */
export const fill = (template: string, name: string) => template.split('{name}').join(name);
