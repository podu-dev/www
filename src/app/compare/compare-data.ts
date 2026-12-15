import { SITE } from '@/content';

/*
 * The in-depth comparisons at /compare/<slug>: Podu against one service, row by row.
 *
 * Every service cell comes from that service's own pages, read on CHECKED; the URLs are listed above each service.
 * The Public Suffix List points come from https://publicsuffix.org/list/public_suffix_list.dat
 * (version 2026-12-13_18-26-49_UTC) and Let's Encrypt's https://letsencrypt.org/docs/rate-limits/ ("Up to 50
 * certificates can be issued per registered domain … every 7 days", registered domains found with the PSL).
 * Podu cells come from this site's own content (limits, rules, FAQ).
 * Where a service's public pages say nothing, the cell says "Not stated". Re-check the pages before changing a cell.
 */

/** The day the services' own pages were read for these pages. */
export const CHECKED = '15 December 2026';
export const CHECKED_ISO = '2026-12-15';

/** The rows of every in-depth table, in order. */
export const ROW_LABELS = {
  name: 'Getting a name',
  account: 'Account rules',
  records: 'Records',
  ipv6: 'IPv6',
  subnames: 'Sub-names and wildcards',
  limits: 'Limits',
  dynamic: 'Dynamic updates',
  https: 'HTTPS and certificates',
  email: 'Email',
  use: 'Allowed use',
  inactivity: 'Inactivity',
  price: 'Price',
  source: 'Open source',
  operator: 'Who runs it',
} as const;

export type RowKey = keyof typeof ROW_LABELS;
export type Cells = Record<RowKey, string>;

export type CompareService = {
  slug: 'is-a-dev' | 'duckdns' | 'freedns';
  /** The service's name as it writes it. */
  name: string;
  path: string;
  /** The h1 and the Article headline. */
  title: string;
  description: string;
  keywords: string[];
  /** One sentence after "Podu and <name>", before the date. */
  intro: string;
  cells: Cells;
  /** "Which one fits": reasons to pick Podu, then reasons to pick the service. */
  fit: { podu: string[]; them: string[] };
};

const L = SITE.limits;

export const PODU_CELLS: Cells = {
  name: 'Sign in with GitHub or GitLab and claim a name. It’s yours at once, with no review. You point it from your dashboard.',
  account: `You must be 16 or older. The oldest sign-in account you’ve linked must be at least ${L.minAccountAgeDays} days old. Limits count per person, however many accounts are linked.`,
  records:
    'One CNAME or up to 2 A records, plus TXT for verification. Email (MX) and your own nameservers (NS) on request, checked by a person.',
  ipv6: 'No. IPv4 only, so no AAAA records.',
  subnames: 'No sub-names and no wildcards. Only TXT names that start with an underscore, like _acme-challenge, up to 5 per pod.',
  limits: `${L.podsPerUser} pods per person (${L.earlyAccessPods} during early access, until ${SITE.launchDate}). ${L.changesPerHour} changes per hour.`,
  dynamic: 'Yes, an update URL (DynDNS2 and a simple HTTPS call) for pods on A records.',
  https:
    'Podu never issues or sees certificates. Your host gets one, or you do on your own server, for example from Let’s Encrypt. podu.dev is not on the Public Suffix List, so all pods share one Let’s Encrypt limit of 50 new certificates every 7 days, and pods are not cookie-isolated from each other.',
  email: 'MX on request, checked by a person. SPF, DMARC and DKIM records come with approved email.',
  use: 'Any lawful site under the Acceptable Use Policy.',
  inactivity:
    'A new pod not pointed within 14 days is released, and so is a pod that points at nothing for 14 days. If a site doesn’t answer for 90 days, you get a warning email and the pod is released 14 days later.',
  price: 'Free. No paid plan.',
  source: 'Yes, the app code is MIT.',
  operator: `${SITE.operator.name}, in ${SITE.operator.place}.`,
};

