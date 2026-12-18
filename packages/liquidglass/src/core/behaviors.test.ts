import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { enhance, setProgress, syncSlider } from './behaviors.ts';

let off: () => void = () => {};
const html = (markup: string): HTMLElement => {
  document.body.innerHTML = markup;
  off = enhance(document);
  return document.body;
};
beforeAll(() => {
  globalThis.ResizeObserver ??= class {
    observe() {}
    disconnect() {}
    unobserve() {}
  } as unknown as typeof ResizeObserver;
});
afterEach(() => {
  off();
  vi.useRealTimers();
});

describe('confirm', () => {
  it('asks on the first press and confirms on the second', () => {
    html('<button data-lg="confirm" aria-label="Delete"><span data-lg-when="calm"></span><span data-lg-when="sure"></span></button>');
    const b = document.querySelector('button') as HTMLButtonElement;
    const confirmed = vi.fn();
    b.addEventListener('lg-confirm', confirmed);
    b.click();
    expect(b.dataset.state).toBe('sure');
    expect(b.getAttribute('data-glass-fill')).toBe('1');
    expect(b.getAttribute('aria-label')).toBe('Press again to confirm');
    expect(b.querySelector('[data-lg-when="sure"]')?.hasAttribute('data-on')).toBe(true);
    expect(confirmed).not.toHaveBeenCalled();
    b.click();
    expect(confirmed).toHaveBeenCalledOnce();
    expect(b.dataset.state).toBe('calm');
    expect(b.getAttribute('aria-label')).toBe('Delete');
  });
  it('calms down by itself', () => {
    vi.useFakeTimers();
    html('<button data-lg="confirm" data-lg-wait="1000"></button>');
    const b = document.querySelector('button') as HTMLButtonElement;
    b.click();
    vi.advanceTimersByTime(1001);
    expect(b.dataset.state).toBe('calm');
    expect(b.hasAttribute('data-glass-fill')).toBe(false);
  });
});

describe('expand', () => {
  const markup = `<div data-lg="expand" data-lg-autoclose>
    <button data-lg-trigger data-lg-closed>Edit</button>
    <button data-lg-item>Cut</button><button data-lg-item data-lg-close>Done</button>
  </div><button id="away">away</button>`;
  it('starts closed, with items gone', () => {
    html(markup);
    const item = document.querySelector('[data-lg-item]') as HTMLElement;
    expect(item.hasAttribute('data-glass-hidden')).toBe(true);
    expect(item.hasAttribute('inert')).toBe(true);
    expect(document.querySelector('[data-lg-trigger]')?.getAttribute('aria-expanded')).toBe('false');
  });
  it('opens on the trigger, giving way to the items, and closes on Done', () => {
    html(markup);
    const group = document.querySelector('[data-lg="expand"]') as HTMLElement;
    const trigger = document.querySelector('[data-lg-trigger]') as HTMLElement;
    const toggled = vi.fn();
    group.addEventListener('lg-toggle', (e) => toggled((e as CustomEvent).detail.open));
    trigger.click();
    expect(group.hasAttribute('data-open')).toBe(true);
    expect(trigger.hasAttribute('data-glass-hidden')).toBe(true);
    expect(document.querySelector('[data-lg-item]')?.hasAttribute('data-glass-hidden')).toBe(false);
    (document.querySelector('[data-lg-close]') as HTMLElement).click();
    expect(group.hasAttribute('data-open')).toBe(false);
    expect(toggled.mock.calls).toEqual([[true], [false]]);
  });
  it('closes when something else is pressed', () => {
    html(markup);
    (document.querySelector('[data-lg-trigger]') as HTMLElement).click();
    (document.getElementById('away') as HTMLElement).click();
    expect(document.querySelector('[data-lg="expand"]')?.hasAttribute('data-open')).toBe(false);
  });
  it('closes on Escape', () => {
    html(markup);
    (document.querySelector('[data-lg-trigger]') as HTMLElement).click();
    const item = document.querySelector('[data-lg-item]') as HTMLElement;
    item.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    expect(document.querySelector('[data-lg="expand"]')?.hasAttribute('data-open')).toBe(false);
  });
});

describe('toggle and radio', () => {
  it('a toggle flips aria-pressed and says so', () => {
    html('<button data-lg="toggle" aria-pressed="false"></button>');
    const b = document.querySelector('button') as HTMLButtonElement;
    const seen = vi.fn();
    b.addEventListener('lg-change', (e) => seen((e as CustomEvent).detail.pressed));
    b.click();
    b.click();
    expect(seen.mock.calls).toEqual([[true], [false]]);
  });
  it('a radio clears its siblings', () => {
    html('<div><button data-lg-radio data-value="a" aria-checked="true"></button><button data-lg-radio data-value="b"></button></div>');
    const [a, b] = document.querySelectorAll('button');
    (b as HTMLButtonElement).click();
    expect(a?.getAttribute('aria-checked')).toBe('false');
    expect(b?.getAttribute('aria-checked')).toBe('true');
  });
});

describe('segmented', () => {
  const markup = `<div data-lg="segmented"><span class="lg-thumb"></span>
    <button data-value="a" aria-checked="true"></button><button data-value="b" data-lg-thumb="40,30"></button><button data-value="c"></button></div>`;
  it('chooses on press and moves the thumb', () => {
    html(markup);
    const group = document.querySelector('[data-lg="segmented"]') as HTMLElement;
    const seen = vi.fn();
    group.addEventListener('lg-change', (e) => seen((e as CustomEvent).detail.value));
    (document.querySelector('[data-value="b"]') as HTMLElement).click();
    expect(seen).toHaveBeenCalledWith('b');
    expect(document.querySelector('[data-value="a"]')?.getAttribute('aria-checked')).toBe('false');
    const thumb = document.querySelector('.lg-thumb') as HTMLElement;
    expect(thumb.style.width).toBe('40px');
    expect(thumb.style.height).toBe('30px');
  });
  it('arrow keys wrap around', () => {
    html(markup);
    const a = document.querySelector('[data-value="a"]') as HTMLElement;
    a.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft', bubbles: true }));
    expect(document.querySelector('[data-value="c"]')?.getAttribute('aria-checked')).toBe('true');
  });
});

describe('slider and progress', () => {
  it('the knob stands where the value is', () => {
    html('<div data-lg="slider"><input type="range" min="0" max="200" value="50"><span data-lg-output="%"></span></div>');
    const s = document.querySelector('[data-lg="slider"]') as HTMLElement;
    syncSlider(s);
    expect(s.style.getPropertyValue('--lg-value')).toBe('0.2500');
    expect(s.querySelector('[data-lg-output]')?.textContent).toBe('50%');
  });
  it('progress fills, shows the number, and ends done', () => {
    html('<button data-lg="progress"><span data-lg-when="idle"></span><span data-lg-when="busy" class="lg-percent"></span><span data-lg-when="done"></span></button>');
    const b = document.querySelector('button') as HTMLButtonElement;
    expect(b.dataset.state).toBe('idle');
    setProgress(b, 0.456);
    expect(b.dataset.state).toBe('busy');
    expect(b.getAttribute('data-glass-fill')).toBe('0.456');
    expect(b.querySelector('.lg-percent')?.textContent).toBe('46%');
    setProgress(b, 'done');
    expect(b.dataset.state).toBe('done');
    expect(b.getAttribute('data-glass-fill')).toBe('1');
    setProgress(b, null);
    expect(b.hasAttribute('data-glass-fill')).toBe(false);
  });
});
