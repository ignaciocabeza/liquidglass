/** Whether a 2D canvas blurs with ctx.filter. Safari has the property but ignores it, so this draws a
 *  dot through a blur once and looks at its neighbour. */
let canvasFilter: boolean | undefined;
function canFilter(): boolean {
  if (canvasFilter !== undefined) return canvasFilter;
  const c = document.createElement('canvas');
  c.width = c.height = 9;
  const g = c.getContext('2d', { willReadFrequently: true });
  if (!g) return (canvasFilter = false);
  g.filter = 'blur(2px)';
  g.fillStyle = '#fff';
  g.fillRect(4, 4, 1, 1);
  canvasFilter = (g.getImageData(1, 4, 1, 1).data[3] ?? 0) > 0;
  return canvasFilter;
}

/** Three box widths whose passes in a row come close to a Gaussian of deviation `sigma`. */
function boxes(sigma: number): number[] {
  const ideal = Math.sqrt((12 * sigma * sigma) / 3 + 1);
  let lower = Math.floor(ideal);
  if (lower % 2 === 0) lower--;
  const upper = lower + 2;
  const m = Math.round((12 * sigma * sigma - 3 * lower * lower - 12 * lower - 9) / (-4 * lower - 4));
  return [0, 1, 2].map((i) => ((i < m ? lower : upper) - 1) / 2);
}

/** One box pass along rows (or columns, with the strides swapped), edges held at their last value. All
 *  four channels run together in one loop: this runs over every pixel six times, so it is kept tight. */
function pass(src: Float32Array, dst: Float32Array, lines: number, length: number, step: number, next: number, r: number): void {
  const inv = 1 / (r * 2 + 1);
  const end = length - 1;
  for (let line = 0; line < lines; line++) {
    const s0 = line * next;
    let r0 = (src[s0] as number) * (r + 1);
    let g0 = (src[s0 + 1] as number) * (r + 1);
    let b0 = (src[s0 + 2] as number) * (r + 1);
    let a0 = (src[s0 + 3] as number) * (r + 1);
    for (let i = 1; i <= r; i++) {
      const k = s0 + (i < end ? i : end) * step;
      r0 += src[k] as number;
      g0 += src[k + 1] as number;
      b0 += src[k + 2] as number;
      a0 += src[k + 3] as number;
    }
    for (let i = 0; i < length; i++) {
      const o = s0 + i * step;
      dst[o] = r0 * inv;
      dst[o + 1] = g0 * inv;
      dst[o + 2] = b0 * inv;
      dst[o + 3] = a0 * inv;
      const ai = i + r + 1;
      const ri = i - r;
      const ka = s0 + (ai < end ? ai : end) * step;
      const kr = s0 + (ri > 0 ? ri : 0) * step;
      r0 += (src[ka] as number) - (src[kr] as number);
      g0 += (src[ka + 1] as number) - (src[kr + 1] as number);
      b0 += (src[ka + 2] as number) - (src[kr + 2] as number);
      a0 += (src[ka + 3] as number) - (src[kr + 3] as number);
    }
  }
}

/** Blurs RGBA pixels in place (colours weighted by their alpha, so see-through edges don't darken). */
function blurPixels(data: Uint8ClampedArray, w: number, h: number, sigma: number): void {
  const a = new Float32Array(data.length);
  for (let i = 0; i < data.length; i += 4) {
    const al = (data[i + 3] as number) / 255;
    a[i] = (data[i] as number) * al;
    a[i + 1] = (data[i + 1] as number) * al;
    a[i + 2] = (data[i + 2] as number) * al;
    a[i + 3] = data[i + 3] as number;
  }
  const b = new Float32Array(data.length);
  for (const r of boxes(sigma)) {
    if (r < 1) continue;
    pass(a, b, h, w, 4, w * 4, r); // along each row
    pass(b, a, w, h, w * 4, 4, r); // along each column
  }
  for (let i = 0; i < data.length; i += 4) {
    const al = a[i + 3] as number;
    const k = al > 0 ? 255 / al : 0;
    data[i] = (a[i] as number) * k;
    data[i + 1] = (a[i + 1] as number) * k;
    data[i + 2] = (a[i + 2] as number) * k;
    data[i + 3] = al;
  }
}

/**
 * Draws `source` blurred at (dx, dy); `px` is the blur's deviation, in canvas pixels. Where the canvas has
 * no filter (Safari), the pixels are blurred here instead: once per picture, never per frame.
 */
export function blurInto(ctx: CanvasRenderingContext2D, source: HTMLCanvasElement, px: number, dx = 0, dy = 0): void {
  if (canFilter()) {
    ctx.filter = `blur(${px.toFixed(1)}px)`;
    ctx.drawImage(source, dx, dy);
    ctx.filter = 'none';
    return;
  }
  try {
    // A blurred picture has no fine detail left, so it is blurred smaller and scaled back up: a half or
    // a quarter of the size is a quarter or a sixteenth of the work, and looks the same.
    const f = px >= 8 ? 0.25 : px >= 2 ? 0.5 : 1;
    const small = document.createElement('canvas');
    small.width = Math.max(1, Math.round(source.width * f));
    small.height = Math.max(1, Math.round(source.height * f));
    const s = small.getContext('2d', { willReadFrequently: true });
    if (!s) throw new Error('no context');
    s.imageSmoothingQuality = 'high';
    s.drawImage(source, 0, 0, small.width, small.height);
    const pixels = s.getImageData(0, 0, small.width, small.height);
    blurPixels(pixels.data, small.width, small.height, px * f);
    s.putImageData(pixels, 0, 0);
    ctx.save();
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(small, dx, dy, source.width, source.height);
    ctx.restore();
  } catch {
    // A picture the page may not read (another site's, without CORS) is drawn as it is.
    ctx.drawImage(source, dx, dy);
  }
}
