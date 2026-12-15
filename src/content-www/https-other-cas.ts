/*
 * "Other free CAs": a free certificate for a pod from a certificate authority other than Let's Encrypt, for when the
 * shared Let's Encrypt allowance for podu.dev is used up. An overview and one page each for ZeroSSL, Google Trust
 * Services and Actalis, under /guides/https. It carries on from the "Do it yourself" pages (https-diy.ts) and uses
 * their blocks.
 *
 * Checked on 15 December 2026 against the CAs' documentation, their live ACME directories and the tools' source code:
 *  - Let's Encrypt limits and errors: https://letsencrypt.org/docs/rate-limits/
 *  - ACME directories: https://acme.zerossl.com/v2/DV90 , https://dv.acme-v02.api.pki.goog/directory ,
 *    https://dv.acme-v02.test-api.pki.goog/directory , https://acme-api.actalis.com/acme/directory ,
 *    https://acme.ssl.com/sslcom-dv-rsa , https://acme.ssl.com/sslcom-dv-ecc
 *  - ZeroSSL: https://zerossl.com/documentation/acme/ (it refuses automated reading; its text was taken from
 *    search-engine copies), https://help.zerossl.com/hc/en-us/articles/360060119753 ,
 *    https://github.com/acmesh-official/acme.sh/wiki/ZeroSSL.com-CA ,
 *    https://www.sectigo.com/knowledge-base/detail/Sectigo-Intermediate-Certificates ; the website plan's
 *    "3 90-Day Certificates": https://caddy.community/t/zerossl-paid-plans/17445 and
 *    https://community.letsencrypt.org/t/what-happened-to-the-zerossl-3-90-day-certs/158068
 *  - Google Trust Services: https://docs.cloud.google.com/certificate-manager/docs/public-ca-tutorial ,
 *    https://docs.cloud.google.com/certificate-manager/docs/public-ca ,
 *    https://docs.cloud.google.com/certificate-manager/docs/quotas ,
 *    https://developers.google.com/public-key-infrastructure/updates/december2026-ecdsa-certificate-lifetime ,
 *    https://developers.google.com/public-key-infrastructure/updates/december2026-issuing-ca-defaults ,
 *    https://developers.google.com/public-key-infrastructure/updates/december2026-ecdsa-intermediate-revocation ,
 *    https://developers.google.com/public-key-infrastructure/updates/september2025-acme-best-practices ,
 *    https://developers.google.com/public-key-infrastructure/updates/march2025-alternate-chains ,
 *    https://github.com/googleapis/google-cloud-node/tree/main/packages/google-cloud-security-publicca
 *  - Actalis: https://www.actalis.com/activate-free-plan , https://www.actalis.com/subscription ,
 *    https://guide.actalis.com/plans/features , https://guide.actalis.com/ssl/activation/acme ,
 *    https://guide.actalis.com/faq/SSL/ACME ; CAA name (secondary):
 *    https://www.entrust.com/knowledgebase/Certification-Authority-Authorization-CAA-Record-CA-Values
 *  - SSL.com: https://www.ssl.com/products/website-security/acme/ ; the former free-certificate how-to
 *    https://www.ssl.com/how-to/order-free-90-day-ssl-tls-certificates-with-acme/ answered 404
 *  - Buypass: https://community.letsencrypt.org/t/no-more-free-buypass-certs/240498
 *  - Tools: https://github.com/acmesh-official/acme.sh/wiki/Server and the acme.sh source (v3.1.9),
 *    https://eff-certbot.readthedocs.io/en/stable/using.html and the certbot source,
 *    https://poshac.me/docs/latest/Guides/ACME-CA-Comparison/ and the Set-PAServer, New-PAAccount, New-PACertificate
 *    and Submit-Renewal pages, https://www.win-acme.com/reference/cli , https://www.win-acme.com/reference/settings ,
 *    https://caddyserver.com/docs/caddyfile/options , https://caddyserver.com/docs/automatic-https ,
 *    https://caddyserver.com/docs/caddyfile/directives/tls
 *
 * SSL.com has no page: its free certificate may be gone, and an account holding money gets charged. Facts marked
 * acme.sh source (github.com/acmesh-official/acme.sh, commit 73d9436, 2026-12-14): DEFAULT_CA is ZeroSSL; ZeroSSL EAB keys are
 *    fetched from https://api.zerossl.com/acme/eab-credentials-email with the account email; `--server google` is built in.
 * Live ACME directories read 2026-12-15: ZeroSSL and Google both list newOrder, renewalInfo (ARI) and externalAccountRequired.
 * Google: https://docs.cloud.google.com/certificate-manager/docs/public-ca-tutorial ("There is no charge for requesting
 *    certificates from Public CA"; no billing step) and https://cloud.google.com/certificate-manager/pricing ("You need a
 *    billing account to use Certificate Manager"), both read 2026-12-15.
 * "not published" or "unclear" stay that way until a CA says otherwise. Re-check them before changing a command.
 * Every example uses the pod `alice`.
 */
import { md, type MdParts } from '@/lib/inline-md';
import { code, list, ol, p, table, type DiyBlock, type DiySection } from './https-diy';

export type OtherCaPage = {
  slug: 'other-cas' | 'zerossl' | 'google' | 'actalis';
  path: string;
  /** The page's short name: breadcrumb and pager. */
  label: string;
  /** The h1. */
  title: string;
  /** The page's title in search results and tabs. */
  seoTitle: string;
  description: string;
  lede: MdParts;
  sections: DiySection[];
};

const OVERVIEW_PATH = '/guides/https/other-cas';
const path = (slug: OtherCaPage['slug']) => (slug === 'other-cas' ? OVERVIEW_PATH : `${OVERVIEW_PATH}/${slug}`);

const h3 = (id: string, title: string): DiyBlock => ({ kind: 'h3', id, title });
const note = (title: string, ...blocks: DiyBlock[]): DiyBlock => ({ kind: 'note', title: md(title), blocks });
/** A list item with blocks under it (a step and its command). */
const item = (text: string, ...blocks: DiyBlock[]) => ({ text: md(text), blocks });
const steps = (...items: ReturnType<typeof item>[]): DiyBlock => ({ kind: 'block-list', ordered: true, items });
const bullets = (...items: ReturnType<typeof item>[]): DiyBlock => ({ kind: 'block-list', items });

