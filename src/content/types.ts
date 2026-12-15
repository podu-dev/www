/**
 * Types for the content files in /content, written by the app's `npm run site:content` (schema version 1; the
 * shapes are documented in podu-dev/app scripts/site-content.mts). Rich text is an array of parts.
 */
export type Part =
  | { kind: 'text'; text: string }
  | { kind: 'code'; text: string }
  | { kind: 'pod'; name: string; text: string }
  | { kind: 'link'; text: string; href: string };
export type Parts = Part[];

export type Link = { text: string; href: string };
/** `before`, a space, the link, then `after`. */
export type LinkLine = { before: string; link: Link; after: string };
export type NavLink = { href: string; label: string };
/** A copy button's label before and after copying, and what it says when the clipboard refuses. */
export type CopyLabels = { idle: string; done: string; failed: string };

export type Site = {
  name: string;
  origin: string;
  locale: string;
  title: string;
  description: string;
  shareDescription: string;
  twitterDescription: string;
  ogImage: { url: string; width: number; height: number; alt: string };
  operator: { name: string; place: string; address: string };
  contacts: Record<'legal' | 'privacy' | 'abuse' | 'security' | 'support', string>;
  urls: Record<'appRepo' | 'ccBy' | 'githubOrg', string>;
  policiesUpdated: string;
  launchDate: string;
  /** Early access (until launchDate): the lower pod limit, shown under the home hero. Removed on launch day. */
  earlyAccessNote: string;
  limits: { podsPerUser: number; earlyAccessPods: number; minAccountAgeDays: number; changesPerHour: number };
  officialNames: string[];
  securityTxtExpires: string;
  nav: NavLink[];
  claim: { href: string; label: string; short: string };
  /** The header's link to the dashboard's sign-in. */
  signIn: NavLink;
  footer: {
    /** One line under the footer wordmark. */
    description: string;
    /** The footer's grouped link columns. */
    groups: { title: string; links: NavLink[] }[];
    links: NavLink[];
    github: NavLink;
    note: string;
  };
  notFound: { title: string; heading: string; text: string; home: Link; lookup: Link };
  /** Accessible names for the page chrome: the skip link, landmarks and the menu button. */
  chrome: Record<'skipLink' | 'home' | 'mainNav' | 'footerNav' | 'menu' | 'breadcrumb' | 'launchNotice', string>;
};

export type Home = {
  path: string;
  title: string;
  description: string;
  hero: { eyebrow: string; title: string; lead: string };
  how: { id: string; eyebrow: string; title: string; steps: { tag: string; title: string; body: Parts }[] };
  hosts: {
    eyebrow: string;
    title: string;
    more: Link;
    /** The host chips row under the hero: label, then the hosts, then a link to every guide. */
    chips: { label: string; all: Link };
    items: { guide: string; name: string; record: string; example: string }[];
  };
  deal: { eyebrow: string; title: string; text: string; more: Link; items: { term: string; desc: Parts }[] };
  questions: { title: string; more: Link; items: { q: string; a: Parts }[] };
  closing: { title: string; sub: string; cta: Link };
  example: {
    label: string;
    pod: string;
    status: string;
    from: string;
    arrow: string;
    to: string;
    recordsLabel: string;
    records: { name: string; type: string; value: string }[];
    caption: string;
  };
};

export type GuideRecord = { name: string; type: string; value: string; optional?: boolean };

export type Guide = {
  slug: string;
  path: string;
  label: string;
  group: string;
  title: string;
  description: string;
  summary: Parts;
  recordTypes: string[];
  intro: Parts;
  setupTitle: string;
  setup: Parts[];
  podu: Parts[];
  records: GuideRecord[];
  recordBlock: string;
  https: Parts;
  troubleshooting: Parts[];
};

export type Guides = {
  index: {
    path: string;
    title: string;
    description: string;
    lead: string;
    callout: Parts;
    troubleTitle: string;
    trouble: Parts[];
    stillStuck: LinkLine;
  };
  page: {
    allGuides: string;
    inPodu: string;
    httpsTitle: string;
    moreHttps: Parts;
    troubleTitle: string;
    stillStuck: LinkLine;
    claim: Link;
    onThisPage: string;
    pager: { label: string; previous: string; next: string };
    copy: CopyLabels;
  };
  groups: { id: string; title: string; intro: string }[];
  /** Old `/guides#<id>` ids → guide slug. */
  oldHashes: Record<string, string>;
  guides: Guide[];
  https: {
    path: string;
    title: string;
    description: string;
    intro: Parts;
    hostsTitle: string;
    hostsIntro: Parts;
    hosts: { label: string; guide: string; text: Parts }[];
    hostsOutro: Parts;
    ownServer: {
      title: string;
      intro: Parts;
      steps: { title: string; body: Parts[]; records?: GuideRecord[]; recordBlock?: string }[];
    };
    keysTitle: string;
    keys: string[];
    troubleshooting: Parts[];
  };
};

