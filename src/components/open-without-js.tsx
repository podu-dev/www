/**
 * Questions that show every answer when JavaScript is off. Mark each `<details>` with `NOJS_OPEN` and render
 * `<OpenWithoutJs />` once on the page: its `<noscript>` style shows the content of every marked disclosure, closed or
 * not, and hides the plus/cross (it means nothing then). With JavaScript the style is never applied, so the questions
 * start closed as rendered and nothing moves while the page loads (no open-then-close). `::details-content` is in every
 * current engine; an older browser skips the rule and keeps working disclosures. Allowed by the site's style-src.
 *
 * The same style hides controls that do nothing without the script (`NOJS_HIDE`, e.g. the FAQ's search field and
 * topics) and lets a grid item take every column then (`NOJS_SPAN`, the FAQ's question list beside the topics), moved
 * down by its `--nojs-gap` so the space the hidden controls leave keeps the page's rhythm.
 */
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
