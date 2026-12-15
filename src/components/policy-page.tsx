import type { ReactNode } from 'react';
import { POLICIES } from '@/content';
import type { Policy, PolicyBlock } from '@/content/types';
import { DocLayout } from './doc-layout';
import { Rich } from './rich';
import s from './policy-page.module.css';

function Block({ block }: { block: PolicyBlock }) {
  if (block.type === 'paragraph') {
    return (
      <p>
        <Rich parts={block.parts} />
      </p>
    );
  }
  return (
    <ul>
      {block.items.map((item, i) => (
        <li key={i}>
          <Rich parts={item} />
        </li>
      ))}
    </ul>
  );
}

type Extra = { id: string; label: string };

/** A summary longer than this many characters is set as body-large text rather than a lede. */
export const LONG_SUMMARY = 280;

/**
 * One policy page: title, last-updated date and summary; "On this page"; the sections and the licence note.
 * `children` (with `extra`, its entry in "On this page") is placed before the first section, e.g. the report box on
 * /abuse.
 */
export function PolicyPage({ policy, children, extra }: { policy: Policy; children?: ReactNode; extra?: Extra }) {
  const items = [...(extra ? [{ id: extra.id, title: extra.label }] : []), ...policy.sections.map(({ id, heading }) => ({ id, title: heading }))];
  return (
    <DocLayout
      title={policy.title}
      meta={
        <>
          {POLICIES.updatedLabel} <time dateTime={policy.updated}>{policy.updatedText}</time>
        </>
      }
      lede={<Rich parts={policy.summary} />}
      ledeStyle={policy.summary.map((p) => p.text).join('').length > LONG_SUMMARY ? 'summary-long' : 'summary'}
      toc={{ title: POLICIES.tocTitle, items }}
    >
      {children}
      {policy.sections.map((section) => (
        <section key={section.id} id={section.id} aria-labelledby={`${section.id}-title`}>
          <h2 id={`${section.id}-title`}>{section.heading}</h2>
          {section.blocks.map((block, i) => (
            <Block key={i} block={block} />
          ))}
        </section>
      ))}
      <footer className={s.licence}>
        <p>
          <Rich parts={policy.licence} />
        </p>
      </footer>
    </DocLayout>
  );
}