/*
 * is-a.dev, read on CHECKED:
 *   https://docs.is-a.dev/quickstart/ , https://docs.is-a.dev/faq/ , https://docs.is-a.dev/domain-structure/ ,
 *   https://github.com/is-a-dev/register (README, LICENSE, .github/PULL_REQUEST_TEMPLATE.md) ,
 *   https://is-a.dev/terms (text from the register repository's TERMS_OF_SERVICE.md, "Last Updated: 31st August, 2026") ,
 *   https://docs.is-a.dev/guides/github-pages/ , https://docs.is-a.dev/guides/cloudflare-pages/ ,
 *   https://docs.is-a.dev/guides/other/ , https://docs.is-a.dev/guides/improvmx/ , https://docs.is-a.dev/guides/zoho-mail/
 * is-a.dev is on the Public Suffix List (private section).
 */
const IS_A_DEV: CompareService = {
  slug: 'is-a-dev',
  name: 'is-a.dev',
  path: '/compare/is-a-dev',
  title: 'Podu vs is-a.dev',
  description:
    'Podu and is-a.dev compared in depth: getting a name, records, IPv6, limits, HTTPS certificates and the Public Suffix List, allowed use and who runs each.',
  keywords: ['is-a.dev alternative', 'is-a.dev vs Podu', 'free developer subdomain'],
  intro: 'both give developers a free subdomain. One works by sign-in, the other by pull request.',
  cells: {
    name: 'Fork the register repository on GitHub, add a JSON file for the name and open a pull request. Volunteers review it, so the wait varies. Records go live a few minutes after the merge. You need a mostly finished site first.',
    account:
      'An individual GitHub account, not an organisation. You must be at least 13. No account-age rule for normal names; for NS you must have held a name for at least 30 days. Pull requests written with AI may be closed.',
    records:
      'A, AAAA, CAA, CNAME, MX, SRV, TLSA, TXT and a URL redirect (not a real DNS record). NS only in specific cases, and DS only with NS. An optional Cloudflare proxy. A CNAME can’t sit next to other records unless the name is proxied.',
    ipv6: 'Yes, AAAA records.',
    subnames:
      'Nested names as deep as you like, each through its own pull request, if you own the name above it. Wildcards: not stated.',
    limits:
      'No cap on names stated, except one single-letter name per person. Update limit: not stated, since every change is a pull request.',
    dynamic: 'No update API. Every change is a pull request.',
    https:
      'is-a.dev issues no certificates. Your host does, for example GitHub Pages with Enforce HTTPS, or the Cloudflare proxy. CAA records are supported. is-a.dev is on the Public Suffix List, so each name has its own Let’s Encrypt limit and its own cookies. Its docs say this stops Cloudflare Pages adding the name in its dashboard, so it goes through Cloudflare’s API instead. A TXT record for a DNS check can only be set by pull request.',
    email: 'MX records, with guides for ImprovMX and Zoho Mail. No extra review for MX is stated.',
    use: 'Root names: developer portfolios and non-commercial projects about software development. Nested names may be other projects, but its terms ban commercial use outright. They also rule out, among others, proxies and VPNs, crypto mining, course sites, AI chat apps and root names behind a login.',
    inactivity: 'Not stated. Its terms let it end a name at any time, for any reason.',
    price: 'Free. Donations welcome.',
    source: 'The register repository is MIT.',
    operator: 'A team of volunteers, as a side project. Terms under Australian law. DNS through Cloudflare’s Project Alexandria.',
  },
  fit: {
    podu: [
      'You want the name now, with no pull request and no review wait.',
      'Your project isn’t about software development, or it’s commercial: Podu takes any lawful site.',
      'Your server’s address changes and you want an update URL instead of a pull request per change.',
    ],
    them: [
      'You need IPv6, SRV, CAA or other records Podu doesn’t offer, or names nested under your own.',
      'You get many Let’s Encrypt certificates: each is-a.dev name has its own limit, while all pods share one.',
      'You like every change reviewed in the open on GitHub.',
    ],
  },
};

