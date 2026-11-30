import { nameTemplate } from '@/lib/checker';
import s from './lookup.module.css';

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

export function CutAddress({ name, suffix }: { name: string; suffix: string }) {
  return (
    <span className={s.cut} aria-hidden="true">
      <span className={s.cutName}>{name}</span>
      <span className={s.cutSuffix}>{suffix}</span>
    </span>
  );
}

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

export const fill = (template: string, name: string) => template.split('{name}').join(name);
