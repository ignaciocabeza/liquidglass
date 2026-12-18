// A glass surface: a canvas behind an element's children, where every child
// marked `data-glass` gets a drop of liquid glass that springs after it. The
// real element stays on top (buttons stay buttons) and is made see-through, so
// the glass shows under its label. The rules, all read from the DOM:
//
//   data-glass="glass|frost|clear|lens|thread"  the kind of glass under it
//   data-glass-group                             drops inside run together as one island
//     data-glass-merge="10"                      how readily they join, in pixels
//     data-glass-runny="30"                      how much more they join just after a change
//     data-glass-flood="0..1"                    the island fills with the accent colour
//   data-glass-anchor                            hidden drops of the group melt into this one
//   data-glass-hidden                            gone: the drop melts away, the label fades
//   aria-pressed / aria-checked / aria-selected  fills the drop with the accent colour
//   data-glass-fill="0..1|off"                   fills it by hand (progress)
//   data-glass-tone="danger"                     fills with the danger colour
//   data-glass-pale                              milkier glass, for busy backgrounds
//   data-glass-radius / -inset / -size / -spring overrides
//   data-glass-paint                             painted on the ground, under the glass
//   data-glass-tray                              a soft white plate on the ground
import { parseColor, parseColorAlpha } from './color.ts';
import { type Box, type Drop, type Frame, type Island, LIGHT, Renderer, type RGB, type Theme } from './renderer.ts';
import type { Kind } from './shaders.ts';
import { type Body, chase, ease, resting, SPRINGS, type Spring, still, stretched } from './springs.ts';

export const DEFAULT_THEME: Theme = {
  ground: [
    [0.89, 0.936, 0.968],
    [0.745, 0.848, 0.918],
    [0.56, 0.712, 0.822],
  ],
  accent: [0.035, 0.36, 0.6],
  danger: [0.76, 0.17, 0.11],
  thread: [0.15, 0.47, 0.71],
  shadow: [0.14, 0.37, 0.57],
};

export interface SurfaceOptions {
  /** Most device pixels per CSS pixel the glass is drawn at. Default 2. */
  maxScale?: number;
  /** Snap instead of spring. Defaults to the reader's prefers-reduced-motion. */
  reducedMotion?: boolean;
}

const GONE = -30;
const KIND_NAMES: readonly Kind[] = ['glass', 'lens', 'clear', 'frost', 'thread', 'text'];
/** Drops in a group each get their own spring, so they flow out of a menu unevenly, like liquid. */
const GROUP_PULL = [190, 150, 170, 210, 230, 200, 170, 150, 130, 260, 100, 180];
const GROUP_DRAG = [15, 13, 14, 16, 18, 16, 15, 14, 13, 19, 15, 16];
const PRESSABLE = 'button,a[href],[role="button"],[role="switch"],[role="tab"],[role="radio"],label,[data-glass-press]';
/** The inline styles a surface writes itself, left out when deciding whether a style change matters. */
const OURS = /(^|;)\s*(translate|opacity|filter|visibility|--lg-fill)\s*:[^;]*/g;

interface Piece {
  el: HTMLElement;
  body: Body | null;
  /** Where its drop belongs, before a press or a lean. */
  base: Box;
  target: Box;
  /** Where its label rides while the drop leans toward a hovering pointer: the drop's motion without
   *  the lean, so the text holds still. Null when the drop isn't leaning (the label rides the drop). */
  steady?: Body | null;
  /** Its ink, flipped to suit the ground behind it ('light', 'dark'), or null for the tone's own. */
  ink?: 'light' | 'dark' | null;
  /** Whether the tone's own ink on it is light. */
  inkLight?: boolean;
  /** Text made of glass: its font (read with the other styles) and its soft letters, drawn once per change. */
  font?: string;
  glyph?: { canvas: HTMLCanvasElement; key: string; version: number; pad: number; spread: number };
  /** Its last box while it showed. */
  home: Box | null;
  /** Where the element itself is now, shown or not (null when it isn't rendered). */
  actual: Box | null;
  /** Its box while shown, null while hidden. */
  now: Box | null;
  level: number;
  fill: number;
  red: number;
  group: HTMLElement | null;
  index: number;
  radius: number;
  /** The nearest element it scrolls inside (null: none), found once; and that element's scroll when last measured. */
  scroller?: HTMLElement | null;
  scrolled?: [number, number];
  tx: number;
  ty: number;
  written: string;
  lit: boolean;
  removed: boolean;
}
interface Paint {
  el: HTMLElement;
  body: Body | null;
  base: Box;
  level: number;
  tray: boolean;
  radius: number;
  color: string;
  alpha: number;
  shadow: boolean;
  fit: string;
  removed: boolean;
}
interface Group {
  heat: number;
  runny: number;
  flood: number;
}

const surfaces = new WeakMap<HTMLElement, Surface>();
/**
 * Bumped when web fonts finish loading: text made of glass is drawn into a canvas with its font, so a
 * font that arrives late (the fallback was used) means drawing it again.
 */
let fontEpoch = 0;
let watchingFonts = false;
function watchFonts(): void {
  if (watchingFonts || typeof document === 'undefined' || !document.fonts) return;
  watchingFonts = true;
  const again = (): void => {
    fontEpoch++;
    for (const s of live) s.wake();
  };
  document.fonts.addEventListener('loadingdone', again);
  void document.fonts.ready.then(again);
}

/** A one-pixel canvas for reading the colour of a painted picture. */
let probe: CanvasRenderingContext2D | null | undefined;

/** The device's tilt (degrees left-right, front-back), for surfaces with data-glass-tilt; null until known. */
let tilt: { x: number; y: number } | null = null;
const tilted = new Set<Surface>();
let watchingTilt = false;
function watchTilt(surface: Surface): void {
  tilted.add(surface);
  if (watchingTilt || typeof window === 'undefined' || !('DeviceOrientationEvent' in window)) return;
  watchingTilt = true;
  window.addEventListener('deviceorientation', (e) => {
    if (e.gamma === null || e.beta === null) return;
    const next = { x: e.gamma, y: e.beta - 45 };
    if (tilt && Math.abs(next.x - tilt.x) + Math.abs(next.y - tilt.y) < 1) return;
    tilt = next;
    for (const s of tilted) s.wake();
  });
}

/** While the window is in the background, glass recedes (class lg-away on <html>; see --lg-recede). */
let watchingFocus = false;
function watchFocus(): void {
  if (watchingFocus || typeof window === 'undefined') return;
  watchingFocus = true;
  const away = (on: boolean): void => {
    document.documentElement.classList.toggle('lg-away', on);
  };
  window.addEventListener('blur', () => away(true));
  window.addEventListener('focus', () => away(false));
}
const prefers = (query: string): boolean => typeof matchMedia === 'function' && matchMedia(query).matches;
/** Every live surface, so a theme change can reach them all. */
const live = new Set<Surface>();
const awake = new Set<Surface>();
let frameId = 0;
let last = 0;
function tick(now: number): void {
  const ms = Math.min(32, Math.max(1, now - last));
  last = now;
  try {
    for (const s of [...awake]) {
      // One broken surface must not stop the rest: it rests, the others keep moving.
      let moving = false;
      try {
        moving = s.frame(ms);
      } catch (err) {
        console.error('[liquidglass] a surface failed to draw', err);
      }
      if (!moving) awake.delete(s);
    }
  } finally {
    frameId = awake.size ? requestAnimationFrame(tick) : 0;
  }
}

