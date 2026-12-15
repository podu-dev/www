import type { NextConfig } from 'next';
import { fileURLToPath } from 'node:url';
import { dashOrigin } from './src/lib/dash-origin.mjs';
import { turnstileSiteKey } from './src/lib/turnstile-key.mjs';

// Fail the build early on a bad NEXT_PUBLIC_DASH_URL (the value is inlined into the pages and the CSP).
dashOrigin(process.env.NEXT_PUBLIC_DASH_URL);
// The same for the Turnstile site key; unset still builds, with a warning (the checks then carry no token).
if (!turnstileSiteKey(process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY)) {
  console.warn(
    'Warning: NEXT_PUBLIC_TURNSTILE_SITE_KEY is not set. The name check and Look up will send no Turnstile token, which the dashboard refuses once its TURNSTILE_SECRET is set.',
  );
}

/**
 * A fully static export: no server, no API routes, no cookies. `out/` is uploaded as is.
 * Security and cache headers can't be set here for an export; scripts/postbuild.mjs writes out/_headers.
 */
const nextConfig: NextConfig = {
  output: 'export',
  trailingSlash: false,
  images: { unoptimized: true },
  poweredByHeader: false,
  webpack(config, { isServer, webpack }) {
    // Next.js always bundles a polyfill module for older browsers. The browserslist in package.json targets browsers
    // that have all of it natively, so swap it for an empty module (fewer bytes, no legacy-JavaScript flag).
    if (!isServer) {
      config.plugins.push(
        new webpack.NormalModuleReplacementPlugin(/[\\/]build[\\/]polyfills[\\/]polyfill-module(\.js)?$/, fileURLToPath(new URL('./src/lib/no-legacy-polyfills.js', import.meta.url))),
      );
    }
    return config;
  },
};

export default nextConfig;