/** The card for this section on /guides/https, under "Do it yourself". */
export const OTHER_CAS_CARD = {
  href: OVERVIEW_PATH,
  label: 'Let’s Encrypt said no? Use another free CA',
  summary: md('Get a free certificate from ZeroSSL, Google Trust Services or Actalis when the shared Let\'s Encrypt allowance is used up.'),
};

// ---------- Overview ----------

const OVERVIEW: OtherCaPage = {
  slug: 'other-cas',
  path: path('other-cas'),
  label: 'Other free CAs',
  title: 'Free certificates from other CAs',
  seoTitle: 'Free certificates for your pod from CAs other than Let’s Encrypt',
  description:
    'When Let’s Encrypt says no: which free certificate authority to pick for your podu.dev pod (ZeroSSL, Google Trust Services or Actalis), what to do when Let’s Encrypt fails, renewing and switching back.',
  lede: md(
    'For when Let\'s Encrypt says no. This guide carries on from [Do it yourself](/guides/https#diy), so read that first. It only covers what changes when you use a certificate authority (CA) other than Let\'s Encrypt.',
  ),
  sections: [
    {
      id: 'why',
      title: 'Why you might need another CA',
      blocks: [
        p(
          'Every pod sits under `podu.dev`. Let\'s Encrypt counts all of them as one domain, so **all Podu users share one allowance of 50 new Let\'s Encrypt certificates a week**. When it runs out, Let\'s Encrypt refuses new certificates for any pod until the allowance refills.',
        ),
        p(
          'Other CAs don\'t share that allowance. They have their own limits, and those count per account or per project, not per `podu.dev`. Three of them give certificates away free. SSL.com is in the table too, but we don\'t recommend it ([see why](/guides/https/other-cas/actalis#ssl-com)):',
        ),
        table(
          'Free certificate authorities compared',
          ['CA', 'Free?', 'What you need to sign up', 'Certificate lasts', 'Limits they publish'],
          [
            [
              '**ZeroSSL**',
              'Yes',
              'Just an email (acme.sh), or a free ZeroSSL account',
              '90 days',
              'None. ZeroSSL\'s ACME page says "unlimited" (see [the ZeroSSL page](/guides/https/other-cas/zerossl#terms))',
            ],
            [
              '**Google Trust Services**',
              'Yes, "no charge"',
              'A Google account and a Google Cloud project',
              '90 days with an RSA key (see [the warning on the Google page](/guides/https/other-cas/google#rsa))',
              'Per project, for example 100 new orders an hour',
            ],
            ['**Actalis**', 'Yes, "unlimited via ACME" on the free plan', 'A free Actalis account', '90 days', 'Not published'],
            ['**SSL.com**', '**Unclear today.** Not recommended: may charge', 'An SSL.com account', 'Sources disagree', 'Not published'],
          ],
        ),
        p('**Buypass is gone.** It stopped issuing certificates in October 2025, so older guides that suggest it are out of date.'),
        p('These certificates all work for your pod. Some things are the same everywhere:'),
        list(
          '**No CAA problem.** Podu sets no CAA records, so any CA may issue for your pod. (If your pod uses a CNAME, the target might have one. Check with `dig CAA alice.podu.dev`.)',
          '**One name only.** Your certificate is for `alice.podu.dev` and nothing else. Pods have no sub-names, so you don\'t need a wildcard, and the single-name limit at Actalis doesn\'t matter.',
          '**The dashboard works for every CA.** The **Let\'s Encrypt DNS-01 (_acme-challenge)** preset in your dashboard accepts any 43-character ACME value, whatever CA it comes from. Follow [B2 on the DNS check page](/guides/https/dns-check#b2) exactly as written.',
          '**The checks are the same.** Every CA here supports the web check (HTTP-01) and the DNS check (DNS-01). [Way A](/guides/https/web-check) and [Way B](/guides/https/dns-check) work the same way. Only the tool commands change.',
        ),
      ],
    },
    {
      id: 'eab',
      title: 'The one new idea: EAB keys',
      blocks: [
        p(
          'Let\'s Encrypt lets anyone make an account. These CAs want to know who you are first. They give you two values, called **EAB** (External Account Binding) credentials:',
        ),
        list('a **key ID** (often called `KID` or `keyId`), and', 'an **HMAC key** (a long Base64 string).'),
        p(
          'You give both to your tool **once**, when it creates its account at that CA. After that the tool remembers the account, and renewals don\'t need the keys again.',
        ),
        p(
          '**Treat EAB keys like a password.** Anyone who has them can make certificates on your account. Don\'t paste them in chat or commit them to git.',
        ),
      ],
    },
    {
      id: 'pick',
      title: 'Which CA should I pick?',
      blocks: [
        table(
          'Which CA to pick',
          ['Your situation', 'Pick', 'Why'],
          [
            [
              'You use **acme.sh** and want the fastest fix',
              '[ZeroSSL](/guides/https/other-cas/zerossl)',
              'acme.sh only needs your email. It fetches the EAB keys for you',
            ],
            [
              'You use **Caddy**',
              '**Probably nothing to do**',
              'Caddy\'s docs say it already tries ZeroSSL by itself when Let\'s Encrypt fails',
            ],
            [
              'You want clear, published limits and a test server',
              '[Google Trust Services](/guides/https/other-cas/google)',
              'Google publishes its quotas and has a staging server. You need a Google Cloud project',
            ],
            [
              'Your server is **IPv6-only**, or ZeroSSL fails for you',
              '**Google** or **Actalis**',
              'acme.sh notes that ZeroSSL has no IPv6 endpoint',
            ],
            [
              'You prefer a European CA',
              '[Actalis](/guides/https/other-cas/actalis) (Italy)',
              'Free plan, single-domain certificates, unlimited via ACME',
            ],
          ],
        ),
        p('If you can\'t decide: **acme.sh users, pick ZeroSSL. Everyone else, pick Google.**'),
      ],
    },
    {
      id: 'failed',
      title: 'Let’s Encrypt failed: what now?',
      blocks: [
        p('**Don\'t switch CA blindly.** Most failures are setup problems, and those fail at every CA. Read the error first.'),
        h3('failed-error', 'Step 1: Read the error'),
        table(
          'Let’s Encrypt errors and what to do',
          ['The error says something like…', 'What it means', 'What to do'],
          [
            [
              '`too many certificates (50) already issued for "podu.dev"`',
              'The shared Podu allowance is used up. It\'s not your fault',
              '**Switch CA** (this guide), or wait. The error ends with "retry after" and a time',
            ],
            [
              '`too many certificates (5) already issued for this exact set of identifiers`',
              '**You** got 5 certificates for `alice.podu.dev` this week',
              'Stop reissuing. Your current certificate still works. Switching CA works too, but find out why you reissued 5 times first',
            ],
            [
              '`too many failed authorizations recently`',
              '5 failed checks in one hour, on your account',
              '**Fix your setup first.** Wait an hour. Another CA would fail the same check',
            ],
            ['`too many new registrations` from your IP', 'You made too many accounts', 'Wait 3 hours. Reuse your existing account'],
            [
              '`Timeout during connect`, `Connection refused`, `NXDOMAIN`, `Incorrect TXT record`, a `CAA` error',
              'Port 80, DNS or the TXT value is wrong',
              '**Fix your setup first.** See [When something goes wrong](/guides/https/trouble#errors). Every CA checks the same way',
            ],
            [
              'A link to a "Self-Service Portal" to unpause',
              'Very many failures in a row paused your name',
              'Fix the cause, then unpause with the link in the error',
            ],
          ],
        ),
        p('(Exact wording changes now and then. The words to look for are "too many certificates" plus "podu.dev".)'),
        h3('failed-test', 'Step 2: Prove your setup works, without wasting anything'),
        p(
          'Setup problems fail everywhere, so test your setup on **Let\'s Encrypt\'s test server** first. It has its own separate limits, so it still works when the shared Podu allowance is used up:',
        ),
        code(
          [
            'sudo certbot certonly --dry-run -d alice.podu.dev        # add your usual --nginx, --webroot or --manual options',
            'acme.sh --issue --staging -d alice.podu.dev -w /var/www/html',
          ].join('\n'),
        ),
        p('If the test passes, your setup is fine and switching CA will work. If it fails, fix that first.'),
        note(
          'certbot warning',
          p(
            'Don\'t combine `--dry-run` with another CA\'s `--server`. certbot\'s docs warn that this "may cause real certificates to be issued and discarded". Use `--dry-run` only with Let\'s Encrypt. Google has its own test server (see [the Google page](/guides/https/other-cas/google#terms)).',
          ),
        ),
        h3('failed-limits', 'Step 3: Mind the failure limits at the new CA too'),
        p(
          'Let\'s Encrypt allows only **5 failed checks per hour** for one name. The other CAs don\'t publish a failure limit (Google publishes only request quotas), so don\'t assume you can retry freely. Always confirm the TXT record with `dig` ([B3](/guides/https/dns-check#b3)) or test port 80 **before** letting the tool continue. This matters more at Actalis: Posh-ACME\'s docs say Actalis leaves a failed check marked "processing" and never retries it.',
        ),
        h3('failed-switch', 'Step 4: Switch'),
        p(
          'Go to the page for your CA: [ZeroSSL](/guides/https/other-cas/zerossl), [Google Trust Services](/guides/https/other-cas/google) or [Actalis](/guides/https/other-cas/actalis). Each one shows how to get the EAB keys, then the commands for acme.sh, certbot, Posh-ACME, win-acme and Caddy.',
        ),
      ],
    },
    {
      id: 'tools',
      title: 'How each tool picks a CA',
      blocks: [
        table(
          'How each tool picks a CA and takes the EAB keys',
          ['Tool', 'How you choose the CA', 'How you give the EAB keys'],
          [
            [
              'acme.sh',
              '`--server zerossl`, `google`, `googletest`, `sslcom`, `actalis` (or the full URL)',
              '`acme.sh --register-account --server … --eab-kid … --eab-hmac-key …`',
            ],
            ['certbot', '`--server <directory URL>`', '`--eab-kid … --eab-hmac-key …` (on `register`, or on the first certificate)'],
            [
              'Posh-ACME',
              '`Set-PAServer ZEROSSL_PROD`, `GOOGLE_PROD`, `GOOGLE_STAGE`, `SSLCOM_RSA`, `SSLCOM_ECC`, `ACTALIS_PROD`',
              '`New-PAAccount -ExtAcctKID … -ExtAcctHMACKey … -Contact … -AcceptTOS`',
            ],
            ['win-acme', '`--baseuri <directory URL>`, or `DefaultBaseUri` in `settings.json`', '`--eab-key-identifier …` `--eab-key …`'],
            ['Caddy', '`acme_ca <directory URL>` (global option)', 'an `acme_eab { key_id … mac_key … }` block'],
          ],
        ),
        p('**acme.sh users:** update first with `acme.sh --upgrade`. The CA short names above come from the current acme.sh code.'),
      ],
    },
    {
      id: 'renew',
      title: 'Renewing with another CA',
      blocks: [
        p('**Renewals stay with the CA that made the certificate.** You don\'t have to do anything.'),
        bullets(
          item('**acme.sh** saves the CA in each certificate\'s settings and renews there. `acme.sh --list` shows the CA of each certificate.'),
          item(
            '**certbot** saves the server in `/etc/letsencrypt/renewal/alice.podu.dev.conf` and "will remember these options and apply them once again" at renewal. Check with:',
            code("sudo grep '^server' /etc/letsencrypt/renewal/alice.podu.dev.conf"),
          ),
          item(
            '**Posh-ACME** keeps each server\'s accounts and orders apart. Run `Set-PAServer` with the same short name before `Submit-Renewal` if you\'ve used another server since.',
          ),
          item('**win-acme** keeps each server\'s settings in its own folder (`%programdata%\\win-acme\\<server>` by default).'),
          item('**Caddy** renews with the issuer in your Caddyfile.'),
        ),
        p(
          '**Way B (DNS check) still renews by hand,** whatever the CA. Put a calendar reminder at about two-thirds of the certificate\'s life: about day 60 for a 90-day certificate, about day 40 for a 60-day one.',
        ),
      ],
    },
    {
      id: 'switch-back',
      title: 'Switching back to Let’s Encrypt later',
      blocks: [
        p('You don\'t have to switch back. All these certificates work in every modern browser. If you want to:'),
        bullets(
          item(
            '**acme.sh:** `acme.sh --renew -d alice.podu.dev --server letsencrypt --force`. acme.sh saves the new CA, and later renewals go there. (Way B: add `--yes-I-know-dns-manual-mode-enough-go-ahead-please` and do the TXT steps.)',
          ),
          item(
            '**certbot:** get the certificate again under the same name with Let\'s Encrypt\'s server and `--force-renewal`:',
            code(
              [
                'sudo certbot certonly --cert-name alice.podu.dev -d alice.podu.dev \\',
                '  --server https://acme-v02.api.letsencrypt.org/directory --force-renewal',
              ].join('\n'),
            ),
            p(
              'Add the same method options you used before (`--nginx`, `--webroot -w /var/www/html`, or `--manual --preferred-challenges dns`). Use `certonly`, not `renew`. **Don\'t** use `certbot reconfigure`: it refuses to change the server ("Using reconfigure to change the ACME account or server is not supported"). Don\'t use `certbot renew --server …` either: it reloads the old CA\'s account from the renewal file, and that account doesn\'t exist on the new server.',
            ),
          ),
          item('**Posh-ACME:** `Set-PAServer LE_PROD`, then `New-PACertificate alice.podu.dev -AcceptTOS`.'),
          item(
            '**win-acme:** create the certificate again without `--baseuri` (Let\'s Encrypt is the default), then cancel the old renewal in win-acme\'s menu.',
          ),
          item(
            '**Caddy:** delete the `acme_ca` and `acme_eab` lines, then reload. Caddy goes back to its defaults (Let\'s Encrypt, then ZeroSSL).',
          ),
        ),
        p(
          'Each switch is a **new certificate**, so it counts against the new CA\'s limits. If you switch back to Let\'s Encrypt while the shared allowance is still used up, it fails again.',
        ),
      ],
    },
    {
      id: 'old-devices',
      title: 'Old devices',
      blocks: [
        p('Everything here works in current browsers. For very old phones and computers:'),
        list(
          '**Always serve the full chain file** (`fullchain.pem` or `fullchain.cer`), as [the files table](/guides/https/web-check#a2) says. The CA\'s intermediate certificates are in that file, and old devices need them.',
          '**Google:** Google offers an extra chain, cross-signed by GlobalSign\'s old root, "to maximize compatibility with legacy clients", and says "devices and clients older than 2018 may not be compatible without a trust store update".',
          '**ZeroSSL** (Sectigo): Sectigo\'s newer root, R46, is cross-signed by the older USERTrust root, and Sectigo recommends keeping that cross-signed certificate in the chain.',
          '**Actalis:** it doesn\'t document anything about old devices on the pages checked.',
        ),
      ],
    },
  ],
};

