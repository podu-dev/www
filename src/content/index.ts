import checkerJson from '@content/checker.json';
import faqJson from '@content/faq.json';
import guidesJson from '@content/guides.json';
import homeJson from '@content/home.json';
import lookupJson from '@content/lookup.json';
import manifestJson from '@content/manifest.json';
import policiesJson from '@content/policies.json';
import rulesJson from '@content/rules.json';
import siteJson from '@content/site.json';
import type { Checker, Faq, Guide, Guides, Home, Lookup, Policies, Policy, Rules, Site } from './types';

/** The content schema this site renders. A newer export must be checked against the types before it is used. */
export const SCHEMA_VERSION = 1;
if (manifestJson.schemaVersion !== SCHEMA_VERSION) {
  throw new Error(`content/manifest.json has schema version ${manifestJson.schemaVersion}; this site renders version ${SCHEMA_VERSION}`);
}

// Server-only: these imports are large. Client components import their own small file (checker, lookup) directly.
export const SITE = siteJson as Site;
export const HOME = homeJson as unknown as Home;
export const GUIDES = guidesJson as unknown as Guides;
export const FAQ = faqJson as unknown as Faq;
export const RULES = rulesJson as unknown as Rules;
export const POLICIES = policiesJson as unknown as Policies;
export const LOOKUP = lookupJson as Lookup;
export const CHECKER = checkerJson as Checker;

export function guideBySlug(slug: string): Guide | undefined {
  return GUIDES.guides.find((g) => g.slug === slug);
}

export function policyBySlug(slug: string): Policy {
  const policy = POLICIES.policies.find((p) => p.slug === slug);
  if (!policy) throw new Error(`content/policies.json has no policy "${slug}"`);
  return policy;
}
