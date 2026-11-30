import { describe, expect, it } from 'vitest';
import { lookupName } from '@/lib/lookup-name';

describe('lookupName', () => {
  it('trims and lower-cases', () => {
    expect(lookupName('  Alice ')).toBe('alice');
  });
  it('strips a scheme, a path, a trailing dot and the .podu.dev suffix', () => {
    expect(lookupName('https://Alice.podu.dev/some/page')).toBe('alice');
    expect(lookupName('alice.podu.dev.')).toBe('alice');
  });
  it('keeps a bare podu.dev as typed', () => {
    expect(lookupName('podu.dev')).toBe('podu.dev');
  });
  it('is empty for nothing and cuts at 100 characters', () => {
    expect(lookupName(null)).toBe('');
    expect(lookupName('')).toBe('');
    expect(lookupName('a'.repeat(150))).toHaveLength(100);
  });
});
