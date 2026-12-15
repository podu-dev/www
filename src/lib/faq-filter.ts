/**
 * The FAQ page's filter logic (src/app/faq): search text matching, the topic filter, grouping by topic and reading a
 * deep-link hash. Pure functions; the client island applies their result to the server-rendered list.
 */

/** One question as the filter sees it: its id, its topic id and its whole text (question and answer). */
export type FaqEntry = { id: string; topic: string; text: string };
/** `topic` null = all questions. */
export type FaqFilter = { query: string; topic: string | null };
/** The question ids and topic ids left in view, in page order; `empty` when no question is left. */
export type FaqView = { ids: string[]; topics: string[]; empty: boolean };

/** Lowercase, without accents or apostrophes (so "dont" finds "don’t"), runs of white space as one space. */
export function normalizeText(text: string): string {
  return text
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/['\u2018\u2019]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

/** True when the text holds every word of the query (any order, any case, accents ignored). A blank query matches. */
export function matchesQuery(text: string, query: string): boolean {
  const words = normalizeText(query).split(' ').filter(Boolean);
  if (words.length === 0) return true;
  const hay = normalizeText(text);
  return words.every((w) => hay.includes(w));
}

/** Which questions and topic groups stay in view for a search and a topic. Groups with no question left are hidden. */
export function faqView(entries: readonly FaqEntry[], { query, topic }: FaqFilter): FaqView {
  const shown = entries.filter((e) => (topic === null || e.topic === topic) && matchesQuery(e.text, query));
  const ids = shown.map((e) => e.id);
  const topics = [...new Set(shown.map((e) => e.topic))];
  return { ids, topics, empty: ids.length === 0 };
}

/** How many questions match the search (all topics), in total and per topic id. Topics with none are left out. */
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

/** The no-match line with `{query}` replaced by the trimmed search text, taken literally. */
export function fillQuery(template: string, query: string): string {
  return template.split('{query}').join(query.trim());
}

/** The element id a location hash points at, decoded; null for no hash. A malformed escape is kept as typed. */
export function hashId(hash: string): string | null {
  const raw = hash.replace(/^#/, '');
  if (!raw) return null;
  try {
    return decodeURIComponent(raw);
  } catch {
    return raw;
  }
}

/**
 * The questions grouped by topic, in the topics' order, each group keeping the questions' own order. Topics with no
 * question are left out. A question whose topic isn't listed is a content error: the build stops.
 */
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
