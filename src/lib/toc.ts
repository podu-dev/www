/**
 * "On this page": which section the reader is in. `headings` are the sections' headings in page order with their top
 * edge relative to the viewport; `line` is the reading line (px from the viewport top). The current section is the
 * last one whose heading is at or above the line, the first one before any is, and the last one once the end of the
 * page is in view (a short last section never reaches the line).
 */
export function activeTocId(headings: readonly { id: string; top: number }[], line: number, atEnd: boolean): string | null {
  if (headings.length === 0) return null;
  if (atEnd) return headings[headings.length - 1].id;
  let active = headings[0].id;
  for (const h of headings) if (h.top <= line) active = h.id;
  return active;
}

/**
 * The scrollTop that brings an item fully into view inside a scrolling list, or null when it already is. `top` and
 * `bottom` are the item's edges relative to the list's visible top; `height` is the list's visible height; `margin`
 * leaves a little room (e.g. for the focus ring) around the item.
 */
export function revealScrollTop(item: { top: number; bottom: number }, list: { scrollTop: number; height: number }, margin = 8): number | null {
  if (item.top < margin) return Math.max(0, list.scrollTop + item.top - margin);
  if (item.bottom > list.height - margin) {
    // Too tall to fit: show its top.
    if (item.bottom - item.top > list.height - 2 * margin) return list.scrollTop + item.top - margin;
    return list.scrollTop + item.bottom - list.height + margin;
  }
  return null;
}
