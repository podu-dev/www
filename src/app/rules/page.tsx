import { DocLayout } from '@/components/doc-layout';
import { LinkLine, Rich } from '@/components/rich';
import { ReportLink } from '@/components/report-link';
import { ScrollBox } from '@/components/scroll-box';
import { SmartLink } from '@/components/smart-link';
import { RULES as R } from '@/content';
import type { Parts } from '@/content/types';
import type { ReactNode } from 'react';
import { pageMetadata } from '@/lib/seo';
import s from './rules.module.css';

export const metadata = pageMetadata({ path: R.path, title: R.title, description: R.description });

function title(id: string): string {
  const section = R.sections.find((x) => x.id === id);
  if (!section) throw new Error(`content/rules.json has no section "${id}"`);
  return section.title;
}

/** A section of the page: its h2 comes from the content's section list, so "On this page" and the headings agree. */
function Section({ id, className, children }: { id: string; className?: string; children: ReactNode }) {
  return (
    <section id={id} className={className} aria-labelledby={`${id}-title`}>
      <h2 id={`${id}-title`}>{title(id)}</h2>
      {children}
    </section>
  );
}

/** One side of a request checklist: its words as the list's heading and name; the marks are decoration. */
function Checklist({ id, heading, lines, mark }: { id: string; heading: string; lines: Parts[]; mark: 'yes' | 'no' }) {
  return (
    <div className={s.side}>
      <h4 id={id} className={s.sideTitle}>
        {heading}
      </h4>
      <ul className={s.checks} aria-labelledby={id} data-mark={mark}>
        {lines.map((line, i) => (
          <li key={i}>
            <Rich parts={line} />
          </li>
        ))}
      </ul>
    </div>
  );
}

export default function RulesPage() {
  return (
    <DocLayout
      title={R.title}
      lede={<Rich parts={R.lead} codeAsSpan codeClassName={s.code} />}
      toc={{ title: R.tocTitle, items: R.sections.map(({ id, title: t }) => ({ id, title: t })) }}
    >
      <Section id="acceptable-use">
        <ul className={s.rules}>
          {R.notAllowed.map(({ title: rule, text }) => (
            <li key={rule}>
              <strong className={s.ruleTitle}>{rule}</strong> <span className={s.muted}>{text}</span>
            </li>
          ))}
        </ul>
        <p className={s.more}>
          <SmartLink href={R.acceptableUseLink.href}>{R.acceptableUseLink.text}</SmartLink>
        </p>
      </Section>

      <Section id="limits">
        <p className={s.muted}>{R.limitsIntro}</p>
        {/* Scrolls inside its box if the table is ever wider than the screen; focusable only then. */}
        <ScrollBox className={s.tableBox} labelledBy="limits-caption">
          <table className={s.table}>
            <caption id="limits-caption" className="sr-only">
              {R.limitsTable.caption}
            </caption>
            <thead>
              <tr>
                <th scope="col">{R.limitsTable.what}</th>
                <th scope="col">{R.limitsTable.limit}</th>
              </tr>
            </thead>
            <tbody>
              {R.limits.map((row) => (
                <tr key={row.what}>
                  <th scope="row">{row.what}</th>
                  <td>
                    <Rich parts={row.limit} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </ScrollBox>
      </Section>

      <Section id="requests">
        <p className={s.muted}>
          {R.requestsIntro} {R.requestReview}
        </p>
        {R.checklists.map((c) => (
          <div key={c.id} id={`requests-${c.id}`} className={s.request}>
            <h3>{c.title}</h3>
            <div className={s.sides}>
              <Checklist id={`requests-${c.id}-accepted`} heading={R.acceptedTitle} lines={c.accepted} mark="yes" />
              <Checklist id={`requests-${c.id}-refused`} heading={R.refusedTitle} lines={c.refused} mark="no" />
            </div>
            <p className={s.muted}>
              <Rich parts={c.after} />
            </p>
          </div>
        ))}
      </Section>

      {/* The paragraph names every official site itself, so no separate list repeats them. */}
      <Section id="official-names">
        <p className={s.muted}>
          <Rich parts={R.officialNames.text} />
        </p>
      </Section>

      <Section id="policies">
        <ul className={s.policies}>
          {R.policySummaries.map((p) => (
            <li key={p.id} id={p.id} className={s.policy}>
              <h3 className={s.policyTitle}>
                <SmartLink href={p.href} className={s.policyLink}>
                  {p.title}
                </SmartLink>
              </h3>
              <p className={s.muted}>
                <Rich parts={p.text} />
              </p>
            </li>
          ))}
        </ul>
      </Section>

      <Section id="open-source">
        <p className={s.muted}>{R.openIntro}</p>
        <ul>
          {R.open.map((line) => (
            <li key={line}>{line}</li>
          ))}
          <li>
            <LinkLine line={R.openCode} />
          </li>
          <li>
            <LinkLine line={R.openPolicies} />
          </li>
        </ul>
        <p className={s.more}>
          <SmartLink href={R.lookupLink.href}>{R.lookupLink.text}</SmartLink>
        </p>
      </Section>

      <Section id="report" className={s.report}>
        <p className={s.muted}>{R.reportMoved}</p>
        <p className={s.more}>
          <ReportLink>{R.reportLink.text}</ReportLink>
        </p>
      </Section>
    </DocLayout>
  );
}
