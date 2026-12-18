import { describe, expect, it } from 'vitest';
import { pane } from './pane.ts';

const key = (el: HTMLElement, k: string): void => {
  el.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true }));
};

function setup(attrs = ''): HTMLElement {
  document.body.innerHTML = `<div id="pane" class="lg-pane" ${attrs}><span class="lg-pane-corner"></span></div>`;
  const el = document.getElementById('pane') as HTMLElement;
  // jsdom has no layout: give the pane a size.
  Object.defineProperty(el, 'offsetWidth', { value: 40 });
  Object.defineProperty(el, 'offsetHeight', { value: 20 });
  return el;
}

describe('pane bounds', () => {
  it('keeps the pane inside the area a bounds function gives', () => {
    const el = setup();
    const moves: [number, number][] = [];
    pane(el, { bounds: () => ({ x: 100, y: 50, width: 200, height: 100 }), onMove: (x, y) => moves.push([x, y]) });
    key(el, 'ArrowLeft');
    expect(moves.at(-1)).toEqual([100, 50]);
    expect([el.style.left, el.style.top]).toEqual(['100px', '50px']);
  });

  it('stops at the far edges, leaving room for its own size', () => {
    const el = setup();
    Object.defineProperty(el, 'offsetLeft', { value: 400 });
    Object.defineProperty(el, 'offsetTop', { value: 400 });
    const moves: [number, number][] = [];
    pane(el, { bounds: () => ({ x: 100, y: 50, width: 200, height: 100 }), onMove: (x, y) => moves.push([x, y]) });
    key(el, 'ArrowRight');
    expect(moves.at(-1)).toEqual([260, 130]);
  });

  it('reads a data-pane-bounds selector when no option is given', () => {
    const el = setup('data-pane-bounds="#pic"');
    const pic = document.createElement('div');
    pic.id = 'pic';
    pic.getBoundingClientRect = () => ({ left: 30, top: 40, width: 100, height: 60, right: 130, bottom: 100, x: 30, y: 40, toJSON: () => ({}) });
    document.body.append(pic);
    const moves: [number, number][] = [];
    pane(el, { onMove: (x, y) => moves.push([x, y]) });
    key(el, 'ArrowUp');
    expect(moves.at(-1)).toEqual([30, 40]);
  });
});
