import { beforeAll, describe, expect, it, vi } from 'vitest';
import { Timeline } from './timeline.ts';

beforeAll(() => {
  globalThis.ResizeObserver ??= class {
    observe() {}
    disconnect() {}
    unobserve() {}
  } as unknown as typeof ResizeObserver;
});
const host = (): HTMLElement => {
  document.body.innerHTML = '<div></div>';
  const el = document.querySelector('div') as HTMLElement;
  Object.defineProperty(el, 'clientWidth', { value: 528 });
  return el;
};

describe('Timeline', () => {
  it('lays clips out in proportion, with the clip under the playhead in front', () => {
    const el = host();
    new Timeline(el, { clips: [{ id: 1, length: 10 }, { id: 2, length: 30 }], time: 15 });
    const [a, b] = el.querySelectorAll<HTMLElement>('.lg-clip');
    // 500px of strip after 14px of padding each side: 10s is 125px.
    const px = (v: string | undefined): number => Number.parseFloat(v ?? '');
    expect(px(a?.style.left)).toBe(14);
    expect(px(a?.style.width)).toBe(125);
    // Clips after the first start 2px later, for the gap between them.
    expect(px(b?.style.left)).toBe(141);
    expect(a?.style.opacity).toBe('0.5');
    expect(b?.style.opacity).toBe('1');
    expect(px((el.querySelector('.lg-playhead') as HTMLElement).style.left)).toBe(201.5);
  });
  it('trims the clip under the playhead with the arrow keys, within its limits', () => {
    const el = host();
    const onTrim = vi.fn();
    new Timeline(el, { clips: [{ id: 1, length: 4, max: 5 }], time: 1, onTrim });
    const end = el.querySelector('[data-edge="to"]') as HTMLElement;
    for (let i = 0; i < 4; i++) end.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    expect(onTrim).toHaveBeenLastCalledWith(0, 5, 'to');
    const start = el.querySelector('[data-edge="from"]') as HTMLElement;
    start.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    expect(onTrim).toHaveBeenLastCalledWith(0, 4.5, 'from');
  });
  it('lets a clip without max be trimmed back out to its first length, and no further', () => {
    const el = host();
    const onTrim = vi.fn();
    new Timeline(el, { clips: [{ id: 1, length: 4 }], time: 1, onTrim });
    const end = el.querySelector('[data-edge="to"]') as HTMLElement;
    const press = (key: string): boolean => end.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }));
    press('ArrowLeft');
    press('ArrowLeft');
    expect(onTrim).toHaveBeenLastCalledWith(0, 3, 'to');
    for (let i = 0; i < 3; i++) press('ArrowRight');
    expect(onTrim).toHaveBeenLastCalledWith(0, 4, 'to');
  });
  it('seeking reports the time', () => {
    const el = host();
    const onSeek = vi.fn();
    new Timeline(el, { clips: [{ id: 1, length: 8 }], time: 0, onSeek });
    const seek = el.querySelector('.lg-seek') as HTMLInputElement;
    seek.value = '3.5';
    seek.dispatchEvent(new Event('input'));
    expect(onSeek).toHaveBeenCalledWith(3.5);
  });
});
