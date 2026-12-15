/*
 * The "Do it yourself" HTTPS guide: getting, installing and looking after a free Let's Encrypt certificate for a pod
 * on your own computer or server. www-only text (the exported content has the /guides/https overview; this adds the
 * section on it and the four pages under it).
 *
 * Facts about Let's Encrypt (rate limits, certificate lifetimes, the end of expiry emails) are from letsencrypt.org,
 * among them https://letsencrypt.org/docs/rate-limits/ ; the commands were checked against the documentation of
 * certbot, acme.sh, win-acme (https://www.win-acme.com/), Posh-ACME and Caddy (https://caddyserver.com/docs/install).
 * All checked on 15 December 2026.
 * Re-check them before changing a command. Every example uses the pod `alice`; readers change it to their own name.
 */
import type { CopyLabels } from '@/content/types';
import { md, type MdParts } from '@/lib/inline-md';

/** One piece of a section, in reading order. */
export type DiyBlock =
  | { kind: 'p'; text: MdParts }
  | { kind: 'list'; items: MdParts[]; ordered?: boolean }
  /** A list whose items carry blocks of their own (a step with its command under it). */
  | { kind: 'block-list'; items: { text: MdParts; blocks: DiyBlock[] }[]; ordered?: boolean }
  /** A command or a file, shown whole with a Copy button. `copy: false` for sample output nobody should paste. */
  | { kind: 'code'; code: string; copy?: false }
  /** A table that scrolls sideways when it is wider than the screen. The caption names it for screen readers. */
  | { kind: 'table'; caption: string; head: MdParts[]; rows: MdParts[][] }
  /** A boxed aside ("Easiest of all: Caddy"). */
  | { kind: 'note'; title: MdParts; blocks: DiyBlock[] }
  | { kind: 'h3'; id: string; title: string };

export type DiySection = { id: string; title: string; blocks: DiyBlock[] };

export type DiyPage = {
  slug: 'web-check' | 'dns-check' | 'manage' | 'trouble';
  path: string;
  /** The page's short name: breadcrumb, pager and its card on /guides/https. */
  label: string;
  /** The h1. */
  title: string;
  /** The page's title in search results and tabs. */
  seoTitle: string;
  description: string;
  lede: MdParts;
  sections: DiySection[];
};

/** Block builders, from guide text written in a small part of Markdown (also used by the other-CA pages). */
export const p = (text: string): DiyBlock => ({ kind: 'p', text: md(text) });
export const list = (...items: string[]): DiyBlock => ({ kind: 'list', items: items.map(md) });
export const ol = (...items: string[]): DiyBlock => ({ kind: 'list', ordered: true, items: items.map(md) });
export const code = (text: string): DiyBlock => ({ kind: 'code', code: text });
export const table = (caption: string, head: string[], rows: string[][]): DiyBlock => ({
  kind: 'table',
  caption,
  head: head.map(md),
  rows: rows.map((r) => r.map(md)),
});

/** The Copy button on a command or file. */
export const DIY_COPY: CopyLabels = {
  idle: 'Copy',
  done: 'Copied',
  failed: 'Couldn\u2019t copy. The text is selected, so you can copy it yourself.',
};

const BASE = '/guides/https';
const path = (slug: DiyPage['slug']) => `${BASE}/${slug}`;

// ---------- The "Do it yourself" section on /guides/https ----------

