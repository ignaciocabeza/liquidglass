// Turns any CSS colour into linear-ish RGB numbers from 0 to 1, for the shaders.
import type { RGB } from './renderer.ts';

let probe: CanvasRenderingContext2D | null | undefined;

/** A 1×1 canvas to let the browser read colours for us. */
function canvas(): CanvasRenderingContext2D | null {
  if (probe === undefined) {
    if (typeof document === 'undefined') probe = null;
    else {
      const c = document.createElement('canvas');
      c.width = 1;
      c.height = 1;
      probe = c.getContext('2d', { willReadFrequently: true });
    }
  }
  return probe;
}

/** [r, g, b, a], all 0 to 1, or null when the browser cannot read `text` as a colour. */
function read(text: string): [number, number, number, number] | null {
  const ctx = canvas();
  if (!ctx) return null;
  // Two different defaults tell an unreadable colour (which leaves fillStyle alone) from a real one.
  ctx.fillStyle = '#000';
  ctx.fillStyle = text;
  const first = String(ctx.fillStyle);
  ctx.fillStyle = '#fff';
  ctx.fillStyle = text;
  if (String(ctx.fillStyle) !== first) return null;
  if (first.startsWith('#')) return [...fromHex(first.slice(1)), 1];
  // rgb()/rgba() is the only other legacy form, in 0–255 numbers.
  const legacy = /^rgba?\(([^)]*)\)$/.exec(first);
  if (legacy) {
    const nums = (legacy[1] as string).split(/[\s,/]+/).filter(Boolean).map(Number);
    if (nums.length >= 3) return [(nums[0] as number) / 255, (nums[1] as number) / 255, (nums[2] as number) / 255, nums[3] ?? 1];
  }
  // Modern colours (oklch(), lab(), color(display-p3 …), color-mix()) keep their own syntax:
  // paint one pixel and read it back in sRGB.
  ctx.clearRect(0, 0, 1, 1);
  ctx.fillRect(0, 0, 1, 1);
  const [r, g, b, a] = ctx.getImageData(0, 0, 1, 1).data;
  if (!a) return [0, 0, 0, 0];
  return [(r as number) / 255, (g as number) / 255, (b as number) / 255, (a as number) / 255];
}

export function parseColor(css: string, fallback: RGB): RGB {
  const text = css.trim();
  if (!text) return fallback;
  const hex = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(text);
  if (hex) return fromHex(hex[1] as string);
  const rgba = read(text);
  return rgba ? [rgba[0], rgba[1], rgba[2]] : fallback;
}

function fromHex(h: string): RGB {
  const full = h.length === 3 ? [...h].map((c) => c + c).join('') : h;
  return [0, 2, 4].map((i) => parseInt(full.slice(i, i + 2), 16) / 255) as unknown as RGB;
}

/** Like parseColor, with the colour's alpha too (0 to 1): [r, g, b, a]. */
export function parseColorAlpha(css: string): [number, number, number, number] {
  const text = css.trim();
  if (!text || text === 'transparent' || text === 'none') return [0, 0, 0, 0];
  return read(text) ?? [0, 0, 0, 0];
}

/**
 * The text colours that read on a flat ground of this colour: dark ink on a light ground, light ink
 * on a dark one (the same two inks small glass flips between). Null when the colour can't be read.
 */
export function inkFor(css: string): { ink: string; soft: string } | null {
  const c = parseColor(css, [-1, -1, -1]);
  if (c[0] < 0) return null;
  return 0.3 * c[0] + 0.55 * c[1] + 0.15 * c[2] > 0.5 ? { ink: '#10202c', soft: '#43525e' } : { ink: '#f4f7fb', soft: '#d6e0ea' };
}
