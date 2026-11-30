export type FaqEntry = { id: string; topic: string; text: string };
export type FaqFilter = { query: string; topic: string | null };
export type FaqView = { ids: string[]; topics: string[]; empty: boolean };

export function normalizeText(text: string): string {
  return text
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/['\u2018\u2019]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export function matchesQuery(text: string, query: string): boolean {
  const words = normalizeText(query).split(' ').filter(Boolean);
  if (words.length === 0) return true;
  const hay = normalizeText(text);
  return words.every((w) => hay.includes(w));
}

export function faqView(entries: readonly FaqEntry[], { query, topic }: FaqFilter): FaqView {
  const shown = entries.filter((e) => (topic === null || e.topic === topic) && matchesQuery(e.text, query));
  const ids = shown.map((e) => e.id);
  const topics = [...new Set(shown.map((e) => e.topic))];
  return { ids, topics, empty: ids.length === 0 };
}

export function topicCounts(entries: readonly FaqEntry[], query: string): { total: number; byTopic: Record<string, number> } {
  const byTopic: Record<string, number> = {};
  let total = 0;
  for (const e of entries) {
    if (!matchesQuery(e.text, query)) continue;
    total += 1;
    byTopic[e.topic] = (byTopic[e.topic] ?? 0) + 1;
  }
  return { total, byTopic };
}

export function fillQuery(template: string, query: string): string {
  return template.split('{query}').join(query.trim());
}

export function hashId(hash: string): string | null {
  const raw = hash.replace(/^#/, '');
  if (!raw) return null;
  try {
    return decodeURIComponent(raw);
  } catch {
    return raw;
  }
}

export function groupFaq<T extends { id: string; topic: string }, U extends { id: string; title: string }>(
  items: readonly T[],
  topics: readonly U[],
): (U & { items: T[] })[] {
  const known = new Set(topics.map((t) => t.id));
  for (const item of items) {
    if (!known.has(item.topic)) throw new Error(`content/faq.json: question "${item.id}" has unknown topic "${item.topic}"`);
  }
  return topics.map((t) => ({ ...t, items: items.filter((i) => i.topic === t.id) })).filter((g) => g.items.length > 0);
}