// ---------- ZeroSSL ----------

const ZEROSSL_URL = 'https://acme.zerossl.com/v2/DV90';

const ZEROSSL: OtherCaPage = {
  slug: 'zerossl',
  path: path('zerossl'),
  label: 'ZeroSSL',
  title: 'A free certificate from ZeroSSL',
  seoTitle: 'A free ZeroSSL certificate for your pod',
  description:
    'Get a free 90-day ZeroSSL certificate for your podu.dev pod with acme.sh, certbot, Posh-ACME, win-acme or Caddy: the free terms, the EAB keys and the commands.',
  lede: md(
    'ZeroSSL is run on Sectigo\'s certificate authority. It\'s the default CA in acme.sh, and Caddy\'s fallback when Let\'s Encrypt fails.',
  ),
  sections: [
    {
      id: 'terms',
      title: 'Free terms',
      blocks: [
        table(
          'ZeroSSL’s free terms',
          ['', 'ZeroSSL'],
          [
            ['Works with ACME and acme.sh', '**Yes.** ZeroSSL is acme.sh\'s default CA, and acme.sh fetches the EAB keys for you from your email address. ZeroSSL\'s ACME server is live and supports renewal hints (ARI)'],
            ['Price', 'Free. ZeroSSL\'s ACME documentation says ACME gives "an unlimited amount of 90-day SSL certificates at no charge" ¹'],
            ['Certificate lasts', '90 days'],
            ['Names', 'Your pod name. ZeroSSL says multi-domain and wildcards are included too, but pods don\'t need them'],
            ['Account', 'An email address is enough with acme.sh. Other tools need EAB keys from a free ZeroSSL account'],
            ['Card', 'Not needed for the acme.sh email route. Not verified for the website sign-up'],
            ['Rate limits', 'ZeroSSL publishes none. The acme.sh wiki says "ZeroSSL doesn\'t have rate limits" ²'],
            ['ACME directory', `\`${ZEROSSL_URL}\``],
            [
              'CAA name',
              '`sectigo.com` (the server also lists `trust-provider.com`, `usertrust.com`, `comodoca.com`, `comodo.com`, `entrust.net`, `affirmtrust.com`)',
            ],
            [
              'Web check / DNS check',
              'Both. (acme.sh uses ZeroSSL by default with both `-w` and `--dns`. ZeroSSL\'s own challenge list couldn\'t be read)',
            ],
            ['Test server', 'None found'],
            ['IPv6', 'acme.sh says "ZeroSSL currently has no IPv6 endpoint". An IPv6-only server can\'t reach it'],
          ],
        ),
        p(
          '¹ zerossl.com blocks automated reading, so this quote comes from search-engine copies of ZeroSSL\'s own documentation pages, not from the live page. ZeroSSL\'s website *plans* mention "3 90-day certificates" on the free plan. Community reports say that limit is for certificates made **on the website**, not through ACME. Not confirmed by ZeroSSL.',
        ),
        p('² Secondary source: the acme.sh project, which ZeroSSL sponsors.'),
      ],
    },
    {
      id: 'eab',
      title: 'Get the EAB keys',
      blocks: [
        p(
          '**Option 1: let acme.sh do it (easiest).** Skip to [the acme.sh commands](/guides/https/other-cas/zerossl#acme-sh). acme.sh sends your email to ZeroSSL\'s API and saves the keys it gets back. You never see them.',
        ),
        p('**Option 2: from the ZeroSSL dashboard** (for certbot, Posh-ACME, win-acme or Caddy):'),
        ol(
          'Sign up for a free account at [app.zerossl.com/signup](https://app.zerossl.com/signup).',
          'Open the **Developer** page: [app.zerossl.com/developer](https://app.zerossl.com/developer).',
          'In the EAB credentials section, click **Generate**.',
          'Copy the **EAB KID** and the **EAB HMAC Key** somewhere safe right away.',
        ),
        p('ZeroSSL says that since March 2022 EAB credentials are reusable, so one pair is enough for all your servers.'),
      ],
    },
    {
      id: 'acme-sh',
      title: 'acme.sh',
      blocks: [
        code(['acme.sh --upgrade', 'acme.sh --register-account -m you@example.com --server zerossl'].join('\n')),
        p('Or, with keys from the dashboard:'),
        code('acme.sh --register-account --server zerossl --eab-kid YOUR_KID --eab-hmac-key YOUR_HMAC'),
        p('Get the certificate. Web check:'),
        code('acme.sh --issue --server zerossl -d alice.podu.dev -w /var/www/html'),
        p('DNS check (then do [B2 to B4](/guides/https/dns-check#b2) as usual):'),
        code(
          [
            'acme.sh --issue --server zerossl --dns -d alice.podu.dev --yes-I-know-dns-manual-mode-enough-go-ahead-please',
            'acme.sh --renew -d alice.podu.dev --yes-I-know-dns-manual-mode-enough-go-ahead-please',
          ].join('\n'),
        ),
        p(
          '**Already have a Let\'s Encrypt certificate for this pod in acme.sh?** acme.sh skips it ("Domains not changed. Skipping") unless you add `--force`:',
        ),
        code('acme.sh --issue --server zerossl -d alice.podu.dev -w /var/www/html --force'),
        p(
          'It reuses the **same folder** (`~/.acme.sh/alice.podu.dev_ecc/`), replaces the files, and saves ZeroSSL as this certificate\'s CA. Then run your `--install-cert` command again ([Install the certificate](/guides/https/manage#install)), so the new files are copied and your server reloaded.',
        ),
        p(
          'Make ZeroSSL the default for new certificates (acme.sh ships with it as default; [the tool step](/guides/https/web-check#tool) had you switch to Let\'s Encrypt):',
        ),
        code('acme.sh --set-default-ca --server zerossl'),
      ],
    },
    {
      id: 'certbot',
      title: 'certbot',
      blocks: [
        p('Register once, using the keys from the dashboard:'),
        code(
          [
            `sudo certbot register --server ${ZEROSSL_URL} \\`,
            '  --eab-kid YOUR_KID --eab-hmac-key YOUR_HMAC \\',
            '  -m you@example.com --agree-tos --no-eff-email',
          ].join('\n'),
        ),
        p('Then get the certificate with the same `--server`. Web check with nginx:'),
        code(`sudo certbot --nginx --server ${ZEROSSL_URL} -d alice.podu.dev`),
        p('DNS check:'),
        code(['sudo certbot certonly --manual --preferred-challenges dns \\', `  --server ${ZEROSSL_URL} -d alice.podu.dev`].join('\n')),
        p(
          'certbot keeps a **separate account folder for each server**, under `/etc/letsencrypt/accounts/<server>/`. Your Let\'s Encrypt account is untouched, and certbot picks the right account for the `--server` you give.',
        ),
        p(
          '**Replacing an existing Let\'s Encrypt certificate:** add `--cert-name alice.podu.dev --force-renewal` to the command above. certbot keeps the same folder (`/etc/letsencrypt/live/alice.podu.dev/`), so your web server settings don\'t change. Check afterwards that the renewal file says ZeroSSL:',
        ),
        code("sudo grep '^server' /etc/letsencrypt/renewal/alice.podu.dev.conf"),
      ],
    },
    {
      id: 'posh-acme',
      title: 'Posh-ACME',
      blocks: [
        code(
          [
            'Set-PAServer ZEROSSL_PROD',
            "New-PAAccount -ExtAcctKID 'YOUR_KID' -ExtAcctHMACKey 'YOUR_HMAC' -Contact 'you@example.com' -AcceptTOS",
            'New-PACertificate alice.podu.dev',
          ].join('\n'),
        ),
        p(
          'Posh-ACME takes EAB keys only on `New-PAAccount`, so make the account first. With no plugin named, `New-PACertificate` uses the Manual DNS plugin, as on [the DNS check page](/guides/https/dns-check#b1).',
        ),
      ],
    },
    {
      id: 'win-acme',
      title: 'win-acme',
      blocks: [
        code(
          `wacs.exe --baseuri "${ZEROSSL_URL}" --eab-key-identifier "YOUR_KID" --eab-key "YOUR_HMAC" --emailaddress "you@example.com" --accepttos`,
        ),
        p(
          `Then continue in the menu as on [the DNS check page](/guides/https/dns-check#b1) (full options, enter \`alice.podu.dev\`, choose your validation). To use ZeroSSL for every new certificate, set \`"DefaultBaseUri": "${ZEROSSL_URL}"\` in the \`Acme\` section of win-acme's \`settings.json\` instead.`,
        ),
      ],
    },
    {
      id: 'caddy',
      title: 'Caddy',
      blocks: [
        p(
          '**You may not need to do anything.** Caddy\'s docs say: "If Caddy cannot get a certificate from Let\'s Encrypt, it will try with ZeroSSL". Add your email at the top of the Caddyfile so the CAs can reach you:',
        ),
        code(['{', '\temail you@example.com', '}'].join('\n')),
        p('To use **only** ZeroSSL, set it as the CA with your dashboard keys:'),
        code(
          [
            '{',
            '\temail you@example.com',
            `\tacme_ca ${ZEROSSL_URL}`,
            '\tacme_eab {',
            '\t\tkey_id YOUR_KID',
            '\t\tmac_key YOUR_HMAC',
            '\t}',
            '}',
            '',
            'alice.podu.dev {',
            '\troot * /var/www/html',
            '\tfile_server',
            '}',
          ].join('\n'),
        ),
        p(
          'Don\'t use Caddy\'s `zerossl` issuer for this. Caddy\'s docs say it uses ZeroSSL\'s own API, not ACME, needs an API key, "and payment may also be required depending on your plan".',
        ),
      ],
    },
  ],
};