const num = (v: string | null, fallback: number): number => {
  if (v === null || v.trim() === '') return fallback;
  const n = Number(v);
  return Number.isFinite(n) ? n : fallback;
};
const clamp = (v: number, lo: number, hi: number): number => Math.min(hi, Math.max(lo, v));
const pressedOn = (el: Element): boolean =>
  el.getAttribute('aria-pressed') === 'true' ||
  el.getAttribute('aria-checked') === 'true' ||
  el.getAttribute('aria-selected') === 'true';

function springNamed(v: string | null): Spring | null {
  if (!v) return null;
  if (v in SPRINGS) return SPRINGS[v as keyof typeof SPRINGS];
  const [p, d] = v.split(/[\s,]+/).map(Number);
  return p && d ? [p, d] : null;
}

function radiusOf(el: HTMLElement, w: number, h: number): number {
  const set = el.getAttribute('data-glass-radius');
  if (set !== null) return num(set, 31);
  const r = getComputedStyle(el).borderTopLeftRadius;
  if (r.endsWith('%')) return (Math.min(w, h) * 2 * parseFloat(r)) / 100;
  const px = parseFloat(r);
  return Number.isFinite(px) ? px : 0;
}

/**
 * Big pictures are scaled down once to about the size they are drawn at (in
 * power-of-two steps) and kept, so painting a frame copies a small bitmap
 * instead of resampling a full photo every time the glass moves.
 */
const fittings = new WeakMap<HTMLImageElement, { src: string; sizes: Map<number, HTMLCanvasElement> }>();
function fitted(img: HTMLImageElement, want: number): CanvasImageSource {
  const nw = img.naturalWidth;
  const nh = img.naturalHeight;
  const step = 2 ** Math.ceil(Math.log2(Math.max(32, want)));
  if (step * 1.25 >= nw) return img;
  const src = img.currentSrc || img.src;
  let fit = fittings.get(img);
  if (!fit || fit.src !== src) {
    fit = { src, sizes: new Map() };
    fittings.set(img, fit);
  }
  let small = fit.sizes.get(step);
  if (!small) {
    small = document.createElement('canvas');
    small.width = step;
    small.height = Math.max(1, Math.round((nh * step) / nw));
    const ctx = small.getContext('2d');
    if (!ctx) return img;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, 0, 0, small.width, small.height);
    fit.sizes.set(step, small);
  }
  return small;
}

export class Surface {
  readonly host: HTMLElement;
  readonly canvas: HTMLCanvasElement;
  private readonly renderer: Renderer;
  private readonly options: SurfaceOptions;
  private pieces: Piece[] = [];
  private paints: Paint[] = [];
  private readonly groups = new Map<HTMLElement, Group>();
  private theme: Theme = DEFAULT_THEME;
  private layer: HTMLCanvasElement | null = null;
  private layerKey = '';
  private paintLook = '';
  private paintsMoving = false;
  /** The page backdrop this surface shows, if any. */
  backdropUrl: string | null = null;
  private backdropBlur = 0;
  private backdropVeil: [number, number, number, number] = [0, 0, 0, 0];
  private layerChanged = false;
  private clock = 0;
  private width = 0;
  private height = 0;
  private seen = true;
  private moving = 0;
  private hover: { piece: Piece; x: number; y: number } | null = null;
  private pressed: Piece | null = null;
  /** Light from within after a press: where, when it started (ms), when the press ended (ms, or null). */
  private glow: { x: number; y: number; t0: number; up: number | null } | null = null;
  /** Where the pointer is over the surface, in its coordinates, or null. */
  private pointer: { x: number; y: number } | null = null;
  /** The light's angle now: it turns toward the pointer while you use the glass. */
  private lightAngle = Math.atan2(LIGHT[1], LIGHT[0]);
  private first = true;
  private readonly calm: MediaQueryList | null;
  private readonly cleanup: (() => void)[] = [];
  /** The surface's own scroll when last drawn. */
  private hostScrolled: [number, number] = [0, 0];
  private readonly resize: ResizeObserver;

  /** Turns `host` into a glass surface. Returns null where WebGL is missing; the CSS fallback shows then. */
  static mount(host: HTMLElement, options: SurfaceOptions = {}): Surface | null {
    const there = surfaces.get(host);
    if (there) return there;
    host.classList.add('lg-surface');
    if (!host.hasAttribute('data-glass-surface')) host.setAttribute('data-glass-surface', '');
    const renderer = Renderer.get();
    if (!renderer) {
      host.classList.add('lg-no-glass');
      return null;
    }
    const surface = new Surface(host, renderer, options);
    surfaces.set(host, surface);
    watchFocus();
    if (host.hasAttribute('data-glass-tilt')) watchTilt(surface);
    live.add(surface);
    return surface;
  }
  /** The surface already on `host`, if any. */
  static of(host: HTMLElement): Surface | undefined {
    return surfaces.get(host);
  }

