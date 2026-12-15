import { NOJS_OPEN, OpenWithoutJs } from '@/components/open-without-js';
import { PlusIcon } from '@/components/plus-icon';
import { LinkLine, Rich } from '@/components/rich';
import { FAQ } from '@/content';
import { groupFaq } from '@/lib/faq-filter';
import { pageMetadata } from '@/lib/seo';
import { FaqBrowser } from './faq-browser';
import s from './faq.module.css';

export const metadata = pageMetadata({ path: FAQ.path, title: FAQ.title, description: FAQ.description });

/** JSON for a <script> tag: `<` escaped so no answer text can close the tag. */
const jsonLd = JSON.stringify(FAQ.jsonLd).replace(/</g, '\\u003c');

const groups = groupFaq(FAQ.items, FAQ.topics);

/**
 * /faq: h1, lede and search; topics as a side list from 1024px and
 * scrolling chips below; the questions grouped by topic as native disclosures, one per question with the question's id,
 * so every answer is in the HTML and shows without JavaScript (OpenWithoutJs). The island (faq-browser.tsx) adds search, the topic
 * filter and deep links on top.
 */
export default function FaqPage() {
  return (
    <article className={s.page} aria-labelledby="faq-title">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd }} />
      <OpenWithoutJs />
      <FaqBrowser
        intro={
          <>
            <h1 id="faq-title" className={s.title}>
              {FAQ.title}
            </h1>
            <p className={s.lede}>
              <Rich parts={FAQ.lead} />
            </p>
          </>
        }
        list={groups.map((g) => (
          <section key={g.id} id={`topic-${g.id}`} data-faq-group={g.id} className={s.group} aria-labelledby={`topic-${g.id}-title`}>
            <h2 id={`topic-${g.id}-title`} className={s.groupTitle}>
              {g.title}
            </h2>
            <div className={s.items}>
              {g.items.map((item) => (
                <details key={item.id} id={item.id} data-faq-item="" data-topic={item.topic} className={s.qa} {...NOJS_OPEN}>
                  <summary className={s.summary}>
                    <span id={`${item.id}-q`}>{item.q}</span>
                    <PlusIcon className={s.icon} />
                  </summary>
                  <div className={s.answer}>
                    {item.a.map((para, i) => (
                      <p key={i}>
                        <Rich parts={para} />
                      </p>
                    ))}
                  </div>
                </details>
              ))}
            </div>
          </section>
        ))}
        more={
          <p className={s.more}>
            <LinkLine line={FAQ.more} />
          </p>
        }
        search={FAQ.search}
        topicsLabel={FAQ.topicsLabel}
        allTopics={FAQ.allTopics}
        topics={groups.map((g) => ({ id: g.id, title: g.title, count: g.items.length }))}
        total={FAQ.items.length}
        noMatch={FAQ.noMatch}
      />
    </article>
  );
}