/** On /guides/https, after "On your own server": what the guide is for, the words, the choice, then a card per page. */
export const DIY_OVERVIEW: DiySection = {
  id: 'diy',
  title: 'Do it yourself',
  blocks: [
    p(
      'This guide shows you how to get a free certificate for your pod (for example `alice.podu.dev`) on your own computer or server. It also covers renewing it, replacing it, cancelling it and installing it. You don\'t need to know anything about certificates to follow it. Copy the commands, change `alice` to your pod\'s name, and follow the steps in order.',
    ),
    p('Podu never sees your certificate or your private key. They are made on your computer and stay there.'),
    { kind: 'h3', id: 'diy-need', title: 'Step 0: Do you even need this?' },
    p('Answer one question: **where does your pod point?**'),
    table(
      'Do you need to get a certificate yourself?',
      ['Your pod points at…', 'What to do'],
      [
        [
          'Vercel, Netlify, GitHub Pages, Render, Cloudflare Pages, Railway or Fly.io',
          '**Nothing.** Your host makes and renews the certificate for you. Close this guide.',
        ],
        [
          'A hosting control panel (cPanel, DirectAdmin, Plesk)',
          'Use the panel\'s own free certificate button (often called "Let\'s Encrypt" or "AutoSSL"). It renews by itself.',
        ],
        ['**Your own server or computer** (a VPS, a home server, a Raspberry Pi, your PC), using A records', '**This guide is for you.**'],
      ],
    ),
    { kind: 'h3', id: 'diy-words', title: 'The words you\u2019ll see' },
    p('You only need five:'),
    list(
      '**Certificate:** a file that proves to browsers that `alice.podu.dev` is really yours. Browsers show the padlock when it\'s valid. It\'s public; anyone may see it.',
      '**Private key:** a secret file that belongs to the certificate. **Never share it, email it, or put it on GitHub.** Whoever has it can pretend to be your site.',
      '**Let\'s Encrypt:** a free, non-profit organisation that gives out certificates. Every tool in this guide uses it.',
      '**Renew:** getting a fresh certificate before the old one runs out. Certificates last 90 days today. From **10 February 2027**, new ones last **64 days**.',
      '**Challenge:** how Let\'s Encrypt checks the pod is yours. There are two kinds, and you\'ll pick one below.',
    ),
    { kind: 'h3', id: 'diy-pick', title: 'Step 1: Pick your way' },
    p('Let\'s Encrypt has to check that you control `alice.podu.dev`. You choose how:'),
    table(
      'Way A and Way B side by side',
      ['', '**Way A: Web check (HTTP-01)**', '**Way B: DNS check (DNS-01)**'],
      [
        [
          'How it works',
          'Let\'s Encrypt visits `http://alice.podu.dev` on port 80 and looks for a small file your tool puts there',
          'You add a TXT record in your Podu dashboard and Let\'s Encrypt reads it',
        ],
        [
          'You need',
          'A server that the internet can reach on **port 80**',
          'Only your Podu dashboard. It works from **any computer**, even one behind a home router',
        ],
        ['Renewing', '**Automatic**, forever', '**Manual**: you repeat the TXT step every renewal'],
        [
          'Best for',
          'VPS and cloud servers',
          'Home servers behind a router or mobile network, servers where port 80 is blocked, or making the certificate on your PC and copying it to a server',
        ],
      ],
    ),
    p(
      '**Not sure?** If your pod points at a VPS (DigitalOcean, Hetzner, AWS, Oracle and so on), use **Way A**. If your server is at home, try **Way B**: many home and mobile internet connections block or share port 80.',
    ),
    p('Run this to test port 80 from outside. It works from any computer:'),
    code('curl -I http://alice.podu.dev'),
    p(
      'If you get any reply that starts with `HTTP/`, port 80 is reachable and Way A will work. If it hangs or says "connection refused", use Way B.',
    ),
  ],
};

// ---------- Shared by the web check and the DNS check ----------

