import { describe, expect, it } from 'vitest';
import { materialFrost } from './material.ts';

const night: [number, number, number] = [16 / 255, 23 / 255, 42 / 255];

describe('materialFrost', () => {
  it('blurs by the preset and veils in the page colour at the preset alpha', () => {
    expect(materialFrost('thin', night)).toEqual({ blur: 12, veil: [...night, 0.35] });
    expect(materialFrost('regular', night)).toEqual({ blur: 28, veil: [...night, 0.6] });
    expect(materialFrost('thick', night)).toEqual({ blur: 40, veil: [...night, 0.86] });
  });
  it('leaves surfaces without a known material to their own blur and veil', () => {
    expect(materialFrost(null, night)).toBeNull();
    expect(materialFrost('', night)).toBeNull();
    expect(materialFrost('toString', night)).toBeNull();
  });
});
