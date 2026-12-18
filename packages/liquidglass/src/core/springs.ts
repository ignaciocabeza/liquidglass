// Springs: every drop of glass chases the box it belongs in, and stretches a
// little along the way, longer the way it goes and thinner across.
import type { Box } from './renderer.ts';

export interface Body extends Box {
  vx: number;
  vy: number;
  vw: number;
  vh: number;
}
/** [pull, drag]: higher pull is faster; lower drag bounces more. */
export type Spring = readonly [pull: number, drag: number];

export const SPRINGS = {
  /** Buttons and most drops. */
  soft: [220, 21],
  /** A drop that keeps up with a finger: playheads, dragged panes. */
  stiff: [900, 52],
  /** Large shapes like pictures and panels. */
  slow: [150, 19],
  /** A lively bounce, for drops flowing out of a menu. */
  bouncy: [190, 13],
} as const satisfies Record<string, Spring>;

export const still = (b: Box): Body => ({ x: b.x, y: b.y, w: b.w, h: b.h, vx: 0, vy: 0, vw: 0, vh: 0 });

/** Moves a body towards a box for dt seconds. */
export function chase(b: Body, to: Box, [pull, drag]: Spring, dt: number): void {
  b.vx += ((to.x - b.x) * pull - b.vx * drag) * dt;
  b.vy += ((to.y - b.y) * pull - b.vy * drag) * dt;
  b.vw += ((to.w - b.w) * pull - b.vw * drag) * dt;
  b.vh += ((to.h - b.h) * pull - b.vh * drag) * dt;
  b.x += b.vx * dt;
  b.y += b.vy * dt;
  b.w += b.vw * dt;
  b.h += b.vh * dt;
}

export const resting = (b: Body, to: Box): boolean =>
  Math.abs(b.x - to.x) + Math.abs(b.y - to.y) + Math.abs(b.w - to.w) + Math.abs(b.h - to.h) < 0.12 &&
  Math.abs(b.vx) + Math.abs(b.vy) + Math.abs(b.vw) + Math.abs(b.vh) < 1.5;

/** The box a moving body shows. */
export function stretched(b: Body): Box {
  const speed = Math.min(Math.hypot(b.vx, b.vy), 600) * 0.012;
  const along = Math.abs(b.vx) >= Math.abs(b.vy) ? 1 : -1;
  // Thinning stops at 5px (half), or at its own size if it is thinner than that.
  return { x: b.x, y: b.y, w: Math.max(Math.min(5, b.w), b.w + along * speed), h: Math.max(Math.min(5, b.h), b.h - along * speed) };
}

/** Eases a level towards a target: quick to rise at `up`, quicker to fall at `down`, per second. */
export function ease(now: number, to: number, dt: number, up = 9, down = 22): number {
  const next = now + (to - now) * (1 - Math.exp(-(to > now ? up : down) * dt));
  return Math.abs(next - to) < 0.004 ? to : next;
}
