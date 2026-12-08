import { describe, expect, it } from 'vitest';
import { createHash } from 'node:crypto';
import {
  addCspMeta,
  cspHash,
  CSP_META_PREFIX,
  headersFile,
  inlineScripts,
  localTargets,
  redirectsFile,
  routeOf,
  scriptCsp,
} from '../scripts/lib/host-files.mjs';

const sha = (s: string) => `'sha256-${createHash('sha256').update(s, 'utf8').digest('base64')}'`;

describe('inlineScripts', () => {
  it('returns executable inline scripts only, byte for byte', () => {
    const html =
      '<head><script src="/a.js" async=""></script><script>self.a=1</script>' +
      '<script type="application/ld+json">{"x":1}</script><script id="x">\nb("é")\n</script>' +
      '<script type="module">c()</script><script type="text/javascript">d()</script></head>';
    expect(inlineScripts(html)).toEqual(['self.a=1', '\nb("é")\n', 'c()', 'd()']);
  });
});

describe('cspHash', () => {
  it('is the quoted sha256 of the UTF-8 text', () => {
    expect(cspHash('self.a=1')).toBe(sha('self.a=1'));
    expect(cspHash('b("é")')).toBe(sha('b("é")'));
  });
});

describe('scriptCsp and addCspMeta', () => {
  it('allows self plus each distinct script hash', () => {
    expect(scriptCsp(['a', 'b', 'a'])).toBe(`script-src 'self' https://challenges.cloudflare.com ${sha('a')} ${sha('b')}`);
  });

  it('puts the meta right after the charset meta, before any script', () => {
    const html = '<!DOCTYPE html><html><head><meta charSet="utf-8"/><meta name="viewport"/><script>x()</script></head></html>';
    const out = addCspMeta(html);
    expect(out).toBe(
      `<!DOCTYPE html><html><head><meta charSet="utf-8"/><meta http-equiv="Content-Security-Policy" content="script-src 'self' https://challenges.cloudflare.com ${sha('x()')}"/><meta name="viewport"/><script>x()</script></head></html>`,
    );
    expect(out.startsWith('<!DOCTYPE html>')).toBe(true);
    expect(out).toContain(CSP_META_PREFIX);
  });

  it('refuses a page twice or a page without a charset meta', () => {
    const once = addCspMeta('<head><meta charSet="utf-8"/><script>x()</script></head>');
    expect(() => addCspMeta(once)).toThrow(/already/);
    expect(() => addCspMeta('<head><script>x()</script></head>')).toThrow(/charset/);
  });
});

describe('routeOf', () => {
  it('maps exported files to their URL path', () => {
    expect(routeOf('index.html')).toBe('/');
    expect(routeOf('guides.html')).toBe('/guides');
    expect(routeOf('guides/vercel.html')).toBe('/guides/vercel');
    expect(routeOf('404.html')).toBe('/404');
  });
});

describe('localTargets', () => {
  it('lists same-site href/src values without query or hash, decoded', () => {
    const html =
      '<a href="/">h</a><a href="/#how">a</a><a href="/lookup?name=a&amp;b=1">l</a><link href="/icon.svg?abc"/>' +
      '<img src="/x.png"/><a href="https://dash.podu.dev/claim">c</a><a href="mailto:a@b">m</a><a href="#top">t</a>' +
      '<a href="//evil.example/x">e</a>';
    expect(localTargets(html)).toEqual(['/', '/', '/lookup', '/icon.svg', '/x.png', '//evil.example/x']);
  });
});

describe('headersFile', () => {
  const text = headersFile('https://dash.podu.dev');
  it('sets the security headers on every path, with the dashboard in connect-src', () => {
    expect(text).toMatch(/^\/\*\n/);
    expect(text).toContain('  Strict-Transport-Security: max-age=63072000; includeSubDomains\n');
    expect(text).not.toContain('preload');
    expect(text).toContain('  X-Content-Type-Options: nosniff\n');
    expect(text).toContain("frame-ancestors 'none'");
    expect(text).toContain("connect-src 'self' https://dash.podu.dev;");
    expect(text).not.toMatch(/google|gstatic|recaptcha/);
  });
  it('allows Cloudflare Turnstile (script and frame) and nothing broader', () => {
    const csp = /Content-Security-Policy: (.*)\n/.exec(text)![1];
    const directives = Object.fromEntries(csp.split('; ').map((d) => [d.split(' ')[0], d.split(' ').slice(1)]));
    expect(directives['script-src']).toEqual(["'self'", "'unsafe-inline'", 'https://challenges.cloudflare.com']);
    expect(directives['frame-src']).toEqual(['https://challenges.cloudflare.com']);
    expect(directives['connect-src']).toEqual(["'self'", 'https://dash.podu.dev']);
    expect(directives['default-src']).toEqual(["'self'"]);
    expect(csp.match(/challenges\.cloudflare\.com/g)).toHaveLength(2);
    expect(csp).not.toContain('*');
  });
  it('caches hashed assets for a year and keeps pages.dev out of search', () => {
    expect(text).toContain('/_next/static/*\n  Cache-Control: public, max-age=31536000, immutable\n');
    expect(text).toContain('https://:project.pages.dev/*\n  X-Robots-Tag: noindex\n');
    expect(text).toContain('/*.txt\n  X-Robots-Tag: noindex\n');
  });
  it('keeps every line within the host limit', () => {
    for (const line of text.split('\n')) expect(line.length).toBeLessThanOrEqual(2000);
  });
});

describe('redirectsFile', () => {
  it('sends dashboard paths to the dashboard', () => {
    const text = redirectsFile('https://dash.podu.dev');
    expect(text).toContain('/claim https://dash.podu.dev/claim 301\n');
    expect(text).toContain('/report https://dash.podu.dev/report 301\n');
    expect(text).toContain('/signin https://dash.podu.dev/signin 301\n');
    expect(text).toContain('/api/* https://dash.podu.dev/api/:splat 308\n');
  });
});
