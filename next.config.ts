import type { NextConfig } from 'next';
import { fileURLToPath } from 'node:url';
import { dashOrigin } from './src/lib/dash-origin.mjs';
import { turnstileSiteKey } from './src/lib/turnstile-key.mjs';

dashOrigin(process.env.NEXT_PUBLIC_DASH_URL);
if (!turnstileSiteKey(process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY)) {
  console.warn(
    'Warning: NEXT_PUBLIC_TURNSTILE_SITE_KEY is not set. The name check and Look up will send no Turnstile token, which the dashboard refuses once its TURNSTILE_SECRET is set.',
  );
}

const nextConfig: NextConfig = {
  output: 'export',
  trailingSlash: false,
  images: { unoptimized: true },
  poweredByHeader: false,
  webpack(config, { isServer, webpack }) {
    if (!isServer) {
      config.plugins.push(
        new webpack.NormalModuleReplacementPlugin(/[\\/]build[\\/]polyfills[\\/]polyfill-module(\.js)?$/, fileURLToPath(new URL('./src/lib/no-legacy-polyfills.js', import.meta.url))),
      );
    }
    return config;
  },
};

export default nextConfig;
