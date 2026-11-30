const SIGNATURE = /String\.prototype\.trimStart\s*=\s*String\.prototype\.trimLeft/;

export const hasLegacyPolyfill = (js) => SIGNATURE.test(js);
