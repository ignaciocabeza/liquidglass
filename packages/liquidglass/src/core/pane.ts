// A selection pane: clear glass around something on a picture (text, a
// sticker) that can be chosen, dragged, and resized from its corner drop.
//
// Markup (the Astro and React components write it):
//   <div class="lg-pane" data-glass-group="clear" data-glass-merge="16" data-glass-dim="0" style="left;top;--lg-scale"
//        data-shape="circle|square" data-sized style="--lg-pane-w;--lg-pane-h" data-pane-bounds="selector">
//     <span class="lg-pane-glass" data-glass="clear"></span>
//     <div class="lg-pane-body">…</div>   (left out for an empty pane, whose app draws what it frames)
//     <span class="lg-pane-joint" data-glass="clear"></span>
//     <button class="lg-pane-corner" data-glass data-glass-solo data-glass-pale>…</button>
//   </div>

/** An area a pane stays inside, in px within the pane's positioned parent. */
export interface PaneBounds {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface PaneOptions {
  /** Starts chosen. */
  selected?: boolean;
  /**
   * Where it can be dragged: an element (a picture), or a function giving the area (the picture's
   * visible part, for one letterboxed by object-fit: contain). Default: its positioned parent. Without
   * this option, a data-pane-bounds attribute naming a CSS selector is used.
   */
  bounds?: Element | (() => PaneBounds);
  minScale?: number;
  maxScale?: number;
  onMove?: (x: number, y: number) => void;
  onResize?: (scale: number) => void;
  onSelect?: (selected: boolean) => void;
}

const clamp = (v: number, lo: number, hi: number): number => Math.min(hi, Math.max(lo, v));

/** Shows or hides a pane's glass. */
export function selectPane(pane: HTMLElement, on: boolean): void {
  pane.toggleAttribute('data-selected', on);
  for (const el of pane.querySelectorAll<HTMLElement>('.lg-pane-glass,.lg-pane-joint,.lg-pane-corner')) {
    el.toggleAttribute('data-glass-hidden', !on);
  }
  pane.querySelector('.lg-pane-corner')?.toggleAttribute('inert', !on);
  pane.setAttribute('aria-pressed', String(on));
}

/** Makes a pane choosable, draggable and resizable. Returns a function that undoes it. */
export function pane(el: HTMLElement, opts: PaneOptions = {}): () => void {
  const min = opts.minScale ?? 0.5;
  const max = opts.maxScale ?? 2.5;
  selectPane(el, opts.selected ?? el.hasAttribute('data-selected'));
  if (!el.hasAttribute('tabindex')) el.tabIndex = 0;
  el.setAttribute('role', el.getAttribute('role') ?? 'button');
  const corner = el.querySelector<HTMLElement>('.lg-pane-corner');
  let held: { kind: 'move' | 'size'; x0: number; y0: number; left: number; top: number; scale: number; cx: number; cy: number; moved: boolean } | null = null;

  const scaleOf = (): number => Number(el.style.getPropertyValue('--lg-scale') || 1);
  const bounds = (): PaneBounds => {
    const parent = el.offsetParent as HTMLElement | null;
    const all = { x: 0, y: 0, width: parent?.clientWidth ?? innerWidth, height: parent?.clientHeight ?? innerHeight };
    const named = el.getAttribute('data-pane-bounds');
    const given = opts.bounds ?? (named ? (parent?.querySelector(named) ?? document.querySelector(named)) : null);
    if (!given) return all;
    if (typeof given === 'function') return given();
    // An element: its box, in the parent's coordinates (inside the parent's border).
    const r = given.getBoundingClientRect();
    const p = parent?.getBoundingClientRect() ?? { left: 0, top: 0 };
    return {
      x: r.left - p.left - (parent?.clientLeft ?? 0),
      y: r.top - p.top - (parent?.clientTop ?? 0),
      width: r.width,
      height: r.height,
    };
  };
  const moveTo = (left: number, top: number): void => {
    const b = bounds();
    const x = clamp(left, b.x, b.x + Math.max(0, b.width - el.offsetWidth));
    const y = clamp(top, b.y, b.y + Math.max(0, b.height - el.offsetHeight));
    el.style.left = `${x}px`;
    el.style.top = `${y}px`;
    opts.onMove?.(x, y);
    el.dispatchEvent(new CustomEvent('lg-move', { detail: { x, y }, bubbles: true }));
  };
  const sizeTo = (scale: number): void => {
    const s = clamp(scale, min, max);
    el.style.setProperty('--lg-scale', s.toFixed(3));
    opts.onResize?.(s);
    el.dispatchEvent(new CustomEvent('lg-resize', { detail: { scale: s }, bubbles: true }));
    // Grown past an edge of its area: it moves back inside.
    const b = bounds();
    if (el.offsetLeft + el.offsetWidth > b.x + b.width + 0.5 || el.offsetTop + el.offsetHeight > b.y + b.height + 0.5) moveTo(el.offsetLeft, el.offsetTop);
  };
  const choose = (on: boolean): void => {
    if (el.hasAttribute('data-selected') === on) return;
    selectPane(el, on);
    opts.onSelect?.(on);
    el.dispatchEvent(new CustomEvent('lg-select', { detail: { selected: on }, bubbles: true }));
  };

  const down = (e: PointerEvent): void => {
    if (e.button) return;
    const r = el.getBoundingClientRect();
    const kind = corner?.contains(e.target as Node) ? 'size' : 'move';
    held = {
      kind,
      x0: e.clientX,
      y0: e.clientY,
      left: el.offsetLeft,
      top: el.offsetTop,
      scale: scaleOf(),
      cx: r.left + r.width / 2,
      cy: r.top + r.height / 2,
      moved: false,
    };
    (e.target as Element).setPointerCapture?.(e.pointerId);
    el.toggleAttribute('data-glass-dragging', true);
    choose(true);
    e.preventDefault();
  };
  const move = (e: PointerEvent): void => {
    if (!held) return;
    const dx = e.clientX - held.x0;
    const dy = e.clientY - held.y0;
    if (Math.abs(dx) + Math.abs(dy) > 2) held.moved = true;
    if (held.kind === 'move') moveTo(held.left + dx, held.top + dy);
    else {
      const start = Math.max(20, Math.hypot(held.x0 - held.cx, held.y0 - held.cy));
      sizeTo((held.scale * Math.hypot(e.clientX - held.cx, e.clientY - held.cy)) / start);
    }
  };
  const up = (): void => {
    held = null;
    el.removeAttribute('data-glass-dragging');
  };
  const key = (e: KeyboardEvent): void => {
    const d = ({ ArrowLeft: [-8, 0], ArrowRight: [8, 0], ArrowUp: [0, -8], ArrowDown: [0, 8] } as Record<string, [number, number]>)[e.key];
    if (e.key === 'Escape') choose(false);
    if (e.key === 'Enter' || e.key === ' ') {
      if (e.target === el) {
        choose(!el.hasAttribute('data-selected'));
        e.preventDefault();
      }
    }
    if (!d) return;
    e.preventDefault();
    choose(true);
    if (corner?.contains(e.target as Node)) sizeTo(scaleOf() + (d[0] - d[1]) / 160);
    else moveTo(el.offsetLeft + d[0], el.offsetTop + d[1]);
  };
  const outside = (e: PointerEvent): void => {
    if (!el.contains(e.target as Node)) choose(false);
  };
  el.addEventListener('pointerdown', down);
  el.addEventListener('pointermove', move);
  el.addEventListener('pointerup', up);
  el.addEventListener('pointercancel', up);
  el.addEventListener('keydown', key);
  document.addEventListener('pointerdown', outside);
  return () => {
    el.removeEventListener('pointerdown', down);
    el.removeEventListener('pointermove', move);
    el.removeEventListener('pointerup', up);
    el.removeEventListener('pointercancel', up);
    el.removeEventListener('keydown', key);
    document.removeEventListener('pointerdown', outside);
  };
}
