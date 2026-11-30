export function activeTocId(headings: readonly { id: string; top: number }[], line: number, atEnd: boolean): string | null {
  if (headings.length === 0) return null;
  if (atEnd) return headings[headings.length - 1].id;
  let active = headings[0].id;
  for (const h of headings) if (h.top <= line) active = h.id;
  return active;
}

export function revealScrollTop(item: { top: number; bottom: number }, list: { scrollTop: number; height: number }, margin = 8): number | null {
  if (item.top < margin) return Math.max(0, list.scrollTop + item.top - margin);
  if (item.bottom > list.height - margin) {
    if (item.bottom - item.top > list.height - 2 * margin) return list.scrollTop + item.top - margin;
    return list.scrollTop + item.bottom - list.height + margin;
  }
  return null;
}
