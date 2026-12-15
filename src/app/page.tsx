import Link from 'next/link';
import btn from '@/components/button.module.css';
import { NOJS_OPEN, OpenWithoutJs } from '@/components/open-without-js';
import { Rich } from '@/components/rich';
import { SmartLink } from '@/components/smart-link';
import { HOME, LOOKUP, SITE } from '@/content';
import { GITHUB_STAR } from '@/content-www/github-star';
import { homeJsonLd, jsonLd, pageMetadata } from '@/lib/seo';
import { ExamplePod } from './_home/example-pod';
import { HeroPod } from './_home/hero-pod';
import { HostChips } from './_home/host-chips';
import { NameChecker } from './_home/name-checker';
import s from './_home/home.module.css';

export const metadata = pageMetadata({ path: '/' });

const homeLd = jsonLd(homeJsonLd());

/** Plus icon (Lucide `plus`, 20px, 1.5 stroke); turns into a cross when its question is open. */
function PlusIcon() {
  return (
    <svg className={s.qaIcon} width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 5v14M5 12h14" />
    </svg>
  );
}

/**
 * The home page. Only the name checker is a client island; every section is rendered at build time. Content eyebrows
 * and step tags are not shown (the plan drops ALL-CAPS eyebrows; the ordered list carries the step numbers).
 */
export default function Home() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: homeLd }} />
      <section className={s.hero} aria-labelledby="hero-title">
        <h1 id="hero-title" className={s.heroTitle}>
          {HOME.hero.title}
        </h1>
        <p className={s.lede}>{HOME.hero.lead}</p>
        {SITE.earlyAccessNote && (
          <p className={s.earlyAccess}>
            <span className={s.earlyBadge}>Early access</span>
            <span>{SITE.earlyAccessNote.replace(/^Early access: /, '')}</span>
          </p>
        )}
        <div className={s.checker}>
          <NameChecker />
        </div>
        <HostChips hosts={HOME.hosts} />
        <HeroPod example={HOME.example} labels={LOOKUP.result} />
      </section>

      <section id={HOME.how.id} className={`${s.band} ${s.raised}`} aria-labelledby="how-title">
        <div className={s.inner}>
          <h2 id="how-title" className={s.h2}>
            {HOME.how.title}
          </h2>
          <div className={s.howGrid}>
            <ol className={s.steps}>
              {HOME.how.steps.map((step, i) => (
                <li key={step.title} className={s.step}>
                  <span className={s.stepNumber} aria-hidden="true">
                    {i + 1}
                  </span>
                  <div className={s.stepText}>
                    <h3 className={s.h3}>{step.title}</h3>
                    <p className={s.body}>
                      <Rich parts={step.body} />
                    </p>
                  </div>
                </li>
              ))}
            </ol>
            <ExamplePod example={HOME.example} />
          </div>
        </div>
      </section>

      <section className={s.band} aria-labelledby="hosts-title">
        <div className={s.inner}>
          <div className={s.headRow}>
            <h2 id="hosts-title" className={s.h2}>
              {HOME.hosts.title}
            </h2>
            <SmartLink href={HOME.hosts.more.href} className={s.more}>
              {HOME.hosts.more.text}
            </SmartLink>
          </div>
          <ul className={s.hosts}>
            {HOME.hosts.items.map((h) => (
              <li key={h.guide}>
                <Link href={`/guides/${h.guide}`} className={s.host}>
                  <span className={s.hostName}>{h.name}</span>
                  <span className={s.hostPoint}>
                    <span className={s.hostRecord}>
                      <span className={s.hostTag}>{h.record}</span>
                    </span>
                    <span className={s.hostExample}>{h.example}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className={`${s.band} ${s.raised}`} aria-labelledby="deal-title">
        <div className={`${s.inner} ${s.deal}`}>
          <div className={s.dealText}>
            <h2 id="deal-title" className={s.h2}>
              {HOME.deal.title}
            </h2>
            <p className={s.body}>{HOME.deal.text}</p>
            <SmartLink href={HOME.deal.more.href} className={s.more}>
              {HOME.deal.more.text}
            </SmartLink>
            {/* One quiet line under the rules link, away from the claim button. No star count (no request to GitHub). */}
            <p className={s.star}>
              {GITHUB_STAR.home.lead}{' '}
              <SmartLink href={SITE.urls.appRepo} className={s.starLink}>
                {GITHUB_STAR.home.link}
              </SmartLink>
            </p>
          </div>
          <dl className={s.dealList}>
            {HOME.deal.items.map((d) => (
              <div key={d.term} className={s.dealItem}>
                <dt className={s.dt}>{d.term}</dt>
                <dd className={s.dd}>
                  <Rich parts={d.desc} />
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <OpenWithoutJs />
      <section className={s.band} aria-labelledby="faq-title">
        <div className={`${s.inner} ${s.narrow}`}>
          <h2 id="faq-title" className={s.h2}>
            {HOME.questions.title}
          </h2>
          <div className={s.faq}>
            {HOME.questions.items.map((item, i) => (
              <details key={item.q} className={s.qa} open={i === 0} {...NOJS_OPEN}>
                <summary className={s.summary}>
                  <span>{item.q}</span>
                  <PlusIcon />
                </summary>
                <p className={s.answer}>
                  <Rich parts={item.a} />
                </p>
              </details>
            ))}
          </div>
          <SmartLink href={HOME.questions.more.href} className={s.more}>
            {HOME.questions.more.text}
          </SmartLink>
        </div>
      </section>

      <section className={s.closing} aria-labelledby="closing-title">
        <div className={s.closingInner}>
          <div className={s.closingText}>
            <h2 id="closing-title" className={s.closingTitle}>
              {HOME.closing.title}
            </h2>
            <p className={s.closingSub}>{HOME.closing.sub}</p>
          </div>
          <SmartLink href={HOME.closing.cta.href} className={`${btn.primary} ${s.closingCta}`}>
            {HOME.closing.cta.text}
          </SmartLink>
        </div>
      </section>
    </>
  );
}
