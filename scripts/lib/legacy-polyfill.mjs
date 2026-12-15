/**
 * next.config.ts swaps Next.js's always-bundled polyfill module (next/dist/build/polyfills/polyfill-module.js) for an
 * empty one. This spots the module in a script, so scripts/check-out.mjs can fail the build if the swap ever stops
 * matching (e.g. after a Next.js upgrade moves the file). Plain Node, no dependencies.
 */

/** The module's first statement; ordinary code never assigns trimLeft to trimStart. */
const SIGNATURE = /String\.prototype\.trimStart\s*=\s*String\.prototype\.trimLeft/;

/** True when the script contains Next.js's legacy polyfill module. */
export const hasLegacyPolyfill = (js) => SIGNATURE.test(js);
