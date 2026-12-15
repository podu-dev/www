/**
 * V8 explicit compile hints for the exported JavaScript. A script whose first line is `//# allFunctionsCalledOnLoad`
 * is compiled eagerly while it streams in, on a background thread, instead of function by function on the main thread
 * when the page first runs it. Next.js's runtime and React run almost all of their code during hydration, so this
 * moves most of that compile work off the main thread (shorter long tasks). Browsers without the feature read a
 * plain comment. Plain Node, no dependencies; scripts/postbuild.mjs applies it and scripts/check-out.mjs verifies it.
 */

export const COMPILE_HINT = '//# allFunctionsCalledOnLoad';

/** True when the hint is the script's first line (the only place V8 reads it). */
export const hasCompileHint = (js) => js.startsWith(`${COMPILE_HINT}\n`);

/** The script with the hint as its first line (unchanged if it already has it). */
export const addCompileHint = (js) => (hasCompileHint(js) ? js : `${COMPILE_HINT}\n${js}`);

/**
 * Whether a file in out/ (relative path) gets the hint: every JavaScript chunk under _next/static/chunks, except
 * the `nomodule` polyfills that modern browsers never load.
 */
export const wantsCompileHint = (rel) => /^_next\/static\/chunks\/.+\.js$/.test(rel) && !/(^|\/)polyfills-[^/]*\.js$/.test(rel);