/*
 * DuckDNS, read on CHECKED:
 *   https://www.duckdns.org/ (logged out) , https://www.duckdns.org/spec.jsp , https://www.duckdns.org/faqs.jsp ,
 *   https://www.duckdns.org/tac.jsp ("last updated December 14th 2018") ,
 *   https://www.duckdns.org/pp.jsp ("last updated January 28th 2020") , https://www.duckdns.org/about.jsp ,
 *   https://www.duckdns.org/why.jsp , https://www.duckdns.org/install.jsp
 * The domains page sits behind a sign-in and could not be read. duckdns.org is on the Public Suffix List (private
 * section, submitted by DuckDNS).
 */
const DUCKDNS: CompareService = {
  slug: 'duckdns',
  name: 'DuckDNS',
  path: '/compare/duckdns',
  title: 'Podu vs DuckDNS',
  description:
    'Podu and DuckDNS compared in depth: getting a name, records, IPv6, dynamic IP updates, HTTPS certificates and the Public Suffix List, email and who runs each.',
  keywords: ['DuckDNS alternative', 'DuckDNS vs Podu', 'free dynamic DNS'],
  intro: 'both give you a free name after a social sign-in. DuckDNS is built around dynamic IP updates.',
  cells: {
    name: 'Sign in with Google, GitHub, Twitter, Reddit or Persona and add a name. No review is described.',
    account:
      'You must be 19 or older, or have a parent’s or guardian’s consent. Names must not match your own or anyone else’s name. No account-age rule stated.',
    records:
      'A and AAAA, plus one TXT value per name, all set through the update API. MX answers with the same address as A. A CNAME on a duckdns.org name: not stated.',
    ipv6: 'Yes, AAAA. You send the address yourself: automatic detection works for IPv4 only.',
    subnames: 'Names under yours share its TXT record. Whether they also get its A and AAAA answers: not stated.',
    limits: 'Names per account: not stated. Update limit: not stated; its install guides update every 5 minutes.',
    dynamic:
      'Yes, its main feature: an HTTPS update URL with a token, several names in one call, and scripts for many routers and systems.',
    https:
      'DuckDNS issues no certificates. Its TXT API can prove you own the name to Let’s Encrypt, so a script can get and renew a certificate; there is no step-by-step guide on its pages. duckdns.org is on the Public Suffix List, so each name has its own Let’s Encrypt limit and its own cookies.',
    email: 'MX always gives your A record’s address, so you run your own mail server. Pointing it at a mail provider: not stated.',
    use: 'Any lawful use.',
    inactivity:
      'Not stated. It may suspend an account at any time, with or without notice. Its privacy policy keeps data for about a year after an entry stops being active.',
    price: 'Free. Donations through Patreon, PayPal or Bitcoin.',
    source: 'Not stated.',
    operator: 'Two software engineers. Data controller: Duckbill Holdings (Canada) Ltd. Terms under British Columbia law. Hosted on AWS.',
  },
  fit: {
    podu: [
      'You point the name at a host like Vercel, Netlify or GitHub Pages: a pod takes a CNAME, which DuckDNS doesn’t document.',
      'You want email through a mail provider: Podu gives MX on request, while DuckDNS’s MX is always your own address.',
      'You want more than one TXT value, or TXT names like _acme-challenge set in a dashboard.',
    ],
    them: [
      'You need IPv6: DuckDNS has AAAA, Podu is IPv4 only.',
      'You renew certificates with a script: DuckDNS has a documented TXT API, and each name has its own Let’s Encrypt limit while all pods share one.',
      'Your router or NAS already ships a DuckDNS client.',
    ],
  },
};