// ---------- Google Trust Services ----------

const GOOGLE_URL = 'https://dv.acme-v02.api.pki.goog/directory';
const GOOGLE_TEST_URL = 'https://dv.acme-v02.test-api.pki.goog/directory';

const GOOGLE: OtherCaPage = {
  slug: 'google',
  path: path('google'),
  label: 'Google Trust Services',
  title: 'A free certificate from Google Trust Services',
  seoTitle: 'A free Google Trust Services certificate for your pod',
  description:
    'Get a free certificate from Google Trust Services for your podu.dev pod: an EAB key from a Google Cloud project, then acme.sh, certbot, Posh-ACME, win-acme or Caddy, with an RSA key.',
  lede: md(
    'Google\'s CA (also called Google Public CA, run by Google Trust Services). Free, with limits Google publishes, and a test server. You need a Google account and a Google Cloud project.',
  ),
  sections: [
    {
      id: 'rsa',
      title: 'Use an RSA key with Google for now',
      blocks: [
        p(
          'In December 2026 Google announced that ECDSA certificates from its P-256 intermediates now last at most **60 days**, that it will revoke those intermediates "on or before March 15, 2027", and that it "may temporarily stop ECDSA issuance". RSA issuance is unchanged. acme.sh and certbot make ECDSA keys by default, so the commands below ask for RSA.',
        ),
      ],
    },
    {
      id: 'terms',
      title: 'Free terms',
      blocks: [
        table(
          'Google Trust Services’ free terms',
          ['', 'Google Trust Services'],
          [
            ['Price', '"There is no charge for requesting certificates from Public CA"'],
            [
              'Certificate lasts',
              '90 days by default (Posh-ACME\'s comparison). ECDSA from P-256 intermediates: 60 days at most, since December 2026',
            ],
            ['Works with ACME and acme.sh', '**Yes.** acme.sh has it built in as `--server google`. Google\'s ACME server is live and supports renewal hints (ARI)'],
            ['Names', 'Your pod name. Google doesn\'t publish a name limit for Public CA'],
            ['Account', 'A Google Cloud project and one EAB key per ACME account'],
            [
              'Billing / card',
              'Certificates are free: Google\'s tutorial says "There is no charge for requesting certificates from Public CA". The tutorial has no billing step, but Google\'s Certificate Manager pricing page says "You need a billing account to use Certificate Manager", so Google may ask you to link one (with a card) when you turn the API on. Certificates stay free either way',
            ],
            [
              'Rate limits',
              'Per Cloud project: 100 new orders an hour; new accounts 25 a minute and 100 an hour; 300 new authorizations an hour; and more. No per-domain limit is listed',
            ],
            ['ACME directory', `\`${GOOGLE_URL}\``],
            ['Test server', `\`${GOOGLE_TEST_URL}\` (needs its own EAB key; certificates aren't trusted)`],
            ['CAA name', '`pki.goog`'],
            ['Web check / DNS check', 'Both (also TLS-ALPN)'],
          ],
        ),
      ],
    },
    {
      id: 'eab',
      title: 'Get the EAB key, step by step',
      blocks: [
        p('You can do this from any computer. You don\'t need to do it on your server.'),
        steps(
          item(
            '**Get the gcloud tool.** Install the [Google Cloud CLI](https://cloud.google.com/sdk/docs/install), or open **Cloud Shell** in the Google Cloud console, which already has it.',
          ),
          item('**Sign in:**', code('gcloud init')),
          item(
            '**Make a project just for certificates.** The ID must be unique across all of Google Cloud, so add something personal:',
            code(['gcloud projects create alice-podu-certs', 'gcloud config set project alice-podu-certs'].join('\n')),
          ),
          item(
            '**Turn on the Public CA API:**',
            code('gcloud services enable publicca.googleapis.com'),
            p('If this asks you to link a billing account, that\'s the billing question above.'),
          ),
          item(
            '**Give yourself permission to make keys.** You already have it if you created the project. Otherwise, the project owner runs:',
            code(
              [
                'gcloud projects add-iam-policy-binding alice-podu-certs \\',
                '  --member=user:you@gmail.com \\',
                '  --role=roles/publicca.externalAccountKeyCreator',
              ].join('\n'),
            ),
          ),
          item(
            '**Make the key:**',
            code('gcloud publicca external-account-keys create'),
            p('The answer has two fields. `keyId` is your **EAB key ID**. `b64MacKey` is your **EAB HMAC key**.'),
          ),
          item(
            '**Use it within 7 days.** Google: "You must use an EAB secret within 7 days of obtaining it." Each key makes **one** ACME account. For a second server or tool, make a new key (step 6). The account itself never expires.',
          ),
        ),
        p(
          '**Don\'t delete the project** while you use its certificates. "Deleting a Google Cloud project invalidates all the ACME accounts that you have linked to the project."',
        ),
        p('**A key for the test server:**'),
        code(
          [
            'gcloud config set api_endpoint_overrides/publicca https://preprod-publicca.googleapis.com/',
            'gcloud publicca external-account-keys create',
            'gcloud config unset api_endpoint_overrides/publicca',
          ].join('\n'),
        ),
        p('The last line switches gcloud back to real keys.'),
      ],
    },
    {
      id: 'acme-sh',
      title: 'acme.sh',
      blocks: [
        code(
          [
            'acme.sh --upgrade',
            'acme.sh --register-account -m you@example.com --server google \\',
            '  --eab-kid YOUR_KEYID --eab-hmac-key YOUR_B64MACKEY',
          ].join('\n'),
        ),
        p('Web check:'),
        code('acme.sh --issue --server google -k 2048 -d alice.podu.dev -w /var/www/html'),
        p('DNS check:'),
        code(
          [
            'acme.sh --issue --server google -k 2048 --dns -d alice.podu.dev --yes-I-know-dns-manual-mode-enough-go-ahead-please',
            'acme.sh --renew -d alice.podu.dev --yes-I-know-dns-manual-mode-enough-go-ahead-please',
          ].join('\n'),
        ),
        p('`-k 2048` asks for an RSA key (see [the warning at the top of this page](/guides/https/other-cas/google#rsa)).'),
        p('**Test first:** use `--server googletest` with a test-server key (register once with `--server googletest`).'),
        p(
          '**Already have a certificate for this pod in acme.sh?** acme.sh keeps RSA and ECDSA certificates in **different folders**. Your old ECDSA certificate is in `~/.acme.sh/alice.podu.dev_ecc/`. The new RSA one goes into `~/.acme.sh/alice.podu.dev/`. That means:',
        ),
        steps(
          item('The old certificate keeps renewing with its old CA. Stop it once the new one works:', code('acme.sh --remove -d alice.podu.dev --ecc')),
          item(
            'Run `--install-cert` again for the new certificate ([Install the certificate](/guides/https/manage#install)), so your web server uses the new files.',
          ),
        ),
        p('To make Google the default: `acme.sh --set-default-ca --server google`.'),
      ],
    },
    {
      id: 'certbot',
      title: 'certbot',
      blocks: [
        p('Register once:'),
        code(
          [
            `sudo certbot register --server ${GOOGLE_URL} \\`,
            '  --eab-kid YOUR_KEYID --eab-hmac-key YOUR_B64MACKEY \\',
            '  --email you@example.com --no-eff-email --agree-tos',
          ].join('\n'),
        ),
        p('Get the certificate. Web check with nginx:'),
        code([`sudo certbot --nginx --server ${GOOGLE_URL} \\`, '  --key-type rsa -d alice.podu.dev'].join('\n')),
        p('DNS check (this is the example in Google\'s own tutorial, plus the RSA option):'),
        code(
          [
            'sudo certbot certonly --manual --preferred-challenges dns-01 \\',
            `  --server ${GOOGLE_URL} \\`,
            '  --key-type rsa -d alice.podu.dev',
          ].join('\n'),
        ),
        p(
          '**Replacing an existing certificate:** add `--cert-name alice.podu.dev --force-renewal`. certbot only changes an existing certificate\'s key type when you give both `--cert-name` and `--key-type`, so always include both. Then check: `sudo grep \'^server\' /etc/letsencrypt/renewal/alice.podu.dev.conf`.',
        ),
        p(
          `**Test first:** register and request with \`--server ${GOOGLE_TEST_URL}\` and a test-server key. Don't use \`--dry-run\` here; with a custom server it can make real certificates.`,
        ),
      ],
    },
    {
      id: 'posh-acme',
      title: 'Posh-ACME',
      blocks: [
        code(
          [
            'Set-PAServer GOOGLE_PROD          # or GOOGLE_STAGE to test',
            "New-PAAccount -ExtAcctKID 'YOUR_KEYID' -ExtAcctHMACKey 'YOUR_B64MACKEY' -Contact 'you@example.com' -AcceptTOS",
            'New-PACertificate alice.podu.dev',
          ].join('\n'),
        ),
        p('Posh-ACME makes RSA keys (3072-bit) by default, which is what you want here.'),
      ],
    },
    {
      id: 'win-acme',
      title: 'win-acme',
      blocks: [
        code(
          `wacs.exe --baseuri "${GOOGLE_URL}" --eab-key-identifier "YOUR_KEYID" --eab-key "YOUR_B64MACKEY" --emailaddress "you@example.com" --accepttos`,
        ),
        p('Then continue in the menu. If win-acme asks which key type to use, choose RSA.'),
      ],
    },
    {
      id: 'caddy',
      title: 'Caddy',
      blocks: [
        code(
          [
            '{',
            '\temail you@example.com',
            `\tacme_ca ${GOOGLE_URL}`,
            '\tacme_eab {',
            '\t\tkey_id YOUR_KEYID',
            '\t\tmac_key YOUR_B64MACKEY',
            '\t}',
            '\tkey_type rsa2048',
            '}',
            '',
            'alice.podu.dev {',
            '\troot * /var/www/html',
            '\tfile_server',
            '}',
          ].join('\n'),
        ),
        p(
          'Caddy makes the account once and stores it. If you wipe Caddy\'s data folder, you\'ll need a new key (each key works only once).',
        ),
      ],
    },
    {
      id: 'renew',
      title: 'Renewing with Google',
      blocks: [
        list(
          'With an RSA key: 90 days, so renew around day 60. Google asks clients to use ARI (renewal hints from the CA) where they can, and to renew at two-thirds of the lifetime. certbot, acme.sh and win-acme handle this automatically for Way A.',
          'Way B: renew by hand around day 60 (day 40 for a 60-day ECDSA certificate).',
        ),
      ],
    },
  ],
};

