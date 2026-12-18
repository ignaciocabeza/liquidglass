import { describe, expect, it } from 'vitest';
import { chooseSide } from './place.ts';

describe('chooseSide', () => {
  it('opens below when it fits there', () => {
    expect(chooseSide(200, 500, 220)).toBe('bottom');
  });
  it('opens above when it does not fit below and there is more room above', () => {
    expect(chooseSide(200, 300, 120)).toBe('top');
  });
  it('stays below when above is no better', () => {
    expect(chooseSide(200, 80, 120)).toBe('bottom');
  });
});
