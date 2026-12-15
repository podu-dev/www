// Replaces Next.js's built-in polyfill module (see next.config.ts). What it patched (String trimStart/trimEnd, Symbol
// description, Array flat/flatMap/at, Promise finally, Object fromEntries/hasOwn) is native in every browser of the
// package.json browserslist. URL.canParse is the exception (Chrome 120, Firefox 115, Safari 17): no code on this site
// calls it, so don't start using it without a fallback.
export {};
