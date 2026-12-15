import btn from '@/components/button.module.css';
import { PolicyPage } from '@/components/policy-page';
import { ReportLink } from '@/components/report-link';
import { SmartLink } from '@/components/smart-link';
import { POLICIES, policyBySlug } from '@/content';
import { pageMetadata } from '@/lib/seo';
import s from './abuse.module.css';

const policy = policyBySlug('abuse');
const R = POLICIES.abuseReport;

export const metadata = pageMetadata({ path: policy.path, ...policy.page });

/** /abuse: the policy, with the report box. The form itself lives on the dashboard (/report). */
export default function AbusePage() {
  return (
    <PolicyPage policy={policy} extra={{ id: R.id, label: R.title }}>
      <section id={R.id} className={s.report} aria-labelledby="report-title">
        <div className={s.reportHead}>
          <h2 id="report-title">{R.title}</h2>
          <p className={s.muted}>{R.note}</p>
        </div>
        <p className={s.action}>
          <ReportLink className={btn.primary}>
            {R.formLink}
          </ReportLink>
        </p>
        {/* The hairline spans the panel; the line of text in it keeps to the measure. */}
        <div className={s.alt}>
          <p>
            {R.email.before} <SmartLink href={`mailto:${R.email.address}`}>{R.email.address}</SmartLink>
            {R.email.middle} <SmartLink href={R.email.link.href}>{R.email.link.text}</SmartLink>
            {R.email.after}
          </p>
        </div>
      </section>
    </PolicyPage>
  );
}