/** "Step 2: Install a tool", on both the web check and the DNS check page. */
const INSTALL_TOOL: DiySection = {
  id: 'tool',
  title: 'Step 2: Install a tool',
  blocks: [
    p('Pick **one** tool for your system. All are free.'),
    table(
      'Tools by system',
      ['Your system', 'Easiest tool', 'Install'],
      [
        [
          'Linux server (Ubuntu, Debian and so on)',
          '**certbot**',
          '`sudo apt install certbot` (add `python3-certbot-nginx` for nginx, or `python3-certbot-apache` for Apache)',
        ],
        [
          'Linux, no root access, or you like small tools',
          '**acme.sh**',
          '`curl https://get.acme.sh | sh -s email=you@example.com`, then close and reopen the terminal',
        ],
        ['macOS', '**certbot**', '`brew install certbot`'],
        [
          'Windows (PC or IIS server)',
          '**win-acme**',
          'Download from [win-acme.com](https://www.win-acme.com/), unzip, run `wacs.exe` as administrator',
        ],
        ['Windows, PowerShell users', '**Posh-ACME**', '`Install-Module -Name Posh-ACME -Scope CurrentUser`'],
        ['Want a web server that does it all by itself', '**Caddy**', 'See the "Easiest of all" box below'],
      ],
    ),
    {
      kind: 'note',
      title: md('Easiest of all: Caddy (Way A only).'),
      blocks: [
        p(
          'Caddy is a web server that gets and renews certificates on its own. Install it from [caddyserver.com](https://caddyserver.com/docs/install), then put this in `/etc/caddy/Caddyfile`:',
        ),
        code('alice.podu.dev {\n    root * /var/www/html\n    file_server\n}'),
        p(
          'Run `sudo systemctl reload caddy`, and you\'re done: no commands, no renewals. Port 80 or 443 must be reachable from the internet.',
        ),
      ],
    },
    {
      kind: 'note',
      title: md('acme.sh users, one setting first.'),
      blocks: [
        p(
          'acme.sh uses ZeroSSL by default, not Let\'s Encrypt. (It also makes ECC keys, P-384, by default, which every modern browser accepts.) Switch the CA to Let\'s Encrypt once:',
        ),
        code('acme.sh --set-default-ca --server letsencrypt'),
      ],
    },
  ],
};

// ---------- The four pages ----------

const WEB_CHECK: DiyPage = {
  slug: 'web-check',
  path: path('web-check'),
  label: 'Way A: Web check',
  title: 'Way A: Web check (automatic renewals)',
  seoTitle: 'HTTPS for your pod with the web check (HTTP-01)',
  description:
    'Get a free Let\u2019s Encrypt certificate for your podu.dev pod on a server the internet can reach on port 80, with certbot, acme.sh or Caddy. It renews by itself.',
  lede: md('Get a free certificate on a server that the internet can reach on port 80. It renews by itself.'),
  sections: [
    INSTALL_TOOL,
    {
      id: 'before',
      title: 'Before you start',
      blocks: [
        list(
          'Your pod has an A record pointing at your server\'s IP. Check with `dig +short alice.podu.dev`; it should print your server\'s IP.',
          'Port 80 is open in your firewall and your cloud provider\'s firewall.',
        ),
      ],
    },
    {
      id: 'a1',
      title: 'A1. Get the certificate',
      blocks: [
        p('**With nginx** (certbot sets nginx up for you):'),
        code('sudo certbot --nginx -d alice.podu.dev'),
        p('**With Apache:**'),
        code('sudo certbot --apache -d alice.podu.dev'),
        p(
          '**Any other web server**, or none (certbot starts a tiny server for a moment, so stop anything else on port 80 first):',
        ),
        code('sudo certbot certonly --standalone -d alice.podu.dev'),
        p(
          'The first time, certbot asks for an email address and asks you to accept the terms. Let\'s Encrypt no longer sends expiry emails (they stopped in June 2025), so the email is only for important account notices.',
        ),
        p('**With acme.sh**, if a web server already serves `/var/www/html`:'),
        code('acme.sh --issue -d alice.podu.dev -w /var/www/html'),
      ],
    },
    {
      id: 'a2',
      title: 'A2. Where your files are',
      blocks: [
        table(
          'Where each tool saves the files',
          ['Tool', 'Folder', 'Certificate (use this one)', 'Private key'],
          [
            ['certbot', '`/etc/letsencrypt/live/alice.podu.dev/`', '`fullchain.pem`', '`privkey.pem`'],
            ['acme.sh', 'Under `~/.acme.sh/`: acme.sh prints the exact folder when it finishes', '`fullchain.cer`', '`alice.podu.dev.key`'],
          ],
        ),
        p(
          'Always use the **full chain** file, not the single `cert.pem`. With the single file, some phones and older systems show errors.',
        ),
      ],
    },
    {
      id: 'a3',
      title: 'A3. Renewing happens by itself',
      blocks: [
        p(
          '**certbot** installs a timer that tries renewal twice a day and only renews when it\'s due. Test it without changing anything:',
        ),
        code('sudo certbot renew --dry-run'),
        p('**acme.sh** adds a daily cron job at install. Check it with `crontab -l`.'),
        p(
          'That\'s it. Skip to [Install the certificate](/guides/https/manage#install) if certbot didn\'t set up your web server for you.',
        ),
      ],
    },
  ],
};

