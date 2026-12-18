import { describe, expect, it } from 'vitest';
import { parseColor } from './color.ts';

describe('parseColor', () => {
  it('reads long and short hex', () => {
    expect(parseColor('#095c99', [0, 0, 0])).toEqual([9 / 255, 92 / 255, 153 / 255]);
    expect(parseColor(' #fff ', [0, 0, 0])).toEqual([1, 1, 1]);
  });
  it('falls back when empty', () => {
    expect(parseColor('', [0.1, 0.2, 0.3])).toEqual([0.1, 0.2, 0.3]);
  });
});