  private constructor(host: HTMLElement, renderer: Renderer, options: SurfaceOptions) {
    this.host = host;
    this.renderer = renderer;
    this.options = options;
    this.calm = typeof matchMedia === 'function' ? matchMedia('(prefers-reduced-motion: reduce)') : null;
    this.canvas = document.createElement('canvas');
    this.canvas.className = 'lg-canvas';
    this.canvas.setAttribute('aria-hidden', 'true');
    host.prepend(this.canvas);
    host.classList.add('lg-live');

    this.resize = new ResizeObserver(() => this.wake());
    this.resize.observe(host);
    const watch = new MutationObserver((records) => {
      let rescan = false;
      let wake = false;
      for (const r of records) {
        if (r.type === 'childList') {
          rescan = true;
          continue;
        }
        if (r.attributeName === 'style') {
          const before = (r.oldValue ?? '').replace(OURS, '');
          const now = ((r.target as HTMLElement).getAttribute('style') ?? '').replace(OURS, '');
          if (before === now) continue;
        }
        if (r.attributeName?.startsWith('data-glass') && r.attributeName !== 'data-glass-hidden') rescan = true;
        if (r.target === host) this.readTheme();
        wake = true;
      }
      if (rescan) this.scan();
      if (rescan || wake) {
        this.restyle();
        this.wake();
      }
    });
    watch.observe(host, { subtree: true, childList: true, attributes: true, attributeOldValue: true });
    const seen = new IntersectionObserver((entries) => {
      for (const e of entries) this.seen = e.isIntersecting;
      if (this.seen) this.wake();
    });
    seen.observe(host);

    const on = <K extends keyof HTMLElementEventMap>(
      target: EventTarget,
      type: K,
      fn: (e: HTMLElementEventMap[K]) => void,
    ): void => {
      target.addEventListener(type, fn as EventListener, { passive: true });
      this.cleanup.push(() => target.removeEventListener(type, fn as EventListener));
    };
    on(host, 'pointermove', (e) => {
      this.point(e);
      this.lean(e);
    });
    on(host, 'pointerleave', () => {
      this.hover = null;
      this.pointer = null;
      this.wake();
    });
    on(host, 'pointerdown', (e) => {
      const el = (e.target as Element).closest<HTMLElement>('[data-glass]');
      const piece = el && this.pieces.find((p) => p.el === el);
      if (piece && this.canPress(el)) {
        this.pressed = piece;
        this.point(e);
        if (this.pointer) this.glow = { ...this.pointer, t0: performance.now(), up: null };
        this.wake();
      }
    });
    const release = (): void => {
      if (this.glow && this.glow.up === null) this.glow.up = performance.now();
      if (!this.pressed) return;
      this.pressed = null;
      this.wake();
    };
    on(window, 'pointerup', release);
    on(window, 'pointercancel', release);
    // A picture under the glass that finishes loading, or a video that seeks, is painted again.
    for (const type of ['load', 'loadeddata', 'seeked'] as const) {
      const fn = (e: Event): void => {
        if ((e.target as Element).hasAttribute?.('data-glass-paint')) this.repaint();
      };
      host.addEventListener(type, fn, true);
      this.cleanup.push(() => host.removeEventListener(type, fn, true));
    }
    // Content that scrolls inside the surface carries its glass along (see measure).
    const scrolled = (): void => this.wake();
    host.addEventListener('scroll', scrolled, { capture: true, passive: true });
    this.cleanup.push(() => host.removeEventListener('scroll', scrolled, { capture: true }));
    // Layout that moves by CSS transition or animation is followed while it runs.
    for (const type of ['transitionrun', 'animationstart'] as const) {
      on(host, type, () => {
        this.moving++;
        this.wake();
      });
    }
    for (const type of ['transitionend', 'transitioncancel', 'animationend', 'animationcancel'] as const) {
      on(host, type, () => {
        this.moving = Math.max(0, this.moving - 1);
      });
    }
    this.cleanup.push(
      () => watch.disconnect(),
      () => seen.disconnect(),
      () => this.resize.disconnect(),
      renderer.onRestore(() => {
        this.layerKey = '';
        this.wake();
      }),
      renderer.onBackdrop(() => this.wake()),
    );
    if (document.fonts) document.fonts.ready.then(() => this.wake());
    this.readTheme();
    this.scan();
    this.wake();
  }

  /** Looks for glass again: call after changing what is inside without the DOM noticing. */
  refresh(): void {
    this.readTheme();
    this.scan();
    this.restyle();
    this.wake();
  }

  /** Paints the pictures under the glass again: call after drawing on a canvas marked data-glass-paint. */
  repaint(): void {
    this.layerKey = '';
    this.wake();
  }

  /** Starts drawing until everything rests again. */
  wake(): void {
    if (!this.seen || !this.host.isConnected) return;
    awake.add(this);
    if (!frameId && typeof requestAnimationFrame === 'function') {
      last = performance.now();
      frameId = requestAnimationFrame(tick);
    }
  }

  destroy(): void {
    awake.delete(this);
    tilted.delete(this);
    live.delete(this);
    for (const off of this.cleanup) off();
    this.renderer.release(this);
    this.canvas.remove();
    for (const p of this.pieces) this.clearStyle(p.el);
    this.host.classList.remove('lg-live');
    surfaces.delete(this.host);
  }

  // ---------- reading the DOM ----------

  private mine(el: Element): boolean {
    return el.closest('[data-glass-surface]') === this.host;
  }

  /** Reads the theme colours again (after the page's theme changed) and redraws. */
  retheme(): void {
    this.readTheme();
    this.layerKey = '';
    this.wake();
  }