const DNS_CHECK: DiyPage = {
  slug: 'dns-check',
  path: path('dns-check'),
  label: 'Way B: DNS check',
  title: 'Way B: DNS check (works from any computer)',
  seoTitle: 'HTTPS for your pod with the DNS check (DNS-01)',
  description:
    'Get a free Let\u2019s Encrypt certificate for your podu.dev pod from any computer, even behind a home router: certbot, acme.sh, win-acme or Posh-ACME, and a TXT record in your Podu dashboard.',
  lede: md('You\'ll do three things: start the tool, copy a value into your Podu dashboard, then let the tool finish.'),
  sections: [
    INSTALL_TOOL,
    {
      id: 'b1',
      title: 'B1. Start the tool',
      blocks: [
        p('**certbot** (Linux or macOS):'),
        code('sudo certbot certonly --manual --preferred-challenges dns -d alice.podu.dev'),
        p('**acme.sh:**'),
        code('acme.sh --issue --dns -d alice.podu.dev --yes-I-know-dns-manual-mode-enough-go-ahead-please'),
        p(
          '**win-acme** (Windows): run `wacs.exe` as administrator and start a new certificate with the **full options** menu, not the default one (the default uses the web check). Enter `alice.podu.dev` by hand, and when win-acme asks how to validate, choose **DNS** and then its **Manual** option. win-acme then shows the TXT record you need to create.',
        ),
        p('**Posh-ACME** (PowerShell):'),
        code('Set-PAServer LE_PROD\nNew-PACertificate alice.podu.dev -AcceptTOS'),
        p(
          '`Set-PAServer LE_PROD` picks the real Let\'s Encrypt server; use `LE_STAGE` instead to practise first. With no plugin named, Posh-ACME uses its **Manual** DNS plugin, which is exactly what you want here. Renew later with `Submit-Renewal`.',
        ),
        p('The tool now shows something like this:'),
        {
          kind: 'code',
          copy: false,
          code: 'Please deploy a DNS TXT record under the name:\n_acme-challenge.alice.podu.dev\nwith the following value:\nqLmV0dA1Pz3kX7rT2bN8yW5cH4eJ6sG9uF1oI0vK-_Q',
        },
        p(
          '**Leave that window open.** (acme.sh is different: it prints the value and exits. That\'s normal; you\'ll run a second command in B4.)',
        ),
      ],
    },
    {
      id: 'b2',
      title: 'B2. Add the value in your Podu dashboard',
      blocks: [
        ol(
          'Open **dash.podu.dev** › **My Pods** › your pod.',
          'Under **Verification**, choose **Add a verification record**.',
          'Under **What is it for?**, pick **Let\'s Encrypt DNS-01 (_acme-challenge)**. Podu sets the name for you.',
          'Paste the value exactly as the tool shows it. It\'s always **43 characters**, with **no quotes** and no spaces.',
          'Save.',
        ),
        p(
          'If you renewed before, an old value may still be there. Delete it, so only the new value is left. (The dashboard allows more than one value, but old ones only cause confusion.)',
        ),
      ],
    },
    {
      id: 'b3',
      title: 'B3. Wait until the record is live',
      blocks: [
        p('It usually takes about a minute. Check it:'),
        p('**Linux or macOS:**'),
        code('dig +short TXT _acme-challenge.alice.podu.dev'),
        p('**Windows:**'),
        code('nslookup -type=TXT _acme-challenge.alice.podu.dev'),
        p(
          'When you see your value in the answer, go on. If you don\'t see it, wait a minute and check again. **Don\'t continue before you see it.** Let\'s Encrypt allows only **5 failed checks per hour** for one name, and continuing too early wastes one.',
        ),
      ],
    },
    {
      id: 'b4',
      title: 'B4. Let the tool finish',
      blocks: [
        list(
          '**certbot, win-acme, Posh-ACME:** go back to the open window and press **Enter**.',
          '**acme.sh:** run the same command again with `--renew`:',
        ),
        code('acme.sh --renew -d alice.podu.dev --yes-I-know-dns-manual-mode-enough-go-ahead-please'),
        p(
          'You should see a success message and the folder where the files were saved (the same folders as in [A2](/guides/https/web-check#a2)). win-acme saves them under `C:\\ProgramData\\win-acme\\` unless you chose another place, and Posh-ACME prints its folder; run `Get-PACertificate | Format-List` to see the paths again.',
        ),
      ],
    },
    {
      id: 'b5',
      title: 'B5. Clean up',
      blocks: [
        p(
          'Delete the `_acme-challenge` TXT value in your dashboard. It isn\'t needed any more, and the next renewal will need a new one.',
        ),
      ],
    },
    {
      id: 'b6',
      title: 'B6. Renewing with Way B',
      blocks: [
        p(
          'Way B **does not renew by itself**, because the tool can\'t add the TXT record for you. **Repeat steps B1–B5** before the certificate runs out:',
        ),
        list(
          'With today\'s 90-day certificates, renew around **day 60**.',
          'From 10 February 2027 certificates last 64 days, so renew around **day 42**.',
          'Put a reminder in your calendar the day you get the certificate. **Let\'s Encrypt won\'t email you** before expiry.',
        ),
        p('Check how many days are left at any time with [Check a certificate](/guides/https/manage#check).'),
        {
          kind: 'note',
          title: md('Tired of renewing by hand?'),
          blocks: [
            p(
              'If your server can be reached on port 80, switch to [Way A](/guides/https/web-check) once and never think about it again. Just run the Way A command; certbot replaces the manual setup.',
            ),
          ],
        },
      ],
    },
  ],
};

