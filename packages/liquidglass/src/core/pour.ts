// Liquid shapes: an element pours out of another (a button) as if it were a
// drop: its width, height and place each ride their own spring, so it stretches
// and wobbles on the way, and its content shows once the shape has settled.
// Draining runs it back into that element. The dialog and the nav menus use it.

interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
  r: number;
}
type Springs = Record<keyof Box, [stiffness: number, damping: number]>;

/** Opening: the place leads, the size follows and overshoots a little. */
const POUR: Springs = { x: [210, 22], y: [210, 22], w: [150, 15], h: [125, 13], r: [170, 20] };
/** Closing: quicker and calmer, straight back into the button. */
const DRAIN: Springs = { x: [420, 38], y: [420, 38], w: [380, 34], h: [340, 32], r: [380, 36] };
const RADIUS = 42;

export const calm = (): boolean => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

function boxOf(el: Element | null | undefined, fallback: Box): Box {
  const r = el?.isConnected ? el.getBoundingClientRect() : null;
  if (!r || !r.width || !r.height) return fallback;
  const radius = Number.parseFloat(getComputedStyle(el as Element).borderTopLeftRadius) || 0;
  return { x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width, h: r.height, r: Math.min(radius, r.height / 2, r.width / 2) };
}

/** Steps each part of the box on its own spring; one frame per 1/60 s until it rests. */
function simulate(a: Box, b: Box, springs: Springs): Box[] {
  const keys = Object.keys(a) as (keyof Box)[];
  const now = { ...a };
  const speed: Box = { x: 0, y: 0, w: 0, h: 0, r: 0 };
  const frames: Box[] = [{ ...now }];
  const dt = 1 / 240;
  for (let f = 0; f < 90; f++) {
    for (let s = 0; s < 4; s++) {
      for (const k of keys) {
        const [stiff, damp] = springs[k];
        speed[k] += (stiff * (b[k] - now[k]) - damp * speed[k]) * dt;
        now[k] += speed[k] * dt;
      }
    }
    frames.push({ ...now });
    if (keys.every((k) => Math.abs(b[k] - now[k]) < 0.4 && Math.abs(speed[k]) < 4)) break;
  }
  frames[frames.length - 1] = { ...b };
  return frames;
}

/** Keyframes that draw the dialog (laid out at `end`) at each box: moved, scaled, and with true corners. */
function keyframes(frames: Box[], end: Box): Keyframe[] {
  return frames.map((f) => {
    const sx = Math.max(0.02, f.w / end.w);
    const sy = Math.max(0.02, f.h / end.h);
    const r = Math.max(0, f.r);
    return {
      transform: `translate(${(f.x - end.x).toFixed(2)}px, ${(f.y - end.y).toFixed(2)}px) scale(${sx.toFixed(4)}, ${sy.toFixed(4)})`,
      borderRadius: `${(r / sx).toFixed(1)}px / ${(r / sy).toFixed(1)}px`,
    };
  });
}


/** What fades in after the shape: the element's children, less a glass canvas. */
const inside = (el: Element): Element[] => [...el.children].filter((c) => !c.classList.contains('lg-canvas'));

/** Pours `el` (already laid out where it ends) out of `source`. */
export function pour(el: HTMLElement, source: Element | null | undefined, radius = RADIUS): void {
  for (const a of el.getAnimations({ subtree: true })) a.cancel();
  if (calm() || typeof el.animate !== 'function') return;
  const end = boxOf(el, { x: innerWidth / 2, y: innerHeight / 2, w: 1, h: 1, r: radius });
  const start = boxOf(source, { ...end, w: 48, h: 48, r: 24 });
  const frames = simulate(start, end, POUR);
  const ms = (frames.length - 1) * (1000 / 60);
  el.animate(keyframes(frames, end), { duration: ms, easing: 'linear' });
  for (const c of inside(el)) {
    c.animate([{ opacity: 0, filter: 'blur(6px)' }, { opacity: 0, filter: 'blur(6px)', offset: 0.35 }, { opacity: 1, filter: 'blur(0)' }], { duration: Math.max(380, ms * 0.8), easing: 'ease-out' });
  }
}

/** Drains `el` back into `target`. Resolves true when it has gone, false if something else took over. */
export function drain(el: HTMLElement, target: Element | null | undefined, radius = RADIUS): Promise<boolean> {
  if (calm() || typeof el.animate !== 'function') return Promise.resolve(true);
  const end = boxOf(el, { x: innerWidth / 2, y: innerHeight / 2, w: 1, h: 1, r: radius });
  const frames = simulate(end, boxOf(target, { ...end, w: 40, h: 40, r: 20 }), DRAIN);
  const ms = (frames.length - 1) * (1000 / 60);
  // It keeps its glass most of the way, then dissolves into the target.
  const n = frames.length;
  const shape = keyframes(frames, end).map((k, i) => ({ ...k, opacity: i < n * 0.6 ? 1 : Math.max(0, 1 - (i - n * 0.6) / (n * 0.4)) }));
  for (const c of inside(el)) c.animate([{ opacity: 1 }, { opacity: 0, offset: 0.3 }, { opacity: 0 }], { duration: ms, fill: 'forwards' });
  return el.animate(shape, { duration: ms, easing: 'linear', fill: 'forwards' }).finished.then(
    () => true,
    () => false,
  );
}

/** Ends what pour or drain left on an element. */
export function settle(el: HTMLElement): void {
  for (const a of el.getAnimations({ subtree: true })) a.cancel();
}