/*
 * FreeDNS (freedns.afraid.org), read on CHECKED:
 *   https://freedns.afraid.org/ , https://freedns.afraid.org/signup/features/ , https://freedns.afraid.org/pricing/ ,
 *   https://freedns.afraid.org/signup/aup/ , https://freedns.afraid.org/faq/ , https://freedns.afraid.org/signup/moreinfo/ ,
 *   https://freedns.afraid.org/signup/?plan=starter , https://freedns.afraid.org/about-us/ ,
 *   https://freedns.afraid.org/news/ , https://freedns.afraid.org/domain/registry/ ,
 *   https://freedns.afraid.org/scripts/freedns.clients.php
 * The Dynamic DNS page sits behind a sign-in and could not be read. Its pages disagree on TTLs (pricing vs FAQ) and
 * on the number of shared domains (features vs registry), so neither number is used. afraid.org, mooo.com and the
 * other top 15 shared domains in the registry are not on the Public Suffix List.
 */
const FREEDNS: CompareService = {
  slug: 'freedns',
  name: 'FreeDNS',
  path: '/compare/freedns',
  title: 'Podu vs FreeDNS',
  description:
    'Podu and FreeDNS (afraid.org) compared in depth: getting a name, records, IPv6, limits, dynamic IP updates, HTTPS certificates and the Public Suffix List, price and who runs each.',
  keywords: ['FreeDNS alternative', 'afraid.org alternative', 'FreeDNS vs Podu'],
  intro: 'both give you a free name. FreeDNS offers names on thousands of shared domains, and DNS for your own.',
  cells: {
    name: 'Sign up with your name, email and a captcha, activate the account by email, then add a hostname on a shared domain or on your own domain. On a private shared domain the domain’s owner can reject a name; it works while it waits.',
    account: 'An adult, or a parent or guardian takes responsibility. Not in a US-sanctioned territory. No account-age rule stated.',
    records: 'A, AAAA, CNAME, MX, NS, TXT, SRV, CAA, LOC, RP and HINFO. Round robin, and web forwarding (URL redirects).',
    ipv6: 'Yes, AAAA, with IPv6 reverse DNS and a separate IPv6 update URL.',
    subnames: 'Wildcards only on paid plans. On your own domain, 20 free subdomains.',
    limits:
      '5 hostnames on shared domains on the free plan; paid plans raise it. 20 per own domain, and any number of own domains. Update limit: not stated.',
    dynamic:
      'Yes, a token update URL for IPv4 and IPv6. Linked updates change every record with the same address at once. Many clients for Windows, UNIX and routers.',
    https:
      'FreeDNS issues no certificates. Its FAQ points to a third-party acme.sh script for Let’s Encrypt; no official TXT API is documented. CAA records are supported. Its popular shared domains, like mooo.com and afraid.org, are not on the Public Suffix List, so every name on one shares that domain’s Let’s Encrypt limit and its cookies, as pods do on podu.dev. Your own domain is not affected.',
    email: 'MX records. For long-term email it suggests its owner’s domains, like mooo.com, or your own domain.',
    use: 'Lawful use. Records it finds illegal, obscene, defamatory or against US law can be removed. Sites are not monitored. A name abused on a shared domain is locked for good.',
    inactivity:
      'A 2012 news post says free accounts unused for 6 months become dormant; no current policy page restates it. Its FAQ says a shared domain may disappear at any time. An own domain broken for 365 days is disabled.',
    price: 'Free plan, plus paid yearly plans from $60 to $600 with more names, wildcards and other extras.',
    source: 'Not stated.',
    operator: 'Its founder, since 2001, under US law. Funded by premium members.',
  },
  fit: {
    podu: [
      `You want more than 5 free names: Podu gives ${L.podsPerUser} per person.`,
      'You’d rather sign in with GitHub or GitLab than make a new account.',
      'You want one known address instead of picking among shared domains that other users contributed and may remove.',
    ],
    them: [
      'You need many record types, IPv6 or round robin.',
      'You want DNS hosting for a domain you already own.',
      'You’ll pay for wildcards, more names or other extras.',
    ],
  },
};

export const COMPARE_SERVICES: readonly CompareService[] = [IS_A_DEV, DUCKDNS, FREEDNS];

export function compareService(slug: CompareService['slug']): CompareService {
  const found = COMPARE_SERVICES.find((x) => x.slug === slug);
  if (!found) throw new Error(`No comparison for ${slug}`);
  return found;
}
