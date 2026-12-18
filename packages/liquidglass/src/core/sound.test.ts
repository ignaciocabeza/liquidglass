import { describe, expect, it } from 'vitest';
import { samplePeaks, wavePath } from './sound.ts';

describe('wavePath', () => {
  it('is a closed shape mirrored about the middle', () => {
    const d = wavePath([0, 1, 1, 1, 1, 1, 1, 0]);
    const nums = d.match(/-?[\d.]+/g)?.map(Number) ?? [];
    const ys = nums.filter((_, i) => i % 2 === 1);
    // Every point above the middle has its twin below.
    expect(ys.slice(0, 8).map((y) => 100 - y)).toEqual(ys.slice(8).reverse());
    expect(d.endsWith('Z')).toBe(true);
  });
  it('a quieter volume draws a thinner wave, and silence is never broken', () => {
    const loud = wavePath([1, 1, 1, 1, 1, 1, 1], 1);
    const soft = wavePath([1, 1, 1, 1, 1, 1, 1], 0);
    const top = (d: string): number => Number(d.split('L')[3]?.split(' ')[1]);
    expect(top(soft)).toBeGreaterThan(top(loud));
    expect(wavePath([])).toBe('M0 50H1000');
  });
  it('sample peaks stay between 0 and 1', () => {
    expect(samplePeaks(50).every((p) => p >= 0 && p <= 1)).toBe(true);
  });
});