  private readTheme(): void {
    const css = getComputedStyle(this.host);
    const v = (name: string, fallback: RGB): RGB => parseColor(css.getPropertyValue(name), fallback);
    const [g0, g1, g2] = DEFAULT_THEME.ground;
    this.theme = {
      ground: [v('--lg-ground-1', g0), v('--lg-ground-2', g1), v('--lg-ground-3', g2)],
      accent: v('--lg-accent', DEFAULT_THEME.accent),
      danger: v('--lg-danger', DEFAULT_THEME.danger),
      thread: v('--lg-thread', DEFAULT_THEME.thread),
      shadow: v('--lg-shadow', DEFAULT_THEME.shadow),
    };
    // How light the ground is decides the solid colour (Reduce Transparency) and the edge line (Increase Contrast).
    const [a, b, c] = this.theme.ground;
    const avg: RGB = [(a[0] + b[0] + c[0]) / 3, (a[1] + b[1] + c[1]) / 3, (a[2] + b[2] + c[2]) / 3];
    const light = avg[0] * 0.3 + avg[1] * 0.55 + avg[2] * 0.15 > 0.45;
    // A page backdrop (--lg-backdrop: url(…)): the surface shows its part of that picture instead of its own ground.
    const drop = /url\(\s*(['"]?)(.*?)\1\s*\)/.exec(css.getPropertyValue('--lg-backdrop'));
    this.backdropUrl = drop?.[2] ? new URL(drop[2], document.baseURI).href : null;
    // Frosted (--lg-backdrop-blur, in px) and tinted (--lg-backdrop-veil, a colour with alpha), like a sidebar.
    this.backdropBlur = Math.max(0, Math.round(Number.parseFloat(css.getPropertyValue('--lg-backdrop-blur')) || 0));
    this.backdropVeil = parseColorAlpha(css.getPropertyValue('--lg-backdrop-veil'));
    const milk = css.getPropertyValue('--lg-milk').trim();
    this.theme.milk = milk === '' || milk === 'auto' ? -1 : clamp(num(milk, 1), 0, 1);
    this.theme.solid = prefers('(prefers-reduced-transparency: reduce)') ? 1 : 0;
    this.theme.solidColor = (light ? avg.map((c) => c + (1 - c) * 0.72) : avg.map((c) => c * 0.82 + 0.05)) as unknown as RGB;
    this.theme.contrast = prefers('(prefers-contrast: more)') ? 1 : 0;
    this.theme.edgeColor = light ? [0.06, 0.12, 0.17] : [1, 1, 1];
  }

  private scan(): void {
    const els = [...this.host.querySelectorAll<HTMLElement>('[data-glass]')].filter((el) => this.mine(el));
    const old = new Map(this.pieces.map((p) => [p.el, p]));
    const counts = new Map<HTMLElement, number>();
    const next: Piece[] = [];
    for (const el of els) {
      const found = el.hasAttribute('data-glass-solo') ? null : (el.parentElement?.closest<HTMLElement>('[data-glass-group]') ?? null);
      const group = found && this.host.contains(found) ? found : null;
      const index = group ? (counts.get(group) ?? 0) : 0;
      if (group) counts.set(group, index + 1);
      const had = old.get(el);
      if (had) {
        had.group = group;
        had.index = index;
        had.removed = false;
        next.push(had);
        old.delete(el);
        continue;
      }
      const zero = { x: 0, y: 0, w: GONE, h: GONE };
      next.push({
        el,
        body: null,
        base: zero,
        target: zero,
        home: null,
        actual: null,
        now: null,
        level: 0,
        fill: 0,
        red: 0,
        group,
        index,
        radius: 31,
        tx: 0,
        ty: 0,
        written: '',
        lit: false,
        removed: false,
      });
    }
    // What left the page, or stopped being glass, melts away where it was; a
    // label that stays behind loses what the glass wrote on it (its white, its fade).
    for (const p of old.values()) {
      if (!p.removed && p.el.isConnected) this.clearStyle(p.el);
      if (p.body && p.body.w > 0) next.push({ ...p, removed: true });
    }
    this.pieces = next;
    for (const p of next) if (!p.removed) this.resize.observe(p.el);
    for (const g of new Set(next.map((p) => p.group))) if (g && !this.groups.has(g)) this.groups.set(g, { heat: 0, runny: 0, flood: 0 });

    const paintEls = [
      ...this.host.querySelectorAll<HTMLElement>('[data-glass-paint],[data-glass-tray]'),
    ].filter((el) => this.mine(el));
    const oldPaints = new Map(this.paints.map((p) => [p.el, p]));
    this.paints = paintEls.map(
      (el) =>
        oldPaints.get(el) ?? {
          el,
          body: null,
          base: { x: 0, y: 0, w: GONE, h: GONE },
          level: 0,
          tray: el.hasAttribute('data-glass-tray'),
          radius: 0,
          color: '',
          alpha: 1,
          shadow: false,
          fit: 'fill',
          removed: false,
        },
    );
    this.layerKey = '';
    this.restyle();
  }

  /** Reads the styles that rarely change: corner radii, colours, fit. */
  private restyle(): void {
    for (const p of this.pieces) {
      const r = p.el.getBoundingClientRect();
      if (r.width || r.height) p.radius = radiusOf(p.el, r.width / 2, r.height / 2);
      if (p.el.getAttribute('data-glass') === 'text') {
        const css = getComputedStyle(p.el);
        p.font = `${css.fontStyle} ${css.fontWeight} ${css.fontSize} ${css.fontFamily}|${css.letterSpacing}|${css.textAlign}`;
      }
    }
    for (const p of this.paints) {
      const css = getComputedStyle(p.el);
      const r = p.el.getBoundingClientRect();
      p.tray = p.el.hasAttribute('data-glass-tray');
      p.radius = radiusOf(p.el, r.width / 2, r.height / 2);
      p.color = p.el.getAttribute('data-glass-color') ?? css.backgroundColor;
      p.alpha = num(css.opacity, 1);
      p.fit = css.objectFit || 'fill';
      const media = p.el instanceof HTMLImageElement || p.el instanceof HTMLVideoElement || p.el instanceof HTMLCanvasElement;
      const shadow = p.el.getAttribute('data-glass-shadow');
      p.shadow = shadow === null ? media : shadow !== 'none';
    }
    // Only a change to how the pictures are drawn repaints them: restyle runs on
    // every change inside the surface (a dragged pane writes its place each frame),
    // and repainting a big photo then would cost a full redraw and upload per frame.
    const look = this.paints.map((p) => `${p.tray}|${p.radius}|${p.color}|${p.alpha}|${p.fit}|${p.shadow}`).join(';');
    if (look !== this.paintLook) {
      this.paintLook = look;
      this.layerKey = '';
    }
  }

  private canPress(el: HTMLElement): boolean {
    return (
      el.matches(PRESSABLE) &&
      !el.hasAttribute('data-glass-still') &&
      !el.hasAttribute('disabled') &&
      el.getAttribute('aria-disabled') !== 'true'
    );
  }

  /** When small glass last checked its ink against the ground (ms). */
  private inkAt = 0;

  /** How light the ground is at a point of the surface (its gradient or backdrop, and what is painted), 0 to 1. */
  /** Reads of the painted layer left in this check (each one waits for the GPU). */
  private reads = 0;

  private groundLight(x: number, y: number): number {
    const [g0, g1, g2] = this.theme.ground;
    const smooth = (a: number, b: number, v: number): number => {
      const k = clamp((v - a) / (b - a), 0, 1);
      return k * k * (3 - 2 * k);
    };
    const t = clamp((0.66 * x) / Math.max(1, this.width) + (0.34 * y) / Math.max(1, this.height), 0, 1);
    const mixRGB = (a: RGB, b: RGB, k: number): RGB => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
    let c: RGB = mixRGB(mixRGB(g0, g1, smooth(0, 0.55, t)), g2, smooth(0.4, 1, t));
    if (this.backdropUrl) {
      const r = this.host.getBoundingClientRect();
      const seen = this.renderer.backdropColor(this.backdropUrl, r.left + this.host.clientLeft + x, r.top + this.host.clientTop + y, [innerWidth, innerHeight]);
      if (seen) {
        const v = this.backdropVeil;
        c = mixRGB(seen, [v[0], v[1], v[2]], v[3]);
      }
    }
    // What is painted there, topmost first: a box's own colour, or one pixel of a picture, read through a
    // tiny canvas of its own (the painted layer itself stays on the GPU).
    for (let i = this.paints.length - 1; i >= 0; i--) {
      const p = this.paints[i] as Paint;
      const b = p.body;
      if (!b || p.tray || p.level < 0.5 || Math.abs(b.x - x) >= b.w || Math.abs(b.y - y) >= b.h) continue;
      const el = p.el;
      const media = el instanceof HTMLImageElement || el instanceof HTMLVideoElement || el instanceof HTMLCanvasElement;
      if (!media) {
        const [r, g, bl, a] = parseColorAlpha(p.color);
        if (a > 0.05) c = mixRGB(c, [r, g, bl], a * p.alpha);
        if (a > 0.95) break;
        continue;
      }
      if (this.reads <= 0) break;
      this.reads--;
      const w = el instanceof HTMLVideoElement ? el.videoWidth : el instanceof HTMLImageElement ? el.naturalWidth : el.width;
      const h = el instanceof HTMLVideoElement ? el.videoHeight : el instanceof HTMLImageElement ? el.naturalHeight : el.height;
      if (!w || !h) break;
      // Where the point falls on the picture, filling its box as object-fit: cover does.
      const k = Math.max((b.w * 2) / w, (b.h * 2) / h);
      const sx = clamp((x - b.x) / k + w / 2, 0, w - 1);
      const sy = clamp((y - b.y) / k + h / 2, 0, h - 1);
      try {
        probe ??= document.createElement('canvas').getContext('2d', { willReadFrequently: true });
        if (probe) {
          probe.canvas.width = probe.canvas.height = 1;
          probe.drawImage(el, sx, sy, 1, 1, 0, 0, 1, 1);
          const px = probe.getImageData(0, 0, 1, 1).data;
          c = mixRGB(c, [(px[0] ?? 0) / 255, (px[1] ?? 0) / 255, (px[2] ?? 0) / 255], p.alpha);
        }
      } catch {
        // A picture from another site without CORS can't be read.
      }
      break;
    }
    return 0.3 * c[0] + 0.55 * c[1] + 0.15 * c[2];
  }

  /**
   * Small glass (bars, buttons) flips its ink to suit what is behind it, as Apple's does: light ink over
   * dark ground, dark ink over light. Big glass (menus, sidebars) keeps its tone's ink.
   */
  private inks(): void {
    const now = performance.now();
    if (now - this.inkAt < 300) return;
    this.inkAt = now;
    this.reads = 4;
    for (const p of this.pieces) {
      const box = p.now;
      let want: 'light' | 'dark' | null = null;
      if (box && box.h <= 32 && p.level > 0.5 && !p.el.classList.contains('lg-lit') && !['thread', 'text'].includes(p.el.getAttribute('data-glass') ?? '')) {
        if (!p.ink) {
          const [r, g, b] = parseColor(getComputedStyle(p.el).color, [0, 0, 0]);
          p.inkLight = 0.3 * r + 0.55 * g + 0.15 * b > 0.5;
        }
        const light = this.groundLight(box.x, box.y);
        if (light < 0.36 && !p.inkLight) want = 'light';
        else if (light > 0.58 && p.inkLight) want = 'dark';
        else if (p.ink && light >= 0.36 && light <= 0.58) want = p.ink;
      }
      if (want !== (p.ink ?? null)) {
        if (want) p.el.setAttribute('data-lg-ink', want);
        else p.el.removeAttribute('data-lg-ink');
        p.ink = want;
      }
    }
  }

  /** Notes where the pointer is, in the surface's coordinates. */
  private point(e: PointerEvent): void {
    const r = this.host.getBoundingClientRect();
    this.pointer = { x: e.clientX - r.left - this.host.clientLeft, y: e.clientY - r.top - this.host.clientTop };
  }

  /** The light from within a pressed drop: it rises under the finger, spreads, and fades after release. */
  private glowNow(calm: boolean): Frame['glow'] {
    const g = this.glow;
    if (!g) return undefined;
    const now = performance.now();
    const age = (now - g.t0) / 1000;
    const fade = g.up === null ? 1 : Math.max(0, 1 - (now - g.up) / 450);
    if (fade <= 0) {
      this.glow = null;
      return undefined;
    }
    const strength = (calm ? 0.5 : 0.9) * Math.min(1, age / 0.08) * fade;
    const spread = calm ? 60 : 10 + 110 * (1 - Math.exp(-age * 4));
    return [g.x, g.y, spread, strength];
  }

  /** Turns the light toward the pointer while you use the glass (pointing at or pressing it), then back. */
  private turnLight(dt: number, calm: boolean): boolean {
    const rest = Math.atan2(LIGHT[1], LIGHT[0]);
    const using = this.pointer && (this.hover || this.pressed) && !calm;
    // With data-glass-tilt the light also follows how the device is held.
    const leaning = !calm && tilt && tilted.has(this) ? clamp(tilt.x / 60, -1, 1) * 0.6 + clamp(tilt.y / 90, -1, 1) * 0.2 : 0;
    const want = using && this.pointer ? rest + clamp(this.pointer.x / this.width - 0.5, -0.5, 0.5) * 1.1 + clamp(this.pointer.y / this.height - 0.5, -0.5, 0.5) * 0.4 : rest + leaning;
    if (calm) this.lightAngle = want;
    else this.lightAngle = ease(this.lightAngle, want, dt, 6, 6);
    return Math.abs(this.lightAngle - want) > 0.002;
  }

  private lean(e: PointerEvent): void {
    if (e.pointerType !== 'mouse') return;
    const el = (e.target as Element).closest<HTMLElement>('[data-glass]');
    const piece = el && this.canPress(el) ? this.pieces.find((p) => p.el === el) : undefined;
    if (!piece) {
      if (this.hover) {
        this.hover = null;
        this.wake();
      }
      return;
    }
    const box = piece.el.getBoundingClientRect();
    // Its place without the shift its label rides at, so the lean doesn't feed on itself.
    const r = { left: box.left - piece.tx, top: box.top - piece.ty, width: box.width, height: box.height };
    // The lean grows with the element: a big button leans a few pixels, a thin line or a small
    // pill barely moves, so it never looks like a jump.
    this.hover = {
      piece,
      x: clamp((e.clientX - r.left) / r.width - 0.5, -0.5, 0.5) * Math.min(9, r.width * 0.08),
      y: clamp((e.clientY - r.top) / r.height - 0.5, -0.5, 0.5) * Math.min(8, r.height * 0.12),
    };
    this.wake();
  }

  // ---------- one frame ----------

  /** Advances by `ms` and draws. True while anything still moves. */
  frame(ms: number): boolean {
    if (!this.host.isConnected) return false;
    const jump = this.first || (this.options.reducedMotion ?? this.calm?.matches ?? false);
    this.width = this.host.clientWidth;
    this.height = this.host.clientHeight;
    if (!this.width || !this.height) return false;
    const origin = this.host.getBoundingClientRect();
    const ox = origin.left + this.host.clientLeft;
    const oy = origin.top + this.host.clientTop;
    // A surface that scrolls itself carries its canvas along with its content: move it back, so it
    // stays over what you see and the drops line up with their elements.
    const sx = this.host.scrollLeft;
    const sy = this.host.scrollTop;
    const shift = sx || sy ? `${sx}px ${sy}px` : '';
    if (this.canvas.style.translate !== shift) this.canvas.style.translate = shift;
    // Its drops ride that scroll exactly, as they do inside a scrolling child.
    const [hx, hy] = this.hostScrolled;
    if (sx !== hx || sy !== hy) {
      for (const p of this.pieces) {
        if (p.body) {
          p.body.x -= sx - hx;
          p.body.y -= sy - hy;
        }
        if (p.steady) {
          p.steady.x -= sx - hx;
          p.steady.y -= sy - hy;
        }
        if (p.home) p.home = { ...p.home, x: p.home.x - (sx - hx), y: p.home.y - (sy - hy) };
        // Scrolling isn't moving: a group doesn't flow when it only scrolls.
        p.base = { ...p.base, x: p.base.x - (sx - hx), y: p.base.y - (sy - hy) };
      }
      for (const p of this.paints) {
        if (p.body) {
          p.body.x -= sx - hx;
          p.body.y -= sy - hy;
        }
      }
      this.hostScrolled = [sx, sy];
    }

    let moving = this.moving > 0;
    const steps = jump ? 1 : Math.max(1, Math.round(ms / 4));
    const dt = ms / steps / 1000;
    this.measure(ox, oy);
    for (let n = 0; n < steps; n++) if (this.step(dt, jump)) moving = true;
    if (this.turnLight(ms / 1000, jump)) moving = true;
    this.inks();
    if (this.glow) moving = true;
    if (moving && !jump) this.clock += ms / 1000;
    const live = this.paintLayer();
    if (live) moving = true;
    this.write();
    this.draw();
    this.first = false;
    return moving;
  }

  /** The nearest ancestor inside this surface that scrolls, or null. */
  private scrollerOf(el: HTMLElement): HTMLElement | null {
    for (let a = el.parentElement; a && a !== this.host; a = a.parentElement) {
      const css = getComputedStyle(a);
      if (/(auto|scroll)/.test(`${css.overflowY} ${css.overflowX}`)) return a;
    }
    return null;
  }

  private box(el: HTMLElement, ox: number, oy: number, tx = 0, ty = 0): Box | null {
    const r = el.getBoundingClientRect();
    if (!r.width && !r.height && !el.getClientRects().length) return null;
    const size = el.getAttribute('data-glass-size');
    const inset = num(el.getAttribute('data-glass-inset'), 0);
    let w = r.width / 2 - inset;
    let h = r.height / 2 - inset;
    if (size) {
      const [sw, sh] = size.split(/[\s,]+/).map(Number);
      if (sw) w = sw / 2;
      if (sh) h = sh / 2;
    }
    return { x: r.left - ox - tx + r.width / 2, y: r.top - oy - ty + r.height / 2, w, h };
  }

  private measure(ox: number, oy: number): void {
    const anchors = new Map<HTMLElement, Box | null>();
    const groupMoved = new Set<HTMLElement>();
    // Shown drops first, so hidden ones know where their anchor is.
    const shown = (p: Piece): boolean => !p.removed && !p.el.hasAttribute('data-glass-hidden') && p.el.isConnected;
    for (const p of this.pieces) {
      // Glass inside something that scrolls rides the scroll exactly, instead of springing after it.
      if (p.scroller === undefined) p.scroller = this.scrollerOf(p.el);
      if (p.scroller) {
        const now: [number, number] = [p.scroller.scrollLeft, p.scroller.scrollTop];
        const was = p.scrolled;
        if (was && (now[0] !== was[0] || now[1] !== was[1])) {
          const dx = now[0] - was[0];
          const dy = now[1] - was[1];
          for (const b of [p.body, p.steady]) {
            if (!b) continue;
            b.x -= dx;
            b.y -= dy;
          }
          if (p.home) p.home = { ...p.home, x: p.home.x - dx, y: p.home.y - dy };
          p.base = { ...p.base, x: p.base.x - dx, y: p.base.y - dy };
        }
        p.scrolled = now;
      }
      p.actual = p.removed ? null : this.box(p.el, ox, oy, p.tx, p.ty);
      const b = shown(p) ? p.actual : null;
      p.now = b;
      if (b) p.home = b;
      if (p.group && b && p.el.hasAttribute('data-glass-anchor')) anchors.set(p.group, b);
    }
    for (const p of this.pieces) {
      const now = p.now;
      let base: Box;
      if (now) base = now;
      else {
        const anchor = p.group ? anchors.get(p.group) : undefined;
        if (anchor && !p.removed) {
          const size = Math.max(5, Math.min(14, anchor.w - 4, anchor.h - 4));
          base = { x: anchor.x, y: anchor.y, w: size, h: size };
        } else if (p.home && !p.group) {
          // Glass on its own leaves where it is: its lensing ramps down (the level), its size stays.
          // In a group it shrinks instead, so the liquid it shares with its neighbours recedes with it.
          base = p.home;
        } else {
          const at = p.body ?? { x: 0, y: 0 };
          base = { x: at.x, y: at.y, w: GONE, h: GONE };
        }
      }
      if (p.group && Math.abs(base.x - p.base.x) + Math.abs(base.y - p.base.y) + Math.abs(base.w - p.base.w) + Math.abs(base.h - p.base.h) > 1.5) {
        groupMoved.add(p.group);
      }
      p.base = base;
      let target = base;
      if (this.hover?.piece === p && base.w > 0) target = { ...target, x: target.x + this.hover.x, y: target.y + this.hover.y };
      if (this.pressed === p && base.w > 8) target = { ...target, w: target.w - 3, h: target.h - 3 };
      p.target = target;
    }
    if (!this.first) for (const g of groupMoved) (this.groups.get(g) as Group).heat = 1;
    for (const p of this.paints) {
      const b = p.removed ? null : this.box(p.el, ox, oy);
      p.base = b ?? { ...(p.body ?? { x: 0, y: 0 }), w: GONE, h: GONE };
    }
  }

  private springFor(p: Piece): Spring {
    if (p.el.closest('[data-glass-dragging]')) return SPRINGS.stiff;
    const set = springNamed(p.el.getAttribute('data-glass-spring'));
    if (set) return set;
    if (p.group) return [GROUP_PULL[p.index % 12] as number, GROUP_DRAG[p.index % 12] as number];
    return SPRINGS.soft;
  }

  private step(dt: number, jump: boolean): boolean {
    let moving = false;
    for (const p of this.pieces) {
      const to = p.target;
      if (!p.body) p.body = still(to);
      const b = p.body;
      // What appears from nothing appears in its place; what was melted into an anchor flows out of it.
      // Glass on its own appears at full size and materializes (its lensing ramps up with the level);
      // in a group it grows out of its neighbours as liquid.
      if (b.w <= 0 && to.w > 0) Object.assign(b, p.group ? { x: to.x, y: to.y, vx: 0, vy: 0 } : still(to));
      if (jump) Object.assign(b, still(to));
      else chase(b, to, this.springFor(p), dt);
      if (!resting(b, to)) moving = true;
      // The label follows the same spring without the lean.
      const calm = this.hover?.piece === p ? { ...to, x: to.x - this.hover.x, y: to.y - this.hover.y } : to;
      if (calm !== to || p.steady) {
        if (!p.steady) p.steady = { ...b };
        if (jump) Object.assign(p.steady, still(calm));
        else chase(p.steady, calm, this.springFor(p), dt);
        if (calm === to && Math.abs(p.steady.x - b.x) + Math.abs(p.steady.y - b.y) < 0.05 && resting(b, to)) p.steady = null;
      }

      const on = p.now && !p.removed ? 1 : 0;
      const attr = p.el.getAttribute('data-glass-fill');
      // A drop that is gone, or melted into its anchor, drains of colour.
      const fill = !on || attr === 'off' ? 0 : attr !== null && attr !== '' && attr !== 'true' ? clamp(num(attr, 0), 0, 1) : attr !== null || pressedOn(p.el) ? 1 : 0;
      const red = p.el.getAttribute('data-glass-tone') === 'danger' ? 1 : 0;
      for (const [key, want, up, down] of [
        ['level', on, 9, 22],
        ['fill', fill, 9, 9],
        ['red', red, 20, 20],
      ] as const) {
        const now = p[key];
        // Text made of glass materializes even on the first frame, so it never pops in.
        const quick = jump && !(key === 'level' && this.first && p.el.getAttribute('data-glass') === 'text' && !(this.options.reducedMotion ?? this.calm?.matches));
        const next = quick ? want : ease(now, want, dt, up, down);
        p[key] = next;
        if (next !== want) moving = true;
      }
    }
    this.pieces = this.pieces.filter((p) => !(p.removed && p.level === 0));
    for (const [el, g] of this.groups) {
      g.heat *= jump ? 0 : Math.exp(-3.4 * dt);
      g.runny += (g.heat - g.runny) * (jump ? 1 : 1 - Math.exp(-24 * dt));
      if (g.heat > 0.004 || g.runny > 0.004) moving = true;
      else g.runny = g.heat = 0;
      const attr = el.getAttribute('data-glass-flood');
      const want = attr === null || attr === 'false' ? 0 : attr === '' || attr === 'true' ? 1 : clamp(num(attr, 0), 0, 1);
      g.flood = jump ? want : ease(g.flood, want, dt, 9, 12);
      if (g.flood !== want) moving = true;
    }
    let paintsMoving = false;
    for (const p of this.paints) {
      const to = p.base;
      if (!p.body || (p.body.w <= 0 && to.w > 0)) p.body = still(to);
      const spring = springNamed(p.el.getAttribute('data-glass-spring'));
      if (jump || p.el.getAttribute('data-glass-spring') === 'none') Object.assign(p.body, still(to));
      else chase(p.body, to, spring ?? SPRINGS.slow, dt);
      const want = to.w > 0 ? 1 : 0;
      p.level = jump ? want : ease(p.level, want, dt, 12, 12);
      if (!resting(p.body, to) || p.level !== want) {
        moving = true;
        paintsMoving = true;
      }
    }
    this.paintsMoving = paintsMoving;
    this.paints = this.paints.filter((p) => !(p.removed && p.level === 0));
    return moving;
  }

  // ---------- writing back ----------

  /** Labels ride their drop and fade with it; a filled drop turns its label white. */
  private write(): void {
    for (const p of this.pieces) {
      if (p.removed || !p.body) continue;
      const ref = p.actual;
      const ride = p.steady ?? p.body;
      const tx = ref ? ride.x - ref.x : 0;
      const ty = ref ? ride.y - ref.y : 0;
      const a = p.level;
      const translate = Math.abs(tx) + Math.abs(ty) > 0.05 ? `${tx.toFixed(2)}px ${ty.toFixed(2)}px` : '';
      const opacity = a > 0.995 ? '' : a.toFixed(3);
      const filter = a > 0.98 ? '' : `blur(${((1 - a) * 6).toFixed(1)}px)`;
      const visibility = a < 0.01 ? 'hidden' : '';
      const fill = p.fill.toFixed(3);
      const key = `${translate}|${opacity}|${filter}|${visibility}|${fill}`;
      if (key !== p.written) {
        const s = p.el.style;
        s.translate = translate;
        s.opacity = opacity;
        s.filter = filter;
        s.visibility = visibility;
        s.setProperty('--lg-fill', fill);
        p.written = key;
      }
      [p.tx, p.ty] = translate ? [tx, ty] : [0, 0];
      const lit = Math.max(p.fill, p.red * p.fill) > 0.5;
      if (lit !== p.lit) {
        p.el.classList.toggle('lg-lit', lit);
        p.lit = lit;
      }
    }
  }

  private clearStyle(el: HTMLElement): void {
    const s = el.style;
    s.translate = s.opacity = s.filter = s.visibility = '';
    s.removeProperty('--lg-fill');
    el.classList.remove('lg-lit');
  }

  /** Paints pictures, video and plates onto the ground. True while one of them plays. */
  private paintLayer(): boolean {
    if (!this.paints.length) {
      this.layer = null;
      return false;
    }
    // While pictures spring, their layer is drawn and uploaded at 1x (a quarter of
    // the pixels on a 2x screen): motion hides the softness, and it is drawn sharp
    // again the moment they come to rest (the scale is part of the key).
    const scale = this.paintsMoving ? Math.min(1, this.scale()) : this.scale();
    let live = false;
    const parts: string[] = [];
    for (const p of this.paints) {
      const el = p.el;
      if (el instanceof HTMLVideoElement && !el.paused && !el.ended) live = true;
      if (el.hasAttribute('data-glass-live')) live = true;
      const b = p.body;
      if (b) parts.push(`${b.x.toFixed(1)},${b.y.toFixed(1)},${b.w.toFixed(1)},${b.h.toFixed(1)},${p.level.toFixed(3)}`);
    }
    const key = `${this.width}x${this.height}@${scale}|${parts.join(';')}`;
    if (!live && key === this.layerKey && this.layer) return false;
    this.layerKey = live ? '' : key;
    if (!this.layer) this.layer = document.createElement('canvas');
    const W = Math.max(1, Math.round(this.width * scale));
    const H = Math.max(1, Math.round(this.height * scale));
    if (this.layer.width !== W || this.layer.height !== H) {
      this.layer.width = W;
      this.layer.height = H;
    }
    const ctx = this.layer.getContext('2d');
    if (!ctx) return live;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, W, H);
    ctx.scale(scale, scale);
    ctx.imageSmoothingQuality = 'high';
    for (const p of this.paints) {
      const b = p.body;
      if (!b || b.w <= 0.5 || b.h <= 0.5 || p.level < 0.01) continue;
      const x = b.x - b.w;
      const y = b.y - b.h;
      const w = b.w * 2;
      const h = b.h * 2;
      const r = Math.min(p.radius, b.w, b.h);
      const outline = (): void => {
        ctx.beginPath();
        if (ctx.roundRect) ctx.roundRect(x, y, w, h, r);
        else ctx.rect(x, y, w, h);
      };
      ctx.save();
      if (p.tray) {
        ctx.globalAlpha = 0.34 * p.level * p.alpha;
        ctx.fillStyle = '#fff';
        outline();
        ctx.fill();
        ctx.restore();
        continue;
      }
      ctx.globalAlpha = p.alpha * p.level;
      const source = this.sourceOf(p.el);
      if (p.shadow) {
        ctx.save();
        const [sr, sg, sb] = this.theme.shadow;
        ctx.shadowColor = `rgba(${Math.round(sr * 255)},${Math.round(sg * 255)},${Math.round(sb * 255)},0.3)`;
        ctx.shadowBlur = 24 * scale;
        ctx.shadowOffsetY = 10 * scale;
        ctx.fillStyle = source ? '#000' : p.color;
        outline();
        ctx.fill();
        ctx.restore();
      }
      outline();
      ctx.clip();
      if (p.color && !source) {
        ctx.fillStyle = p.color;
        ctx.fillRect(x, y, w, h);
      }
      if (source) {
        const [iw, ih] = source.size;
        let dw = w;
        let dh = h;
        if (p.fit === 'cover' || p.fit === 'contain') {
          const k = p.fit === 'cover' ? Math.max(w / iw, h / ih) : Math.min(w / iw, h / ih);
          dw = iw * k;
          dh = ih * k;
        }
        if (p.fit === 'contain' && p.color) {
          ctx.fillStyle = p.color;
          ctx.fillRect(x, y, w, h);
        }
        const image = source.image instanceof HTMLImageElement ? fitted(source.image, dw * scale) : source.image;
        ctx.drawImage(image, b.x - dw / 2, b.y - dh / 2, dw, dh);
      }
      ctx.restore();
    }
    this.layerChanged = true;
    return live;
  }

  private sourceOf(el: HTMLElement): { image: CanvasImageSource; size: [number, number] } | null {
    if (el instanceof HTMLImageElement) {
      return el.complete && el.naturalWidth ? { image: el, size: [el.naturalWidth, el.naturalHeight] } : null;
    }
    if (el instanceof HTMLVideoElement) {
      return el.readyState >= 2 && el.videoWidth ? { image: el, size: [el.videoWidth, el.videoHeight] } : null;
    }
    if (el instanceof HTMLCanvasElement) return el.width && el.height ? { image: el, size: [el.width, el.height] } : null;
    return null;
  }

  private scale(): number {
    return Math.min(Math.max(1, window.devicePixelRatio || 1), this.options.maxScale ?? 2);
  }

  /** The soft letters of a text made of glass, redrawn only when its text, font, size or scale change. */
  private glyphOf(p: Piece, b: Box): Island['glyph'] {
    const text = (p.el.textContent ?? '').trim();
    if (!text || !p.font) return undefined;
    const [font, spacing, align] = p.font.split('|') as [string, string, string];
    const scale = this.scale();
    const size = Number.parseFloat(font.split(' ')[2] ?? '16') || 16;
    // A blur a few percent of the letters' size: thin strokes keep their middle above half.
    const blur = Math.max(1.5, Math.min(5, size * 0.035));
    const spread = blur * 4;
    const pad = Math.ceil(blur * 3);
    const w = Math.ceil(b.w * 2 + pad * 2);
    const h = Math.ceil(b.h * 2 + pad * 2);
    watchFonts();
    const key = `${text}|${p.font}|${w}x${h}|${scale}|${fontEpoch}`;
    if (p.glyph?.key !== key) {
      const sharp = document.createElement('canvas');
      sharp.width = Math.ceil(w * scale);
      sharp.height = Math.ceil(h * scale);
      const s = sharp.getContext('2d');
      const soft = p.glyph?.canvas ?? document.createElement('canvas');
      soft.width = sharp.width;
      soft.height = sharp.height;
      const c = soft.getContext('2d');
      if (!s || !c) return undefined;
      s.scale(scale, scale);
      s.font = font;
      if ('letterSpacing' in s && spacing !== 'normal') (s as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = spacing;
      s.fillStyle = '#fff';
      s.textBaseline = 'alphabetic';
      s.textAlign = align === 'left' || align === 'start' ? 'left' : align === 'right' || align === 'end' ? 'right' : 'center';
      const x = s.textAlign === 'left' ? pad : s.textAlign === 'right' ? w - pad : w / 2;
      // Centre the letters' ink (tails of g and y included), not the font's em box, so nothing is cut.
      const m = s.measureText(text);
      s.fillText(text, x, h / 2 + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2);
      c.clearRect(0, 0, soft.width, soft.height);
      c.filter = `blur(${(blur * scale).toFixed(1)}px)`;
      c.drawImage(sharp, 0, 0);
      c.filter = 'none';
      p.glyph = { canvas: soft, key, version: (p.glyph?.version ?? 0) + 1, pad, spread };
    }
    const g = p.glyph;
    return { canvas: g.canvas, version: g.version, x: b.x - b.w - g.pad, y: b.y - b.h - g.pad, w, h, spread: g.spread };
  }

  private islands(): Island[] {
    const list: Island[] = [];
    const byGroup = new Map<HTMLElement, Island & { drops: Drop[] }>();
    for (const p of this.pieces) {
      if (!p.body) continue;
      const b = p.body;
      // A hidden drop that has settled into its anchor is part of it: drawn as well, its merge
      // would swell the anchor's outline where they meet.
      if (!p.now && p.level < 0.01 && resting(b, p.target)) continue;
      const box = b.w > 0 ? stretched(b) : b;
      const drop: Drop = {
        ...box,
        r: p.radius,
        fill: p.fill,
        red: p.red,
        pale: p.el.hasAttribute('data-glass-pale'),
        level: p.group ? 1 : p.level,
        magnify: p.el.hasAttribute('data-glass-magnify'),
      };
      const kindAttr = p.el.getAttribute('data-glass') as Kind | null;
      if (kindAttr === 'text') {
        const glyph = b.w > 0 ? this.glyphOf(p, b) : undefined;
        if (glyph) list.push({ kind: 'text', merge: 1, drops: [drop], glyph });
        continue;
      }
      if (p.group) {
        let island = byGroup.get(p.group);
        if (!island) {
          const g = this.groups.get(p.group) as Group;
          const groupKind = p.group.getAttribute('data-glass-group') as Kind | null;
          const kind = groupKind && KIND_NAMES.includes(groupKind) ? groupKind : kindAttr && KIND_NAMES.includes(kindAttr) ? kindAttr : 'glass';
          const merge = num(p.group.getAttribute('data-glass-merge'), 10) + num(p.group.getAttribute('data-glass-runny'), 30) * g.runny;
          island = { kind, merge, flood: g.flood, drops: [] };
          byGroup.set(p.group, island);
          list.push(island);
        }
        island.drops.push(drop);
      } else {
        const kind = kindAttr && KIND_NAMES.includes(kindAttr) ? kindAttr : 'glass';
        list.push({ kind, merge: 1, drops: [drop] });
      }
    }
    return list;
  }

  private draw(): void {
    let backdrop: Frame['backdrop'] = null;
    // Until its backdrop picture has loaded, the surface shows its plain CSS look (frosted pills on the
    // same photo), not glass on nothing.
    const waiting = Boolean(this.backdropUrl) && !this.renderer.backdropReady(this.backdropUrl as string, this.backdropBlur, [innerWidth, innerHeight]);
    this.host.classList.toggle('lg-live', !waiting);
    if (waiting) return;
    if (this.backdropUrl) {
      const r = this.host.getBoundingClientRect();
      backdrop = {
        url: this.backdropUrl,
        offset: [r.left + this.host.clientLeft, r.top + this.host.clientTop],
        viewport: [innerWidth, innerHeight],
        blur: this.backdropBlur,
        veil: this.backdropVeil,
      };
    }
    const frame: Frame = {
      width: this.width,
      height: this.height,
      scale: this.scale(),
      theme: this.theme,
      clock: this.clock,
      layer: this.layer,
      layerChanged: this.layerChanged,
      islands: this.islands(),
      backdrop,
      light: [Math.cos(this.lightAngle), Math.sin(this.lightAngle)],
      glow: this.glowNow(this.options.reducedMotion ?? this.calm?.matches ?? false),
    };
    if (this.renderer.draw(this, this.canvas, frame)) this.layerChanged = false;
  }
}

/**
 * Mounts a surface on every `[data-glass-surface]` and `.lg-surface` under `root` that has none yet.
 * Surfaces marked `data-glass-surface="manual"` (the React ones) are left to their owner.
 */
/**
 * Makes every surface read its colours again. Call it after changing the theme
 * outside a surface (a data-theme on <html>, new --lg-* values on the page): a
 * surface notices changes to its own attributes, not its ancestors'.
 */
export function refreshTheme(): void {
  for (const s of live) s.retheme();
}
// A surface showing the page backdrop shows a different part of it when the page scrolls or resizes.
if (typeof window !== 'undefined') {
  const move = (): void => {
    for (const s of live) if (s.backdropUrl) s.wake();
  };
  window.addEventListener('scroll', move, { capture: true, passive: true });
  window.addEventListener('resize', move, { passive: true });
}
// The reader's Reduce Transparency and Increase Contrast settings apply as soon as they change.
if (typeof matchMedia === 'function') {
  for (const query of ['(prefers-reduced-transparency: reduce)', '(prefers-contrast: more)']) matchMedia(query).addEventListener?.('change', refreshTheme);
}

export function mountAll(root: ParentNode = document, options?: SurfaceOptions): Surface[] {
  const found = root.querySelectorAll<HTMLElement>(
    '[data-glass-surface]:not([data-glass-surface="manual"]),.lg-surface:not([data-glass-surface="manual"])',
  );
  const out: Surface[] = [];
  for (const el of found) {
    const s = Surface.mount(el, options);
    if (s) out.push(s);
  }
  return out;
}
