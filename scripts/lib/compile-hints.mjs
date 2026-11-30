export const COMPILE_HINT = '//# allFunctionsCalledOnLoad';

export const hasCompileHint = (js) => js.startsWith(`${COMPILE_HINT}\n`);

export const addCompileHint = (js) => (hasCompileHint(js) ? js : `${COMPILE_HINT}\n${js}`);

export const wantsCompileHint = (rel) => /^_next\/static\/chunks\/.+\.js$/.test(rel) && !/(^|\/)polyfills-[^/]*\.js$/.test(rel);