// ---------- Actalis ----------

const ACTALIS_URL = 'https://acme-api.actalis.com/acme/directory';

const ACTALIS: OtherCaPage = {
  slug: 'actalis',
  path: path('actalis'),
  label: 'Actalis',
  title: 'A free certificate from Actalis',
  seoTitle: 'A free Actalis certificate for your pod',
  description:
    'Get a free 90-day Actalis certificate for your podu.dev pod with acme.sh, certbot, Posh-ACME, win-acme or Caddy: the free plan, the EAB keys and the commands. And why SSL.com is not listed.',
  lede: md(
    'Actalis is an Italian CA. Its free plan gives "Unlimited SSL Domain Validation (DV) Certificates – single domain – valid for 90 days with ACME activation".',
  ),
  sections: [
    {
      id: 'terms',
      title: 'Free terms',
      blocks: [
        p(
          'Actalis gives **single-name** certificates (one name, and `www.` of it). That\'s fine for a pod: you only need `alice.podu.dev`. It publishes no rate limits, and has no test server listed.',
        ),
        table(
          'Actalis’s free terms',
          ['', 'Actalis'],
          [
            ['Price', 'Free plan, "0 €". "Automatic ACME activation gives you unlimited 90-day DV certificates"'],
            ['Certificate lasts', '90 days'],
            ['Names', 'Single domain. Actalis\'s own example adds `www.`; for a pod, just `alice.podu.dev`'],
            ['Account', 'A free Actalis account. "Only one Free Plan can be activated per account"'],
            [
              'Card',
              'The free plan page doesn\'t mention one. Actalis\'s ACME setup guide lists "an online payment method" among its prerequisites, so you may be asked for one',
            ],
            ['Rate limits', 'Not published'],
            ['ACME directory', `\`${ACTALIS_URL}\``],
            ['CAA name', '`actalis.it` (secondary sources; Actalis\'s directory doesn\'t list one)'],
            ['Web check / DNS check', 'Both (Actalis also supports the newer `dns-persist-01`)'],
            ['Test server', 'None found'],
          ],
        ),
        p(
          '**Note:** one Actalis guide page says the Free Plan "lasts for 90 days and can be used for 4 Single Domain DV SSL Certificates". The plan page says 4 is the limit **without** ACME and "unlimited" with ACME. Check your Customer Area to see what your plan shows.',
        ),
      ],
    },
    {
      id: 'eab',
      title: 'Get the EAB keys',
      blocks: [
        ol(
          'Activate the free plan at [actalis.com/activate-free-plan](https://www.actalis.com/activate-free-plan) (sign in or register at checkout).',
          'Sign in to your **Customer Area**.',
          'Open **Manage with ACME**.',
          'Under **ACME Credentials**, copy the **KID** and the **KEY**.',
        ),
      ],
    },
    {
      id: 'acme-sh',
      title: 'acme.sh',
      blocks: [
        code(
          [
            'acme.sh --register-account --server actalis -m you@example.com --eab-kid YOUR_KID --eab-hmac-key YOUR_KEY',
            'acme.sh --issue --server actalis -d alice.podu.dev -w /var/www/html',
          ].join('\n'),
        ),
        p(
          'For the DNS check, use `--dns` and the manual flag, then `--renew`, exactly as on [the ZeroSSL page](/guides/https/other-cas/zerossl#acme-sh). Replacing an existing certificate: add `--force`, as on the ZeroSSL page.',
        ),
      ],
    },
    {
      id: 'certbot',
      title: 'certbot',
      blocks: [
        p('This is Actalis\'s own command, with nginx instead of Apache:'),
        code(
          [
            `sudo certbot --nginx --server ${ACTALIS_URL} \\`,
            '  --eab-kid YOUR_KID --eab-hmac-key YOUR_KEY \\',
            '  -d alice.podu.dev --agree-tos -m you@example.com --no-eff-email',
          ].join('\n'),
        ),
        p('DNS check: use `certonly --manual --preferred-challenges dns` instead of `--nginx`.'),
      ],
    },
    {
      id: 'posh-acme',
      title: 'Posh-ACME',
      blocks: [
        code(
          [
            'Set-PAServer ACTALIS_PROD',
            "New-PAAccount -ExtAcctKID 'YOUR_KID' -ExtAcctHMACKey 'YOUR_KEY' -Contact 'you@example.com' -AcceptTOS",
            'New-PACertificate alice.podu.dev',
          ].join('\n'),
        ),
      ],
    },
    {
      id: 'win-acme',
      title: 'win-acme',
      blocks: [
        p('Actalis\'s guide shows the same options for IIS with `--source iis`:'),
        code(
          `wacs.exe --baseuri "${ACTALIS_URL}" --eab-key-identifier "YOUR_KID" --eab-key "YOUR_KEY" --emailaddress "you@example.com" --accepttos`,
        ),
      ],
    },
    {
      id: 'caddy',
      title: 'Caddy',
      blocks: [
        p(
          `As on [the ZeroSSL page](/guides/https/other-cas/zerossl#caddy), with \`acme_ca ${ACTALIS_URL}\` and your KID and KEY in \`acme_eab\`.`,
        ),
      ],
    },
    {
      id: 'careful',
      title: 'Be extra careful with the DNS check',
      blocks: [
        p(
          'Posh-ACME reports that Actalis leaves failed checks "processing" and never retries them. Only continue once `dig` shows your value ([B3](/guides/https/dns-check#b3)).',
        ),
      ],
    },
    {
      id: 'ssl-com',
      title: 'Why we don’t list SSL.com',
      blocks: [
        p('Some guides suggest SSL.com as another free CA. **We don\'t recommend it**, for three reasons:'),
        list(
          '**Its free how-to page is gone.** SSL.com\'s page about free 90-day ACME certificates no longer exists.',
          '**Its ACME page says you pay as normal:** "there is no charge for using it. You pay for SSL.com certificates as normal."',
          '**A funded account can be charged.** Posh-ACME warns: "If your SSL.com account has funds available, you will be charged for a paid 1-year certificate instead of a free 90-day certificate. There is no known way to request only a free certificate."',
        ),
        p(
          'So use [ZeroSSL](/guides/https/other-cas/zerossl), [Google Trust Services](/guides/https/other-cas/google) or Actalis instead. All three are free.',
        ),
      ],
    },
  ],
};

/** The four pages, in reading (and pager) order. */
export const OTHER_CA_PAGES: readonly OtherCaPage[] = [OVERVIEW, ZEROSSL, GOOGLE, ACTALIS];

export function otherCaPage(slug: OtherCaPage['slug']): OtherCaPage {
  const page = OTHER_CA_PAGES.find((x) => x.slug === slug);
  if (!page) throw new Error(`No other-CA guide page "${slug}"`);
  return page;
}

/** Every page's path, for the sitemap. */
export const OTHER_CA_PATHS: readonly string[] = OTHER_CA_PAGES.map((x) => x.path);

/** The overview: the breadcrumb parent of the three CA pages. */
export const OTHER_CAS_OVERVIEW = { href: OVERVIEW.path, text: OVERVIEW.label };