const MANAGE: DiyPage = {
  slug: 'manage',
  path: path('manage'),
  label: 'Install and manage',
  title: 'Install and manage your certificate',
  seoTitle: 'Install, renew and revoke your pod\u2019s certificate',
  description:
    'Install a Let\u2019s Encrypt certificate for your podu.dev pod in nginx, Apache or IIS, then check, renew, reissue or revoke it with certbot or acme.sh. With a quick reference.',
  lede: md('Install the certificate in your web server, then check it, renew it, give it a new key, revoke it or stop renewing it.'),
  sections: [
    {
      id: 'install',
      title: 'Install the certificate in your web server',
      blocks: [
        p('If certbot\'s `--nginx` or `--apache`, or Caddy, did it for you, skip this.'),
        p('**nginx** (`/etc/nginx/sites-available/alice`):'),
        code(
          [
            'server {',
            '    listen 443 ssl;',
            '    server_name alice.podu.dev;',
            '',
            '    ssl_certificate     /etc/letsencrypt/live/alice.podu.dev/fullchain.pem;',
            '    ssl_certificate_key /etc/letsencrypt/live/alice.podu.dev/privkey.pem;',
            '',
            '    root /var/www/html;',
            '}',
            '',
            'server {',
            '    listen 80;',
            '    server_name alice.podu.dev;',
            '    return 301 https://$host$request_uri;',
            '}',
          ].join('\n'),
        ),
        p('Then run `sudo nginx -t && sudo systemctl reload nginx`.'),
        p('**Apache** (inside your `<VirtualHost *:443>`):'),
        code(
          [
            'SSLEngine on',
            'SSLCertificateFile    /etc/letsencrypt/live/alice.podu.dev/fullchain.pem',
            'SSLCertificateKeyFile /etc/letsencrypt/live/alice.podu.dev/privkey.pem',
          ].join('\n'),
        ),
        p('Then run `sudo a2enmod ssl && sudo apachectl configtest && sudo systemctl reload apache2`.'),
        p(
          '**acme.sh users:** don\'t point your web server at the `~/.acme.sh/` folder. Copy the files out with `--install-cert`. acme.sh remembers the command and repeats it after every renewal:',
        ),
        code(
          [
            'acme.sh --install-cert -d alice.podu.dev \\',
            '  --key-file       /etc/ssl/private/alice.podu.dev.key \\',
            '  --fullchain-file /etc/ssl/certs/alice.podu.dev.pem \\',
            '  --reloadcmd      "systemctl reload nginx"',
          ].join('\n'),
        ),
        p('**Windows / IIS:** win-acme can install into IIS for you. If you have PEM files and need a `.pfx` file:'),
        code('openssl pkcs12 -export -out alice.podu.dev.pfx -inkey privkey.pem -in fullchain.pem'),
        p('It asks for a password to protect the `.pfx` file. Remember it; Windows asks for it on import.'),
        p('**Made the certificate on your PC and need it on a server?** Copy both files over a secure connection, for example:'),
        code('scp fullchain.pem privkey.pem you@your-server:/etc/ssl/podu/'),
        p(
          'Then set the key so only its owner can read it: `chmod 600 /etc/ssl/podu/privkey.pem`. Never send the key by email or chat.',
        ),
      ],
    },
    {
      id: 'check',
      title: 'Check a certificate',
      blocks: [
        p('What\'s on your disk:'),
        code('openssl x509 -in fullchain.pem -noout -subject -issuer -dates'),
        p('What your site actually serves (this is what visitors get):'),
        code(
          'echo | openssl s_client -connect alice.podu.dev:443 -servername alice.podu.dev 2>/dev/null | openssl x509 -noout -dates',
        ),
        p('`notAfter` is the expiry date. All certificates certbot manages:'),
        code('sudo certbot certificates'),
        p('All certificates acme.sh manages:'),
        code('acme.sh --list'),
      ],
    },
    {
      id: 'renew',
      title: 'Renew now (same key)',
      blocks: [
        p('Way A, certbot (renews only what\'s due):'),
        code('sudo certbot renew'),
        p('Force one certificate early (use rarely, see [the limits](/guides/https/trouble#limits)):'),
        code('sudo certbot renew --cert-name alice.podu.dev --force-renewal'),
        p('acme.sh:'),
        code('acme.sh --renew -d alice.podu.dev --force'),
        p('Way B: repeat [steps B1–B5](/guides/https/dns-check#b1).'),
      ],
    },
    {
      id: 'reissue',
      title: 'Reissue with a new private key',
      blocks: [
        p('Do this if you think the key was copied, when a server is retired, or once a year as good practice.'),
        p('certbot:'),
        code('sudo certbot certonly --force-renewal --new-key -d alice.podu.dev'),
        p('certbot asks how to check the domain. For Way B, add `--manual --preferred-challenges dns` and do the TXT steps again.'),
        p(
          'acme.sh: add `--force` to your original `--issue` command. If you set up `--install-cert`, the new files are copied and your server is reloaded for you.',
        ),
        p('After reissuing, reload your web server. If you made the files on your PC, copy them to the server again.'),
      ],
    },
    {
      id: 'revoke',
      title: 'Revoke (cancel) a certificate',
      blocks: [
        p(
          'Revoke only when the **private key may have leaked**: a lost laptop, a key pushed to GitHub, a hacked server. Revoking makes browsers reject the certificate, so **get a new one (with a new key) first**, install it, then revoke the old one.',
        ),
        p('certbot:'),
        code('sudo certbot revoke --cert-name alice.podu.dev --reason keycompromise'),
        p('acme.sh:'),
        code('acme.sh --revoke -d alice.podu.dev'),
        p(
          'If you only want to stop using a certificate (you moved to Vercel, say), you **don\'t** need to revoke it. Stop renewing it and let it expire:',
        ),
        list('certbot: `sudo certbot delete --cert-name alice.podu.dev`', 'acme.sh: `acme.sh --remove -d alice.podu.dev`'),
      ],
    },
    {
      id: 'moved',
      title: 'Moved your pod to another host?',
      blocks: [
        p(
          'When the pod now points at Vercel or another platform, the new host issues its own certificate. Stop renewing on your old server, as above. Under Way A, renewals on the old server would fail anyway, because Let\'s Encrypt can no longer reach it.',
        ),
      ],
    },
    {
      id: 'reference',
      title: 'Quick reference',
      blocks: [
        table(
          'certbot and acme.sh commands',
          ['I want to…', 'certbot', 'acme.sh'],
          [
            ['Get a certificate (web check)', '`sudo certbot --nginx -d alice.podu.dev`', '`acme.sh --issue -d alice.podu.dev -w /var/www/html`'],
            [
              'Get a certificate (DNS check)',
              '`sudo certbot certonly --manual --preferred-challenges dns -d alice.podu.dev`',
              '`acme.sh --issue --dns -d alice.podu.dev --yes-I-know-dns-manual-mode-enough-go-ahead-please`, then `--renew` with the same flag',
            ],
            ['Test renewal', '`sudo certbot renew --dry-run`', 'add `--staging`'],
            ['Renew now', '`sudo certbot renew`', '`acme.sh --renew -d alice.podu.dev`'],
            ['New key', '`sudo certbot certonly --force-renewal --new-key -d alice.podu.dev`', 'add `--force` to the `--issue` command'],
            ['List certificates', '`sudo certbot certificates`', '`acme.sh --list`'],
            ['Revoke', '`sudo certbot revoke --cert-name alice.podu.dev --reason keycompromise`', '`acme.sh --revoke -d alice.podu.dev`'],
            ['Stop renewing', '`sudo certbot delete --cert-name alice.podu.dev`', '`acme.sh --remove -d alice.podu.dev`'],
          ],
        ),
      ],
    },
  ],
};

