import { describe, expect, it } from 'vitest';
import { chase, ease, resting, SPRINGS, still, stretched } from './springs.ts';

describe('springs', () => {
  it('a body comes to rest on its box', () => {
    const b = still({ x: 0, y: 0, w: 10, h: 10 });
    const to = { x: 100, y: -40, w: 30, h: 20 };
    for (let i = 0; i < 400; i++) chase(b, to, SPRINGS.soft, 1 / 240);
    expect(resting(b, to)).toBe(true);
  });
  it('a moving body stretches along its way and thins across', () => {
    const b = { ...still({ x: 0, y: 0, w: 20, h: 20 }), vx: 400 };
    const s = stretched(b);
    expect(s.w).toBeGreaterThan(20);
    expect(s.h).toBeLessThan(20);
    const up = stretched({ ...still({ x: 0, y: 0, w: 20, h: 20 }), vy: 400 });
    expect(up.h).toBeGreaterThan(20);
  });
  it('a drop thinner than the limit keeps its own size', () => {
    expect(stretched(still({ x: 0, y: 0, w: 2.5, h: 40 })).w).toBe(2.5);
    expect(stretched({ ...still({ x: 0, y: 0, w: 2.5, h: 40 }), vy: 500 }).w).toBe(2.5);
  });
  it('a level eases to its target and snaps when close', () => {
    let v = 0;
    for (let i = 0; i < 200; i++) v = ease(v, 1, 1 / 60);
    expect(v).toBe(1);
    expect(ease(0.5, 0, 0)).toBe(0.5);
  });
});
