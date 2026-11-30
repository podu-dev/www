import { describe, expect, it } from 'vitest';
import { faqView, fillQuery, groupFaq, hashId, matchesQuery, normalizeText, topicCounts } from '@/lib/faq-filter';
import { FAQ } from '@/content';

const entries = [
  { id: 'free', topic: 'start', text: 'Is it really free? Yes. No paid tiers.' },
  { id: 'cname', topic: 'records', text: 'Why doesn’t my CNAME work? Check three things.' },
  { id: 'email', topic: 'email', text: 'How do I get email on my pod? Email (MX) is on request.' },
  { id: 'mx-cname', topic: 'email', text: 'Why can’t I add email (MX) to a pod that uses a CNAME?' },
];

describe('normalizeText', () => {
  it('lowercases, drops accents and folds curly apostrophes and runs of space', () => {
    expect(normalizeText('  Café  Señor\nDOESN’T ')).toBe('cafe senor doesnt');
  });
});

describe('matchesQuery', () => {
  it('matches everything for an empty or blank query', () => {
    expect(matchesQuery('anything', '')).toBe(true);
    expect(matchesQuery('anything', '   ')).toBe(true);
  });
  it('is case- and accent-insensitive', () => {
    expect(matchesQuery('Delete my account', 'DELETE')).toBe(true);
    expect(matchesQuery('Le café est fermé', 'cafe ferme')).toBe(true);
  });
  it('needs every word of the query, in any order', () => {
    expect(matchesQuery('How do I get email on my pod?', 'pod email')).toBe(true);
    expect(matchesQuery('How do I get email on my pod?', 'pod nameservers')).toBe(false);
  });
  it('ignores apostrophes, straight or curly, in the text and the query', () => {
    expect(matchesQuery('Why doesn’t my CNAME work?', "doesn't")).toBe(true);
    expect(matchesQuery('Why doesn’t my CNAME work?', 'doesnt')).toBe(true);
    expect(matchesQuery("Why don't I", 'don’t')).toBe(true);
  });
});

describe('faqView', () => {
  it('shows every question and topic with no query and no topic', () => {
    const v = faqView(entries, { query: '', topic: null });
    expect(v.ids).toEqual(['free', 'cname', 'email', 'mx-cname']);
    expect(v.topics).toEqual(['start', 'records', 'email']);
    expect(v.empty).toBe(false);
  });
  it('a topic shows only that group', () => {
    const v = faqView(entries, { query: '', topic: 'email' });
    expect(v.ids).toEqual(['email', 'mx-cname']);
    expect(v.topics).toEqual(['email']);
  });
  it('a search keeps the matches and hides groups left empty', () => {
    const v = faqView(entries, { query: 'cname', topic: null });
    expect(v.ids).toEqual(['cname', 'mx-cname']);
    expect(v.topics).toEqual(['records', 'email']);
  });
  it('search and topic together', () => {
    expect(faqView(entries, { query: 'cname', topic: 'email' }).ids).toEqual(['mx-cname']);
  });
  it('is empty when nothing matches', () => {
    const v = faqView(entries, { query: 'zzz', topic: null });
    expect(v).toEqual({ ids: [], topics: [], empty: true });
  });
});

describe('fillQuery', () => {
  it('puts the trimmed query in place of {query}, taken literally', () => {
    expect(fillQuery('No question matches “{query}”.', '  dns ')).toBe('No question matches “dns”.');
    expect(fillQuery('“{query}”', '$& $1')).toBe('“$& $1”');
  });
  it('fills the content’s no-match line', () => {
    expect(FAQ.noMatch.before).toContain('{query}');
    expect(fillQuery(FAQ.noMatch.before, 'zzz')).toContain('“zzz”');
  });
});

describe('hashId', () => {
  it('reads the id from a hash, decoded', () => {
    expect(hashId('#refused')).toBe('refused');
    expect(hashId('#a%20b')).toBe('a b');
    expect(hashId('')).toBeNull();
    expect(hashId('#')).toBeNull();
    expect(hashId('#%E0%A4%A')).toBe('%E0%A4%A');
  });
});

describe('groupFaq', () => {
  it('groups questions by topic, in topic order, keeping each question’s order', () => {
    const groups = groupFaq(FAQ.items, FAQ.topics);
    expect(groups.map((g) => g.id)).toEqual(FAQ.topics.map((t) => t.id));
    expect(groups.flatMap((g) => g.items).length).toBe(FAQ.items.length);
    for (const g of groups) {
      expect(g.items.map((i) => i.id)).toEqual(FAQ.items.filter((i) => i.topic === g.id).map((i) => i.id));
    }
  });
  it('leaves out topics with no questions', () => {
    const groups = groupFaq([{ id: 'a', topic: 'x' }], [{ id: 'x', title: 'X' }, { id: 'y', title: 'Y' }]);
    expect(groups.map((g) => g.id)).toEqual(['x']);
  });
  it('refuses a question whose topic is unknown', () => {
    expect(() => groupFaq([{ id: 'a', topic: 'nope' }], [{ id: 'x', title: 'X' }])).toThrow(/nope/);
  });
});

describe('topicCounts', () => {
  it('counts the questions per topic that match the search, across all topics', () => {
    expect(topicCounts(entries, '')).toEqual({ total: 4, byTopic: { start: 1, records: 1, email: 2 } });
    expect(topicCounts(entries, 'cname')).toEqual({ total: 2, byTopic: { records: 1, email: 1 } });
    expect(topicCounts(entries, 'zzz')).toEqual({ total: 0, byTopic: {} });
  });
});
