import { describe, expect, it } from 'vitest';
import { unguardedEmails } from '../scripts/lib/email-guard.mjs';

const OFF = '<span class="cf-mark"><!--email_off--></span>';
const ON = '<span class="cf-mark"><!--email_on--></span>';

describe('unguardedEmails', () => {
  it('finds addresses in text and links outside the markers', () => {
    expect(unguardedEmails('<p>write to support@podu.dev</p>')).toEqual(['support@podu.dev']);
    expect(unguardedEmails('<a href="mailto:abuse@podu.dev">report</a>')).toEqual(['abuse@podu.dev']);
  });

  it('accepts addresses between email_off and email_on', () => {
    expect(unguardedEmails(`<p>${OFF}<a href="mailto:a@podu.dev">a@podu.dev</a>${ON} and ${OFF}b@podu.dev${ON}</p>`)).toEqual([]);
  });

  it('flags an address after the region closes, or in a region never closed', () => {
    expect(unguardedEmails(`${OFF}a@podu.dev${ON} b@podu.dev`)).toEqual(['b@podu.dev']);
    expect(unguardedEmails(`${OFF}a@podu.dev`)).toEqual(['a@podu.dev']);
  });

  it('ignores script bodies, which the host leaves alone (page data, JSON-LD)', () => {
    expect(unguardedEmails('<script>self.__next_f.push(["x@podu.dev"])</script><script type="application/ld+json">{"a":"y@podu.dev"}</script>')).toEqual([]);
  });
});
