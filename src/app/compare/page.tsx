import { SmartLink } from '@/components/smart-link';
import { SITE } from '@/content';
import { jsonLd, pageMetadata } from '@/lib/seo';
import s from './compare.module.css';

const PATH = '/compare';
const TITLE = 'Podu compared with is-a.dev, DuckDNS and FreeDNS';
const CHECKED = '11 December 2026';
const CHECKED_ISO = '2026-12-11';

export const metadata = pageMetadata({
  path: PATH,
  title: 'Podu vs is-a.dev, DuckDNS and FreeDNS',
  keywords: ['is-a.dev alternative', 'DuckDNS alternative', 'FreeDNS alternative', 'free subdomain comparison'],
  description:
    'How Podu, is-a.dev, DuckDNS and FreeDNS (afraid.org) differ: how you get a name, record types, limits, dynamic IP updates, price and open source.',
});

type Row = { label: string; podu: string; isadev: string; duckdns: string; freedns: string };

const L = SITE.limits;

const ROWS: readonly Row[] = [
  {
    label: 'How you get a name',
    podu: 'Sign in with GitHub or GitLab and claim it. It’s yours at once.',
    isadev: 'Fork the register repository, add a JSON file and open a pull request. Volunteers review it.',
    duckdns: 'Sign in with Google, GitHub, Reddit, Twitter or Persona and add a name.',
    freedns: 'Sign up for a free account and add hostnames in the web interface.',
  },
  {
    label: 'Address',
    podu: 'name.podu.dev',
    isadev: 'name.is-a.dev',
    duckdns: 'name.duckdns.org',
    freedns: 'A name on one of many shared domains, or on your own domain',
  },
  {
    label: 'Records',
    podu: 'One CNAME or up to 2 A records (IPv4), TXT for verification. Email (MX) and your own nameservers on request.',
    isadev: 'A, AAAA, CAA, CNAME, MX, SRV, TLSA, TXT. NS on request with extra rules.',
    duckdns: 'A, AAAA and TXT through its update API.',
    freedns: 'A, AAAA, CNAME, MX, NS, TXT, SRV, CAA and more.',
  },
  {
    label: 'Names per person',
    podu: `${L.podsPerUser} (${L.earlyAccessPods} during early access).`,
    isadev: 'Not stated. One single-letter name per person.',
    duckdns: 'Not stated.',
    freedns: '5 hostnames on shared domains on the free plan.',
  },
  {
    label: 'Dynamic IP updates',
    podu: 'Yes, an update URL (DynDNS2 and a simple HTTPS call) for pods on A records.',
    isadev: 'No. Changes go through a pull request.',
    duckdns: 'Yes, an update URL.',
    freedns: 'Yes, an update URL.',
  },
  {
    label: 'What sites are allowed',
    podu: 'Any lawful site under the Acceptable Use Policy.',
    isadev: 'Developer portfolios and non-commercial projects about software development.',
    duckdns: 'Any lawful use.',
    freedns: 'Lawful use. Records can be removed under its acceptable use policy.',
  },
  {
    label: 'Price',
    podu: 'Free. No paid plan.',
    isadev: 'Free.',
    duckdns: 'Free. Donations welcome.',
    freedns: 'Free plan, plus paid plans with more names and features.',
  },
  {
    label: 'Open source',
    podu: 'Yes, MIT.',
    isadev: 'The register repository is MIT.',
    duckdns: 'Not stated.',
    freedns: 'Not stated.',
  },
];

const url = `${SITE.origin}${PATH}`;
const STRUCTURED = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'Article',
      headline: TITLE,
      url,
      mainEntityOfPage: url,
      inLanguage: 'en',
      dateModified: CHECKED_ISO,
      isAccessibleForFree: true,
      publisher: { '@id': `${SITE.origin}/#organization` },
    },
    {
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: SITE.name, item: `${SITE.origin}/` },
        { '@type': 'ListItem', position: 2, name: TITLE, item: url },
      ],
    },
  ],
};

export default function ComparePage() {
  return (
    <article className={s.page} aria-labelledby="compare-title">
      <header className={s.head}>
        <h1 id="compare-title" className={s.title}>
          {TITLE}
        </h1>
        <p className={s.lede}>
          All four give you a free subdomain. They differ in how you get one, which records you can set and what the name
          can be used for. Here is each one side by side, taken from the services’ own pages on {CHECKED}.
        </p>
      </header>

      <div className={s.tableBox} role="region" aria-label="Comparison table" tabIndex={0}>
        <table className={s.table}>
          <thead>
            <tr>
              <th scope="col">
                <span className="sr-only">Feature</span>
              </th>
              <th scope="col">Podu</th>
              <th scope="col">is-a.dev</th>
              <th scope="col">DuckDNS</th>
              <th scope="col">FreeDNS</th>
            </tr>
          </thead>
          <tbody>
            {ROWS.map((r) => (
              <tr key={r.label}>
                <th scope="row">{r.label}</th>
                <td>{r.podu}</td>
                <td>{r.isadev}</td>
                <td>{r.duckdns}</td>
                <td>{r.freedns}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <section className={s.head} aria-labelledby="fit-title">
        <h2 id="fit-title">Which one fits</h2>
        <p className={s.lede}>
          Pick Podu if you want a name right away for a site on Vercel, Netlify, GitHub Pages or your own server, without
          waiting for a review. The <SmartLink href="/guides">host guides</SmartLink> show the exact record for each host.
        </p>
        <p className={s.lede}>
          Pick is-a.dev if you need record types Podu doesn’t offer, like SRV or AAAA, and don’t mind a pull request.
          Pick DuckDNS if your home address changes often and you want a router or script to update it for you. Pick
          FreeDNS if you want many record types or DNS for a domain you already own.
        </p>
        <p className={s.lede}>
          Something here out of date? Write to <SmartLink href={`mailto:${SITE.contacts.support}`}>{SITE.contacts.support}</SmartLink> and
          we’ll fix it.
        </p>
      </section>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(STRUCTURED) }} />
    </article>
  );
}
