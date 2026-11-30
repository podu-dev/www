# Podu www

Source of [www.podu.dev](https://www.podu.dev), the public site for Podu's free `name.podu.dev` subdomains. It has the
home page with the name checker, the host guides, the FAQ, the rules and policies, the security page and the pod
lookup.

The site is a static Next.js export, served by Cloudflare Pages. It has no server, no cookies and no API routes.
Anything that needs an account or a database lives on the dashboard at [dash.podu.dev](https://dash.podu.dev), whose
source is in [podu-dev/app](https://github.com/podu-dev/app).

## Calls to the dashboard

A few parts of the site call the dashboard from the browser:

| Page | Request |
|---|---|
| Home page name checker | `POST https://dash.podu.dev/api/check` |
| `/lookup` | `POST https://dash.podu.dev/api/lookup` |
| `/transparency` | `GET https://dash.podu.dev/api/transparency` |
| Every page, after load | `GET https://dash.podu.dev/api/announcements?site=www` |

The two POSTs send JSON `{ "name": "…", "token": "…" }` without cookies. `token` is a fresh invisible Cloudflare
Turnstile token. The dashboard only answers `https://www.podu.dev` (CORS), checks the token and limits requests per IP.
If the announcements request fails or takes longer than 4 seconds, the page shows nothing.

## Content

The text comes from the app, so the policies are written in one place only. The app generates `content/*.json` and
`content/security.txt`, and they are committed here. To refresh them from a checkout of the app:

```sh
npm run site:content -- --out <path to this repo>/content
```

The build fails if `content/manifest.json` has a schema version other than 1, or if a link in the content can't be
placed. `src/lib/site-href.ts` decides which links go to the dashboard.

## Build

Node 22 or later.

```sh
npm ci
npm run build      # the site is written to out/
npm run check:out  # pages, internal links, CSP and security.txt
```

Other scripts: `npm test`, `npm run lint`, `npm run typecheck`, `npm run dev`, and `npm run serve:out -- 4173`, which
serves `out/` locally with the same headers Pages uses.

The dashboard address and the public Turnstile site key are set at build time and baked into the pages. No secrets
are needed to build.

## Speed

- `browserslist` targets browsers from 2023 on, so the Next.js legacy polyfill module is replaced with an empty one.
  `check:out` fails if it comes back after an upgrade.
- `scripts/postbuild.mjs` adds `//# allFunctionsCalledOnLoad` to the top of each script. Chrome then compiles scripts
  while they download, which keeps Total Blocking Time low.
- Fonts fall back to metric-matched local fonts, so the layout doesn't shift when the web font loads.

## Headers and CSP

`scripts/postbuild.mjs` writes `_headers` and `_redirects` into `out/`. `_headers` sets HSTS, the security headers,
long caching for hashed assets and `noindex` on `*.pages.dev`. `_redirects` sends `/claim`, `/pods`, `/admin`,
`/report` and `/api/*` to the dashboard.

Next.js puts page data in inline scripts that differ on every page. Each HTML page gets a CSP meta tag with the
SHA-256 hashes of its own inline scripts. The `_headers` policy has to allow inline scripts, because one header can't
hold every page's hashes. Browsers enforce both policies, so a page only runs same-origin scripts and its own hashed
inline scripts.

## Cloudflare Pages

| Setting | Value |
|---|---|
| Build command | `npm run build` |
| Output directory | `out` |
| Node version | 22 (`.nvmrc`) |

## Licence

Code is MIT. The policy texts in `content/` are CC BY 4.0.
