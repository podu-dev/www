import btn from '@/components/button.module.css';
import { LastWords } from '@/components/last-words';
import { SmartLink } from '@/components/smart-link';
import type { Lookup } from '@/content/types';
import type { LookupOutcome } from '@/lib/lookup-types';
import { Address, Templated, fill } from './address';
import { PodRecord } from './pod-record';
import s from './lookup.module.css';

type Found = Extract<LookupOutcome, { kind: 'pod' | 'check' }>;

/**
 * What a lookup found: the pod's public record, or what the name check says when nobody has it. `reservedTitle` is the
 * name check's title for a reserved name (content/checker.json), shown above its message as on the home page.
 */
export function Result({ outcome, copy: L, reservedTitle }: { outcome: Found; copy: Lookup; reservedTitle: string }) {
  if (outcome.kind === 'pod') return <PodRecord pod={outcome.pod} copy={L} />;
  const R = L.result;
  const { name, check } = outcome;
  if (check.status === 'free') {
    const claim = fill(R.free.claim, name);
    return (
      <section aria-label={R.regionLabel} className={s.empty}>
        <p className={s.emptyText}>
          <Templated template={R.free.empty} name={name} suffix={L.suffix} />
        </p>
        <SmartLink href={`${R.free.href}${encodeURIComponent(name)}`} className={`${btn.primary} ${s.claim}`} title={claim} ariaLabel={claim}>
          <Templated template={R.free.claim} name={name} suffix={L.suffix} cut />
        </SmartLink>
      </section>
    );
  }
  // Request, reserved, invalid (and a taken answer, which a lookup normally gets as a pod): the check's own words.
  return (
    <section aria-label={R.regionLabel} className={`${s.card} ${s.quiet}`}>
      <span className={s.mark} aria-hidden="true" />
      <div className={s.quietText}>
        {check.status !== 'invalid' && (
          <h2 className={s.quietName}>
            <Address name={name} suffix={L.suffix} />
          </h2>
        )}
        {check.status === 'reserved' ? (
          <>
            <p>
              <strong className={s.errorTitle}>{reservedTitle}</strong>
            </p>
            {check.message ? ' ' : null}
            {check.message ? (
              <p className={s.errorSub}>
                <LastWords text={check.message} />
              </p>
            ) : null}
          </>
        ) : check.message ? (
          <p>{check.message}</p>
        ) : null}
      </div>
    </section>
  );
}
