import { describe, expect, it } from 'vitest';
import { inkFor, parseColor } from './color.ts';

describe('parseColor', () => {
  it('reads long and short hex', () => {
    expect(parseColor('#095c99', [0, 0, 0])).toEqual([9 / 255, 92 / 255, 153 / 255]);
    expect(parseColor(' #fff ', [0, 0, 0])).toEqual([1, 1, 1]);
  });
  it('falls back when empty', () => {
    expect(parseColor('', [0.1, 0.2, 0.3])).toEqual([0.1, 0.2, 0.3]);
  });
});

describe('inkFor', () => {
  it('puts dark ink on a light ground and light ink on a dark one', () => {
    expect(inkFor('#ffffff')?.ink).toBe('#10202c');
    expect(inkFor('#10172a')?.ink).toBe('#f4f7fb');
  });
  it('gives nothing for a colour it cannot read', () => {
    expect(inkFor('var(--x)')).toBeNull();
  });
});