export type Faq = {
  path: string;
  title: string;
  description: string;
  lead: Parts;
  more: LinkLine;
  /** Each item's `topic` is the id of one of `topics`. */
  items: { id: string; q: string; a: Parts[]; topic: string }[];
  topics: { id: string; title: string }[];
  topicsLabel: string;
  allTopics: string;
  search: { label: string; placeholder: string };
  /** `{query}` in `before` is the search text. */
  noMatch: LinkLine;
  linkToAnswer: string;
  jsonLd: Record<string, unknown>;
};

export type Rules = {
  path: string;
  title: string;
  description: string;
  lead: Parts;
  tocTitle: string;
  sections: { id: string; title: string }[];
  notAllowed: { title: string; text: string }[];
  acceptableUseLink: Link;
  limitsIntro: string;
  limitsTable: { caption: string; what: string; limit: string };
  limits: { what: string; limit: Parts }[];
  requestsIntro: string;
  requestReview: string;
  acceptedTitle: string;
  refusedTitle: string;
  checklists: { id: string; title: string; accepted: Parts[]; refused: Parts[]; after: Parts }[];
  officialNamesLabel: string;
  officialNames: { names: string[]; text: Parts };
  policySummaries: { id: string; title: string; href: string; text: Parts }[];
  openIntro: string;
  open: string[];
  openCode: LinkLine;
  openPolicies: LinkLine;
  lookupLink: Link;
  reportMoved: string;
  reportLink: Link;
};

export type PolicyBlock = { type: 'paragraph'; parts: Parts } | { type: 'list'; items: Parts[] };

export type Policy = {
  slug: string;
  path: string;
  title: string;
  page: { title: string; description: string };
  updated: string;
  updatedText: string;
  summary: Parts;
  sections: { id: string; heading: string; blocks: PolicyBlock[] }[];
  licence: Parts;
};

export type Policies = {
  updated: string;
  tocTitle: string;
  updatedLabel: string;
  policies: Policy[];
  abuseReport: {
    id: string;
    title: string;
    note: string;
    /** The label of the link to the report form on the dashboard. */
    formLink: string;
    page: { description: string };
    email: { before: string; address: string; middle: string; after: string; link: Link };
  };
};

export type ChipStatus = 'reserved' | 'live' | 'setting-up' | 'updating' | 'broken' | 'taken-down' | 'deleting';

export type Lookup = {
  path: string;
  title: string;
  description: string;
  eyebrow: string;
  heading: string;
  lede: string;
  inputLabel: string;
  placeholder: string;
  suffix: string;
  submit: string;
  /** Shown under the form when JavaScript is off. */
  noScript: string;
  /** The line under the field before a search: `before`, a space, `example` (monospace), then `after` (it starts with its own space). */
  help: { before: string; example: string; after: string };
  maxInput: number;
  result: {
    regionLabel: string;
    /** `{name}` in `claim` and `empty` is the pod name. */
    free: { text: string; action: string; href: string; claim: string; empty: string };
    takenDown: string;
    takenDownLink: Link;
    records: string;
    copy: CopyLabels;
    settingUp: string;
    /** Shown on a claimed pod that isn't pointed yet. */
    reserved: string;
    report: { text: string; href: string; hash: string };
    owner: string;
    pointsAt: string;
    otherRecords: string;
    verification: string;
    verificationNote: string;
    lastScan: string;
    notScanned: string;
    clean: string;
    flagged: string;
    history: string;
    historyColumns: { change: string; by: string; when: string };
    actions: Record<'claimed' | 'changed' | 'taken-down', string>;
    chip: Record<'reserved' | 'live' | 'setting-up' | 'not-reaching' | 'taken-down', ChipStatus>;
    /** The lookup didn't answer (a failed fetch, a 5xx or an unreadable answer): title, the line under it, the button. */
    unreachable: { title: string; text: string; retry: string };
  };
  statusLabels: Record<ChipStatus, string>;
};

export type Checker = {
  formLabel: string;
  label: string;
  placeholder: string;
  suffix: string;
  maxLength: number;
  submit: string;
  hint: string;
  debounceMs: number;
  networkError: string;
  /** `{name}` is the name being checked. */
  checking: string;
  /** `{name}` in `claim` is the free name. */
  free: {
    after: string;
    action: string;
    href: string;
    claim: string;
    sub: string;
    record: { label: string; type: string; value: string };
  };
  /** `{name}` in `hint` is the taken name. */
  taken: { strong: string; after: string; action: string; href: string; hint: string; lookup: string };
  request: { action: string; href: string; title: string; text: string };
  reserved: { title: string; why: Link };
  invalid: Record<'short' | 'hyphen', { title: string; text: string }>;
  unreachable: { title: string; text: string; retry: string };
};