const TROUBLE: DiyPage = {
  slug: 'trouble',
  path: path('trouble'),
  label: 'Limits and fixes',
  title: 'Limits, fixes and keeping your key safe',
  seoTitle: 'Let\u2019s Encrypt limits and fixes for your pod',
  description:
    'Let\u2019s Encrypt rate limits for podu.dev pods, what common certificate errors mean and how to fix them, and how to keep your private key safe.',
  lede: md('Let\'s Encrypt\'s limits for podu.dev, what the errors mean and how to fix them, and how to keep your private key safe.'),
  sections: [
    {
      id: 'limits',
      title: 'Limits you should know',
      blocks: [
        p('All Podu pods share one Let\'s Encrypt allowance, because every pod sits under `podu.dev`. Please don\'t waste it.'),
        table(
          'Let\u2019s Encrypt limits',
          ['Limit (from [letsencrypt.org/docs/rate-limits](https://letsencrypt.org/docs/rate-limits/))', 'What it means for you'],
          [
            [
              '**50 new certificates a week for all of podu.dev**',
              'It\'s shared by every Podu user. If you see "too many certificates already issued for podu.dev", wait a day or two, or [get one from another free CA today](/guides/https/other-cas). Renewing your existing certificate doesn\'t count toward this.',
            ],
            [
              '**5 certificates a week for exactly the same name**',
              'Don\'t force-renew or reissue over and over. Test with `--dry-run` (certbot) or `--staging` (acme.sh) first.',
            ],
            [
              '**5 failed checks per hour for one name**',
              'Always confirm the TXT record or port 80 works *before* letting the tool continue. After 5 failures, wait an hour.',
            ],
          ],
        ),
        p(
          '**Testing safely.** Let\'s Encrypt has a test server whose certificates browsers don\'t trust, but which doesn\'t use up the real limits:',
        ),
        list('certbot: add `--dry-run` to `certonly` or `renew`, or `--test-cert` to keep the test certificate.', 'acme.sh: add `--staging`.'),
        p(
          '**Wildcards and sub-names.** Certificates are for your pod\'s own name only, `alice.podu.dev`. Podu pods don\'t have sub-names like `www.alice.podu.dev` or `api.alice.podu.dev`, so a wildcard certificate (`*.alice.podu.dev`) wouldn\'t cover anything.',
        ),
      ],
    },
    {
      id: 'errors',
      title: 'When something goes wrong',
      blocks: [
        table(
          'Errors and fixes',
          ['What you see', 'What it means', 'Fix'],
          [
            [
              '`Timeout during connect` or `Connection refused` (Way A)',
              'Let\'s Encrypt can\'t reach port 80',
              'Open port 80 in your server\'s and cloud provider\'s firewall. Check the A record points at **this** server. At home, port 80 may be blocked by your internet provider: use [Way B](/guides/https/dns-check)',
            ],
            [
              '`Incorrect TXT record` or `NXDOMAIN looking up TXT` (Way B)',
              'The value isn\'t live yet, or doesn\'t match',
              'Check with `dig` / `nslookup` until your value shows. Paste it again with no quotes or spaces. Delete old values',
            ],
            [
              '`too many certificates already issued for "podu.dev"`',
              'The shared weekly allowance is used up',
              'Wait a day or two, then try again, or [get one from another free CA today](/guides/https/other-cas). Your existing certificate keeps working until it expires',
            ],
            [
              '`too many certificates already issued for exact set of domains`',
              'You reissued `alice.podu.dev` 5 times this week',
              'Wait for the week to pass. Use the test server while you experiment',
            ],
            ['`too many failed authorizations recently`', '5 failed checks in an hour', 'Wait one hour, fix the cause, try once more'],
            [
              'Browser says "certificate expired"',
              'Renewal didn\'t run (Way B, or a broken timer)',
              'Renew now; for Way A, run `certbot renew --dry-run` to find out why',
            ],
            [
              'Browser says "not secure" but the dates look fine',
              'The web server still uses old files, or only `cert.pem`',
              'Point it at `fullchain.pem` and reload the web server',
            ],
            [
              '`http://alice.podu.dev` won\'t open in a browser',
              '`.dev` names only load over HTTPS in browsers',
              'Expected. Use `https://`. (Let\'s Encrypt itself can still use port 80 for Way A)',
            ],
            [
              'A `CAA` error',
              'A CAA record doesn\'t allow Let\'s Encrypt',
              'Podu sets no CAA records, so this is rare. Check with `dig CAA alice.podu.dev`. If your pod uses a CNAME, the domain it points to may have one. Otherwise write to support@podu.dev',
            ],
          ],
        ),
      ],
    },
    {
      id: 'key-safety',
      title: 'Keep your key safe',
      blocks: [
        list(
          'The private key never needs to leave the server that uses it. Make the certificate on that server if you can.',
          'Readable by its owner only: `chmod 600` (certbot and acme.sh already do this).',
          'Never commit `privkey.pem`, `*.key` or `*.pfx` to git. Add them to `.gitignore`.',
          'If a key leaks, reissue with a new key, install it, then revoke the old certificate (see [Revoke](/guides/https/manage#revoke)).',
          'Every certificate is published in public logs (Certificate Transparency). Anyone can see that `alice.podu.dev` has a certificate. That\'s normal and harmless; your key is never published.',
        ),
        p(
          'Still stuck? Write to support@podu.dev with your pod name and the exact error message. Never include your private key.',
        ),
      ],
    },
  ],
};

/** The four pages under /guides/https, in reading (and pager) order. */
export const DIY_PAGES: readonly DiyPage[] = [WEB_CHECK, DNS_CHECK, MANAGE, TROUBLE];

export function diyPage(slug: DiyPage['slug']): DiyPage {
  const page = DIY_PAGES.find((x) => x.slug === slug);
  if (!page) throw new Error(`No HTTPS guide page "${slug}"`);
  return page;
}

/** Every page's path, for the sitemap. */
export const DIY_PATHS: readonly string[] = DIY_PAGES.map((x) => x.path);
