export const NOJS_OPEN = { 'data-nojs-open': '' } as const;
export const NOJS_HIDE = { 'data-nojs-hide': '' } as const;
export const NOJS_SPAN = { 'data-nojs-span': '' } as const;

const CSS =
  'details[data-nojs-open]::details-content{content-visibility:visible;display:block}' +
  'details[data-nojs-open]>summary>svg{display:none}' +
  'details[data-nojs-open]>summary{cursor:auto}' +
  '[data-nojs-hide]{display:none}' +
  '[data-nojs-span]{grid-column:1/-1;margin-top:var(--nojs-gap,0)}';

export function OpenWithoutJs() {
  return <noscript dangerouslySetInnerHTML={{ __html: `<style>${CSS}</style>` }} />;
}
