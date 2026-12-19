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
import { type Box, type Drop, type Frame, type Island, LIGHT, type Media, Renderer, type RGB, type Theme } from './renderer.ts';
import { type Kind, REACH } from './shaders.ts';
import { type Body, chase, ease, resting, SPRINGS, type Spring, still, stretched } from './springs.ts';
import { blurInto } from './blur.ts';
import { materialFrost } from './material.ts';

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
/** The page colour (--lg-page) when none is set: #f4f7f9. */
const PAGE: RGB = [0.957, 0.969, 0.976];

export interface SurfaceOptions {
  /** Most device pixels per CSS pixel the glass is drawn at. Default 2. */
  maxScale?: number;
  /** Snap instead of spring. Defaults to the reader's prefers-reduced-motion. */
  reducedMotion?: boolean;
}

/**
 * Glass an app draws itself, with no element under it (see Surface.draw): bars on a chart, a lens over
 * a canvas, a pool on an empty screen. In CSS pixels from the surface's top left corner, as it shows.
 */
export interface GlassShape {
  x: number;
  y: number;
  width: number;
  height: number;
  /** Its corners. Default: half its shorter side, a pill. */
  radius?: number;
  /** How it bends what is behind it. Default 'glass'. */
  kind?: Exclude<Kind, 'text'>;
  /**
   * Shapes with the same group name run together like one liquid; a group element (data-glass-group)
   * makes it part of that group's glass.
   */
  group?: string | HTMLElement;
  /** How readily it runs together with its group, in px. Default 10. */
  merge?: number;
  /** 0 to 1: filled with the accent colour. */
  fill?: number;
  /** 0 to 1: filled with the danger colour. */
  red?: number;
  /** Milkier, to stand out on a busy picture. */
  pale?: boolean;
  /** 0 to 1: how far it has materialized. Default 1. */
  level?: number;
  /** Enlarges what is under its middle, like a lens. */
  magnify?: boolean;
}

const GONE = -30;
/** The most device pixels one surface's glass is drawn with (about a 2560×1600 screen at 2× is 16M). */
const PIXEL_BUDGET = 8e6;
const KIND_NAMES: readonly Kind[] = ['glass', 'lens', 'clear', 'frost', 'thread', 'text'];
/** Drops in a group each get their own spring, so they flow out of a menu unevenly, like liquid. */
const GROUP_PULL = [190, 150, 170, 210, 230, 200, 170, 150, 130, 260, 100, 180];
const GROUP_DRAG = [15, 13, 14, 16, 18, 16, 15, 14, 13, 19, 15, 16];
const PRESSABLE = 'button,a[href],[role="button"],[role="switch"],[role="tab"],[role="radio"],label,[data-glass-press]';
/** The inline styles a surface writes itself, left out when deciding whether a style change matters. */
/** Whether two [x, y, w, h] rectangles overlap. */
function overlaps(a: readonly number[], b: readonly number[]): boolean {
  return (a[0] as number) < (b[0] as number) + (b[2] as number) && (b[0] as number) < (a[0] as number) + (a[2] as number) && (a[1] as number) < (b[1] as number) + (b[3] as number) && (b[1] as number) < (a[1] as number) + (a[3] as number);
}

/** Declarations of where and how big an element is: changing only these needs no styles read again. */
const PLACE = new Set(['left', 'top', 'right', 'bottom', 'inset', 'width', 'height', 'transform', 'translate', 'min-width', 'min-height', 'max-width', 'max-height']);
function declarations(css: string): Map<string, string> {
  const out = new Map<string, string>();
  for (const part of css.split(';')) {
    const i = part.indexOf(':');
    if (i > 0) out.set(part.slice(0, i).trim().toLowerCase(), part.slice(i + 1).trim());
  }
  return out;
}
/** Whether two style attributes differ only in where and how big the element is. */
function onlyPlace(before: string, now: string): boolean {
  const a = declarations(before);
  const b = declarations(now);
  for (const k of new Set([...a.keys(), ...b.keys()])) if (a.get(k) !== b.get(k) && !PLACE.has(k)) return false;
  return true;
}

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
  /** Its app calls repaint(el) after drawing it: a live canvas is then sent only when it does. */
  ownRepaint?: boolean;
  /** A playing video has shown a new frame since the layer was last drawn (requestVideoFrameCallback). */
  freshFrame?: boolean;
  /** Its frames are being watched. */
  watching?: boolean;
  /** It is springing or fading in or out this frame. */
  moving?: boolean;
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

/** Painted media that changes by itself: a playing video, or anything marked data-glass-live. */
const isLive = (el: HTMLElement): boolean => (el instanceof HTMLVideoElement && !el.paused && !el.ended) || el.hasAttribute('data-glass-live');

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
/** Who waits for each surface to come to rest (settled()). */
const waiting = new WeakMap<Surface, (() => void)[]>();
/** A surface stopped moving: tell the page (lg-rest) and whoever waits. */
function rested(s: Surface): void {
  const list = waiting.get(s);
  waiting.delete(s);
  for (const resolve of list ?? []) resolve();
  s.host.dispatchEvent(new CustomEvent('lg-rest', { bubbles: true }));
}
let frameId = 0;
let last = 0;
/** When the frame being drawn began (the requestAnimationFrame time, on the screen's beat); see pace(). */
let frameAt = 0;
function tick(now: number): void {
  const ms = Math.min(32, Math.max(1, now - last));
  last = now;
  frameAt = now;
  try {
    for (const s of [...awake]) {
      // One broken surface must not stop the rest: it rests, the others keep moving.
      let moving = false;
      try {
        moving = s.frame(ms);
      } catch (err) {
        console.error('[liquidglass] a surface failed to draw', err);
      }
      if (!moving) {
        awake.delete(s);
        // Asleep without a frame drawn (taken off the page, no size): nothing will move, so nobody waits.
        for (const resolve of waiting.get(s) ?? []) resolve();
        waiting.delete(s);
      }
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
/** Whether a picture is a drawing (SVG), which has no pixels of its own until it is drawn at a size. */
function isDrawing(img: HTMLImageElement): boolean {
  return /^data:image\/svg|\.svg([?#]|$)/i.test(img.currentSrc || img.src);
}
function fitted(img: HTMLImageElement, want: number, drawn = false): CanvasImageSource {
  const nw = img.naturalWidth;
  const nh = img.naturalHeight;
  const step = 2 ** Math.ceil(Math.log2(Math.max(32, want)));
  if (step * 1.25 >= nw && !drawn) return img;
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
  /** Rectangles of the layer redrawn since it was last uploaded (device pixels), or null for all of it. */
  private layerDirty: [number, number, number, number][] | null = null;
  /** Live video and canvases sent to the GPU themselves this frame (see liveMedia). */
  private media: (Media & { paint: Paint })[] = [];
  private layerKey = '';
  /** Each picture's part of the key, and what it covered, when the layer was last drawn. */
  private layerParts: string[] = [];
  /** What the canvas last showed (see damage()), and what the frame being drawn will show. */
  private drawn: { whole: string; theme: Theme; looks: string[]; bounds: ([number, number, number, number] | null)[] } | null = null;
  private pending: Surface['drawn'] = null;
  /** How much a transform scales the surface on screen (1: not at all); see frame(). */
  private kx = 1;
  private ky = 1;
  /** The scale the picture layer was last drawn at (device pixels per CSS pixel). */
  private layerScale = 1;
  /** Pictures named by repaint(el) since the layer was last drawn. */
  private readonly repainted = new Set<Paint>();
  private layerBoxes: ([number, number, number, number] | null)[] = [];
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
  /** The glass has stopped moving since it last moved (see settled()). */
  private atRest = false;
  /** What the app draws itself each frame (draw()). */
  private readonly drawers = new Set<() => readonly GlassShape[] | null | undefined>();
  /** Effects an app can turn off in CSS: --lg-lean: none, --lg-glow: none, --lg-ink-flip: none. */
  private effects = { lean: true, glow: true, ink: true };
  /** Where the pointer is over the surface, in its coordinates, or null. */
  private pointer: { x: number; y: number } | null = null;
  /** The light's angle now: it turns toward the pointer while you use the glass. */
  private lightAngle = Math.atan2(LIGHT[1], LIGHT[0]);
  private first = true;
  private readonly calm: MediaQueryList | null;
  private readonly cleanup: (() => void)[] = [];
  /** The surface's own scroll when last drawn. */
  private hostScrolled: [number, number] = [0, 0];
  /** Sharpness, 1 at rest; lower while frames run long during continuous motion (see pace). */
  private quality = 1;
  /** The sharpest level that kept up during this run of motion (reset at rest). */
  /** The screen's frame interval, learnt from the frames (see pace()). */
  private period = 16.7;
  private qualityCap = 1;
  private slowFrames = 0;
  private fastFrames = 0;
  /** Frames drawn since the glass started moving (see pace()). */
  private motionFrames = 0;
  private lastFrameAt = 0;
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
      let looks = false;
      for (const r of records) {
        if (r.type === 'childList') {
          // Text changing (a playing clock) adds no glass and takes none away: measuring is enough.
          const elements = (list: NodeList): boolean => [...list].some((n) => n.nodeType === Node.ELEMENT_NODE);
          if (elements(r.addedNodes) || elements(r.removedNodes)) rescan = true;
          else wake = true;
          continue;
        }
        if (r.type === 'characterData') {
          wake = true;
          continue;
        }
        if (r.attributeName === 'style') {
          const before = (r.oldValue ?? '').replace(OURS, '');
          const now = ((r.target as HTMLElement).getAttribute('style') ?? '').replace(OURS, '');
          if (before === now) continue;
          // Only where or how big it is changed (a playhead's left): measuring catches that, and reading
          // every element's styles again would make the browser recalculate them each frame.
          if (!onlyPlace(before, now)) {
            looks = true;
            // Its own custom properties (--lg-milk, --lg-lean…) changed.
            if (r.target === host) this.readTheme();
          }
          wake = true;
          continue;
        }
        if (r.attributeName?.startsWith('data-glass') && r.attributeName !== 'data-glass-hidden') rescan = true;
        if (r.target === host) this.readTheme();
        looks = true;
        wake = true;
      }
      if (rescan) this.scan();
      if (rescan || looks) this.restyle();
      if (rescan || wake) this.wake();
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
        if (this.pointer && this.effects.glow) this.glow = { ...this.pointer, t0: performance.now(), up: null };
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
        if ((e.target as Element).hasAttribute?.('data-glass-paint')) this.repaint(e.target as Element);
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

  /**
   * Paints the pictures under the glass again: call after drawing on a canvas marked data-glass-paint.
   * Name the one that changed and only it is painted again (and only its part sent to the GPU); with
   * none, every picture is.
   */
  repaint(el?: Element): void {
    const paint = el ? this.paints.find((p) => p.el === el) : undefined;
    if (paint) {
      paint.ownRepaint = true;
      this.repainted.add(paint);
    }
    else this.layerKey = '';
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

  /**
   * Adds glass the app draws itself: `shapes` is called on every frame and returns where the glass is
   * now. Call wake() after changing what it returns, or on every frame while it moves. Returns a
   * function that removes it.
   */
  draw(shapes: () => readonly GlassShape[] | null | undefined): () => void {
    this.drawers.add(shapes);
    this.wake();
    return () => {
      this.drawers.delete(shapes);
      this.wake();
    };
  }

  /**
   * Resolves once nothing on the surface moves: every drop has come to rest and nothing plays.
   * The surface also fires `lg-rest` each time it comes to rest. Handy before a screenshot.
   */
  settled(): Promise<void> {
    return new Promise((resolve) => {
      // A frame later, so a change made just now has woken the surface first.
      const check = (): void => {
        if (!awake.has(this) || this.atRest) return resolve();
        const list = waiting.get(this) ?? [];
        list.push(resolve);
        waiting.set(this, list);
      };
      if (typeof requestAnimationFrame === 'function') requestAnimationFrame(check);
      else check();
    });
  }

  destroy(): void {
    clearTimeout(this.inkRetry);
    awake.delete(this);
    for (const resolve of waiting.get(this) ?? []) resolve();
    waiting.delete(this);
    tilted.delete(this);
    live.delete(this);
    for (const off of this.cleanup) off();
    this.renderer.release(this);
    this.canvas.remove();
    for (const p of this.pieces) this.clearStyle(p.el);
    this.host.classList.remove('lg-live', 'lg-drawn');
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
    // A material (data-material) sets both itself, veiled in the page colour, so it suits every tone.
    const frost = materialFrost(this.host.getAttribute('data-material'), parseColor(css.getPropertyValue('--lg-page'), PAGE));
    this.backdropBlur = frost ? frost.blur : Math.max(0, Math.round(Number.parseFloat(css.getPropertyValue('--lg-backdrop-blur')) || 0));
    this.backdropVeil = frost ? frost.veil : parseColorAlpha(css.getPropertyValue('--lg-backdrop-veil'));
    const milk = css.getPropertyValue('--lg-milk').trim();
    this.theme.milk = milk === '' || milk === 'auto' ? -1 : clamp(num(milk, 1), 0, 1);
    const is = (name: string, word: string): boolean => css.getPropertyValue(name).trim() === word;
    this.theme.clearDim = clamp(num(css.getPropertyValue('--lg-clear-dim').trim() || null, 1), 0, 1);
    this.effects = { lean: !is('--lg-lean', 'none'), glow: !is('--lg-glow', 'none'), ink: !is('--lg-ink-flip', 'none') };
    this.theme.solid = prefers('(prefers-reduced-transparency: reduce)') ? 1 : 0;
    this.theme.solidColor = (light ? avg.map((c) => c + (1 - c) * 0.72) : avg.map((c) => c * 0.82 + 0.05)) as unknown as RGB;
    this.theme.contrast = prefers('(prefers-contrast: more)') ? 1 : 0;
    this.theme.edgeColor = light ? [0.06, 0.12, 0.17] : [1, 1, 1];
  }

  private scan(): void {
    const els = [...this.host.querySelectorAll<HTMLElement>('[data-glass]')].filter((el) => this.mine(el));
    const old = new Map(this.pieces.map((p) => [p.el, p]));
    // data-glass-key: a new element takes over the drop of one that left with the same key, so the
    // glass flows to its new place instead of melting there and growing here (like view transitions).
    const staying = new Set(els);
    const leaving = new Map<string, Piece>();
    for (const p of this.pieces) {
      const key = p.el.getAttribute('data-glass-key');
      if (key && p.body && !staying.has(p.el)) leaving.set(key, p);
    }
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
      const key = el.getAttribute('data-glass-key');
      const heir = key ? leaving.get(key) : undefined;
      if (heir) {
        leaving.delete(key as string);
        old.delete(heir.el);
        if (!heir.removed && heir.el.isConnected) this.clearStyle(heir.el);
        next.push({
          ...heir,
          el,
          group,
          index,
          removed: false,
          steady: null,
          ink: null,
          inkLight: undefined,
          font: undefined,
          glyph: undefined,
          scroller: undefined,
          scrolled: undefined,
          tx: 0,
          ty: 0,
          written: '',
          lit: false,
        });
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
    // Only a different set of pictures (or order) needs the layer drawn afresh: this scan also runs when
    // just text inside the surface changes (a playing clock), and a full redraw then costs every frame.
    const samePaints = paintEls.length === this.paints.length && paintEls.every((el, i) => this.paints[i]?.el === el);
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
    if (!samePaints) this.layerKey = '';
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
  /** A check of the inks waiting for the picture behind the glass to load. */
  private inkRetry = 0;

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
      // The picture hasn't loaded: what is behind the glass isn't known yet (NaN), so nothing is decided on it.
      if (!seen) return Number.NaN;
      const v = this.backdropVeil;
      c = mixRGB(seen, [v[0], v[1], v[2]], v[3]);
    }
    // What is painted there, topmost first: a box's own colour, or one pixel of a picture, read through a
    // tiny canvas of its own (the painted layer itself stays on the GPU).
    for (let i = this.paints.length - 1; i >= 0; i--) {
      const p = this.paints[i] as Paint;
      const b = p.body;
      if (!b || p.level < 0.5 || Math.abs(b.x - x) >= b.w || Math.abs(b.y - y) >= b.h) continue;
      // A tray counts too: the soft white plate under a Segmented's options (drawn at 34%, see drawPaint)
      // is what its glass shows.
      if (p.tray) {
        c = mixRGB(c, [1, 1, 1], 0.34 * p.alpha);
        continue;
      }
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
   * How light the glass itself looks over a ground of lightness `ground` (0 to 1): the shader lays white
   * over what it bends in proportion to its milk (auto: milkier over light ground), and pale glass more.
   * Labels sit on the glass, not on the ground, so their ink is chosen against this.
   */
  private glassLight(ground: number, pale: boolean, kind: string): number {
    const s = clamp((ground - 0.12) / (0.6 - 0.12), 0, 1);
    const milk = this.theme.milk !== undefined && this.theme.milk >= 0 ? this.theme.milk : 0.3 + 0.7 * s * s * (3 - 2 * s);
    // How much white each kind lays over what it shows, as the shader does: frost the most, clear the least.
    const base = kind === 'frost' ? 0.64 : kind === 'clear' ? 0.15 : 0.42;
    const white = (base + (pale ? 0.3 : 0)) * milk;
    return ground + (1 - ground) * Math.min(1, white);
  }

  /**
   * Glass flips its ink to suit what is behind it, as Apple's does: light ink over dark glass, dark ink
   * over light. It is judged at its middle and four points around it, so one spot (a dark tree line under
   * a small thumb, a bright patch under a menu) doesn't decide for all of it.
   */
  private inks(): void {
    if (!this.effects.ink) {
      for (const p of this.pieces) {
        if (p.ink) p.el.removeAttribute('data-lg-ink');
        p.ink = null;
      }
      return;
    }
    const now = performance.now();
    // At most one look every 300ms; a look skipped (the page scrolling, the glass moving) is taken when
    // that time is up, so the inks always fit where the glass came to rest.
    if (now - this.inkAt < 300) {
      this.inkSoon(300 - (now - this.inkAt));
      return;
    }
    this.inkAt = now;
    this.reads = 8;
    // The first look is taken while the page is still settling (layout, fonts, the picture behind): it is
    // checked again shortly after, and so is any look that changed an ink, until the inks hold.
    let retry = this.first;
    for (const p of this.pieces) {
      const box = p.now;
      let want: 'light' | 'dark' | null = null;
      if (box && p.level > 0.5 && !p.el.classList.contains('lg-lit') && !['thread', 'text'].includes(p.el.getAttribute('data-glass') ?? '')) {
        if (!p.ink) {
          const [r, g, b] = parseColor(getComputedStyle(p.el).color, [0, 0, 0]);
          p.inkLight = 0.3 * r + 0.55 * g + 0.15 * b > 0.5;
        }
        // Its middle and four points around it. Glass bends in what lies near it (up to ~38px past its
        // edge), so small glass is judged on that neighbourhood too, not on the one point under its middle.
        const dx = Math.max(box.w / 2, 18);
        const dy = Math.max(box.h / 2, 18);
        const points: [number, number][] = [[box.x, box.y], [box.x - dx, box.y - dy], [box.x + dx, box.y - dy], [box.x - dx, box.y + dy], [box.x + dx, box.y + dy]];
        const ground = points.reduce((n, [x, y]) => n + this.groundLight(x, y), 0) / points.length;
        if (Number.isNaN(ground)) {
          // Not known yet: keep the ink it has, and look again soon (a surface at rest draws no frames).
          retry = true;
          continue;
        }
        // Its kind: its own, else its group's (a toolbar's group of frost).
        const own = p.el.getAttribute('data-glass') ?? '';
        const kind = own || p.el.closest('[data-glass-group]')?.getAttribute('data-glass-group') || 'glass';
        const light = this.glassLight(ground, p.el.hasAttribute('data-glass-pale'), kind);
        if (light < 0.42 && !p.inkLight) want = 'light';
        else if (light > 0.56 && p.inkLight) want = 'dark';
        else if (p.ink && light >= 0.42 && light <= 0.56) want = p.ink;
      }
      if (want !== (p.ink ?? null)) {
        if (want) p.el.setAttribute('data-lg-ink', want);
        else p.el.removeAttribute('data-lg-ink');
        p.ink = want;
        retry = true;
      }
    }
    if (retry) this.inkSoon(400);
  }

  /** Looks at the inks again in `ms`, even if nothing is moving then (a surface at rest draws no frames). */
  private inkSoon(ms: number): void {
    if (this.inkRetry) return;
    this.inkRetry = setTimeout(() => {
      this.inkRetry = 0;
      this.inkAt = 0;
      this.wake();
    }, ms) as unknown as number;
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
    const using = this.pointer && (this.hover || this.pressed) && !calm && this.effects.lean;
    // With data-glass-tilt the light also follows how the device is held.
    const leaning = !calm && tilt && tilted.has(this) ? clamp(tilt.x / 60, -1, 1) * 0.6 + clamp(tilt.y / 90, -1, 1) * 0.2 : 0;
    const want = using && this.pointer ? rest + clamp(this.pointer.x / this.width - 0.5, -0.5, 0.5) * 1.1 + clamp(this.pointer.y / this.height - 0.5, -0.5, 0.5) * 0.4 : rest + leaning;
    if (calm) this.lightAngle = want;
    else this.lightAngle = ease(this.lightAngle, want, dt, 6, 6);
    return Math.abs(this.lightAngle - want) > 0.002;
  }

  private lean(e: PointerEvent): void {
    if (e.pointerType !== 'mouse' || !this.effects.lean) return;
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
    // A surface scaled by a transform (a menu pouring open) is measured in its own pixels: its canvas
    // scales with it, so the glass needn't be drawn again every frame of the animation.
    this.kx = this.host.offsetWidth ? origin.width / this.host.offsetWidth || 1 : 1;
    this.ky = this.host.offsetHeight ? origin.height / this.host.offsetHeight || 1 : 1;
    const ox = origin.left + this.host.clientLeft * this.kx;
    const oy = origin.top + this.host.clientTop * this.ky;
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
    this.write();
    this.render();
    this.first = false;
    if (this.pace(moving || live)) moving = true;
    // At rest: the glass has stopped moving, even while a video under it plays on.
    if (moving) this.atRest = false;
    else if (!this.atRest) {
      this.atRest = true;
      rested(this);
    }
    return moving || live;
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
    const { kx, ky } = this;
    let w = r.width / kx / 2 - inset;
    let h = r.height / ky / 2 - inset;
    if (size) {
      const [sw, sh] = size.split(/[\s,]+/).map(Number);
      if (sw) w = sw / 2;
      if (sh) h = sh / 2;
    }
    return { x: (r.left - ox) / kx - tx + r.width / kx / 2, y: (r.top - oy) / ky - ty + r.height / ky / 2, w, h };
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
      // A drop that is gone and has faded out can't be seen moving: it goes straight to where it is
      // headed, instead of easing there unseen and keeping the surface drawing for nothing.
      if (jump || (!p.now && p.level < 0.01)) Object.assign(b, still(to));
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
      // A fill that answers a press (a confirm turning red) comes at once; a toggle's pours in slowly.
      const fast = p.el.hasAttribute('data-glass-fill-fast');
      for (const [key, want, up, down] of [
        ['level', on, 9, 22],
        ['fill', fill, fast ? 45 : 9, 9],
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
      // Runniness only changes how its drops run together: with fewer than two showing, or once it moves
      // the shape by less than a third of a pixel, it is settled (else the surface keeps drawing a change
      // nobody can see, and in Safari every drawing costs).
      const spread = num(el.getAttribute('data-glass-runny'), 30);
      let showing = 0;
      for (const p of this.pieces) if (p.group === el && p.level > 0.01 && p.body && p.body.w > 0) showing++;
      if (showing > 1 && Math.max(g.heat, g.runny) * spread > 0.3) moving = true;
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
      p.moving = !resting(p.body, to) || p.level !== want;
      if (p.moving) {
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
      for (const m of this.media) if (!isLive(m.paint.el)) this.renderer.forget(m.source);
      this.media = [];
      return false;
    }
    // Live video and canvases, and still pictures while they move, reach the GPU themselves, sharp
    // (Frame.media): the layer has just their shadow and backing. A still picture is sent once and then
    // only moved there, instead of redrawing and sending the layer under it every frame.
    const was = this.media;
    this.media = this.liveMedia();
    const onGpu = new Set(this.media.map((m) => m.paint));
    // A still picture that came to rest is drawn on the layer again: its texture is let go.
    for (const m of was) if (!isLive(m.paint.el) && !this.media.some((n) => n.source === m.source)) this.renderer.forget(m.source);
    for (const p of onGpu) this.repainted.delete(p);
    // While moving pictures cover much of the surface (a slide of big photos), the layer is drawn and
    // uploaded at 1x (a quarter of the pixels on a 2x screen): motion hides the softness, and it is
    // drawn sharp again the moment they come to rest (the scale is part of the key). A few small ones
    // keep it at full scale: only where they are and were is drawn again.
    // Other live pictures (painted on the layer each frame) are drawn at 1x at most too.
    // The glass's own sharpness steps (pace()) don't reach the layer: a picture that holds still is sent once,
    // sharp, however the glass over it is drawn.
    let movingArea = 0;
    if (this.paintsMoving) for (const p of this.paints) if (p.moving && p.body) movingArea += 4 * p.body.w * p.body.h;
    const big = movingArea > this.width * this.height * 0.25;
    const scale = big || this.paints.some((p) => isLive(p.el) && !onGpu.has(p)) ? Math.min(1, this.scale(false)) : this.scale(false);
    let live = false;
    const parts: string[] = [];
    const boxes: ([number, number, number, number] | null)[] = [];
    for (const p of this.paints) {
      if (isLive(p.el)) live = true;
      const b = p.body;
      // Whether it is on the GPU is part of it: a video that pauses is painted on the layer again.
      parts.push(b ? `${b.x.toFixed(1)},${b.y.toFixed(1)},${b.w.toFixed(1)},${b.h.toFixed(1)},${p.level.toFixed(3)},${onGpu.has(p) ? 1 : 0}` : '-');
      // What it covers on the layer, its shadow included (in CSS pixels).
      const m = p.shadow ? 40 : 2;
      boxes.push(b && p.level >= 0.01 ? [b.x - b.w - m, b.y - b.h - m, b.w * 2 + m * 2, b.h * 2 + m * 2] : null);
    }
    const base = `${this.width}x${this.height}@${scale}|${this.paints.length}`;
    const key = `${base}|${parts.join(';')}`;
    const named = this.repainted.size > 0;
    // Live pictures with something new to send: a video only when it has shown a new frame (it plays at
    // 24 or 30 a second, the screen draws 60), a canvas its app repaints only when it says so.
    const sending = this.paints.map((p) => !onGpu.has(p) && this.sendsNow(p));
    if (!sending.includes(true) && !named && key === this.layerKey && this.layer) return live;
    const before = this.layerKey.startsWith(`${base}|`) && Boolean(this.layer) ? this.layerParts : null;
    this.layerKey = key;
    this.layerScale = scale;
    if (!this.layer) this.layer = document.createElement('canvas');
    const W = Math.max(1, Math.round(this.width * scale));
    const H = Math.max(1, Math.round(this.height * scale));
    if (this.layer.width !== W || this.layer.height !== H) {
      this.layer.width = W;
      this.layer.height = H;
    }
    const ctx = this.layer.getContext('2d');
    if (!ctx) return live;
    // Only some pictures changed (a playing video, a waveform filling as it plays): redraw just where
    // they are and were, and upload just those rectangles, instead of the whole layer every frame.
    const dirty = before ? this.changedRects(parts, boxes, before, scale, W, H, sending) : null;
    for (const p of this.paints) p.freshFrame = false;
    this.layerParts = parts;
    this.layerBoxes = boxes;
    this.repainted.clear();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    if (dirty) {
      for (const [x, y, w, h] of dirty) {
        ctx.save();
        ctx.beginPath();
        ctx.rect(x, y, w, h);
        ctx.clip();
        ctx.clearRect(x, y, w, h);
        ctx.scale(scale, scale);
        ctx.imageSmoothingQuality = 'high';
        const near: [number, number, number, number] = [x / scale, y / scale, w / scale, h / scale];
        this.paints.forEach((p, i) => {
          const box = boxes[i];
          if (box && overlaps(box, near)) this.drawPaint(ctx, p, scale, true);
        });
        ctx.restore();
      }
      this.layerDirty = dirty;
      this.layerChanged = dirty.length > 0;
      return live;
    }
    this.layerDirty = null;
    ctx.clearRect(0, 0, W, H);
    ctx.scale(scale, scale);
    ctx.imageSmoothingQuality = 'high';
    for (const p of this.paints) this.drawPaint(ctx, p, scale, true);
    this.layerChanged = true;
    return live;
  }

  /**
   * The pictures that reach the GPU themselves this frame, where they are drawn: live video and
   * canvases, and still pictures while they move, unless a picture painted after one overlaps it (on the
   * GPU it would be laid over that one).
   */
  private liveMedia(): (Media & { paint: Paint })[] {
    const list: (Media & { paint: Paint })[] = [];
    this.paints.forEach((p, i) => {
      const el = p.el;
      if (p.tray) return;
      const live = isLive(el);
      if (live ? !(el instanceof HTMLVideoElement || el instanceof HTMLCanvasElement) : !(p.moving && (el instanceof HTMLImageElement || el instanceof HTMLCanvasElement))) return;
      const fresh = live ? this.sendsNow(p) || this.repainted.has(p) : this.repainted.has(p);
      if (live) p.freshFrame = false;
      const b = p.body;
      const source = this.sourceOf(el);
      if (!b || !source || b.w <= 0.5 || b.h <= 0.5 || p.level < 0.01) return;
      if (!live && this.overlapped(i)) return;
      const w = b.w * 2;
      const h = b.h * 2;
      const [iw, ih] = source.size;
      let dw = w;
      let dh = h;
      if (p.fit === 'cover' || p.fit === 'contain') {
        const k = p.fit === 'cover' ? Math.max(w / iw, h / ih) : Math.min(w / iw, h / ih);
        dw = iw * k;
        dh = ih * k;
      }
      // A big photo goes at about the size it shows, as on the layer (fitted), not at its full size.
      // A drawing (SVG) is drawn at that size too: sent as it is, it would arrive at its own, often smaller.
      const image = el instanceof HTMLImageElement ? fitted(el, dw * this.scale(false), isDrawing(el)) : el;
      if (!(image instanceof HTMLImageElement || image instanceof HTMLCanvasElement || image instanceof HTMLVideoElement)) return;
      if (!live && !this.renderer.takes(image)) return;
      list.push({
        paint: p,
        source: image,
        rect: [b.x - dw / 2, b.y - dh / 2, dw, dh],
        clip: [b.x - b.w, b.y - b.h, w, h],
        radius: Math.min(p.radius, b.w, b.h),
        alpha: p.alpha * p.level,
        fresh,
      });
    });
    return list;
  }

  /** Whether a picture painted after paint i overlaps it. */
  private overlapped(i: number): boolean {
    const a = this.paints[i]?.body;
    if (!a) return false;
    for (let j = i + 1; j < this.paints.length; j++) {
      const p = this.paints[j];
      const b = p?.body;
      if (!p || !b || p.level < 0.01 || b.w <= 0.5 || b.h <= 0.5) continue;
      if (Math.abs(a.x - b.x) < a.w + b.w && Math.abs(a.y - b.y) < a.h + b.h) return true;
    }
    return false;
  }

  /** Whether a live picture has something new to send this frame (see paintLayer). */
  private sendsNow(p: Paint): boolean {
    if (!isLive(p.el)) return false;
    const el = p.el;
    if (el instanceof HTMLVideoElement && 'requestVideoFrameCallback' in el) {
      if (!p.watching) {
        p.watching = true;
        p.freshFrame = true;
        const seen = (): void => {
          p.freshFrame = true;
          this.wake();
          if (!p.removed && el.isConnected) el.requestVideoFrameCallback(seen);
          else p.watching = false;
        };
        el.requestVideoFrameCallback(seen);
      }
      return Boolean(p.freshFrame);
    }
    return !p.ownRepaint;
  }

  /** The layer rectangles (device pixels) to redraw: where each changed or live picture is and was. Null
   *  when redrawing everything is as cheap (most of the layer changed, or too many pieces). */
  private changedRects(
    parts: string[],
    boxes: ([number, number, number, number] | null)[],
    before: string[],
    scale: number,
    W: number,
    H: number,
    sending: boolean[],
  ): [number, number, number, number][] | null {
    if (before.length !== parts.length) return null;
    const rects: [number, number, number, number][] = [];
    this.paints.forEach((p, i) => {
      if (!sending[i] && !this.repainted.has(p) && parts[i] === before[i]) return;
      const was = this.layerBoxes[i];
      const now = boxes[i];
      // A picture that stayed put (a playing video) is one rectangle, not two.
      const same = was && now && was.every((v, k) => Math.abs(v - (now[k] as number)) < 0.05);
      for (const box of same ? [now] : [was, now]) {
        if (!box) continue;
        const x = Math.max(0, Math.floor(box[0] * scale));
        const y = Math.max(0, Math.floor(box[1] * scale));
        const r = Math.min(W, Math.ceil((box[0] + box[2]) * scale));
        const b = Math.min(H, Math.ceil((box[1] + box[3]) * scale));
        if (r > x && b > y) rects.push([x, y, r - x, b - y]);
      }
    });
    const area = rects.reduce((a, r) => a + r[2] * r[3], 0);
    if (rects.length > 8 || area > W * H * 0.5) return null;
    return rects;
  }

  /** Draws one painted element on the layer (with its shadow and tray when `full`). */
  private drawPaint(ctx: CanvasRenderingContext2D, p: Paint, scale: number, full: boolean): void {
    const b = p.body;
    if (!b || b.w <= 0.5 || b.h <= 0.5 || p.level < 0.01) return;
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
    if (p.tray && !full) return;
    ctx.save();
    if (p.tray) {
      ctx.globalAlpha = 0.34 * p.level * p.alpha;
      ctx.fillStyle = '#fff';
      outline();
      ctx.fill();
      ctx.restore();
      return;
    }
    ctx.globalAlpha = p.alpha * p.level;
    // A live picture on the GPU is laid over the layer there: here it leaves its shadow and backing.
    const source = this.media.some((m) => m.paint === p) ? null : this.sourceOf(p.el);
    if (p.shadow && full) {
      ctx.save();
      const [sr, sg, sb] = this.theme.shadow;
      ctx.shadowColor = `rgba(${Math.round(sr * 255)},${Math.round(sg * 255)},${Math.round(sb * 255)},0.3)`;
      ctx.shadowBlur = 24 * scale;
      // The shape that casts the shadow is drawn far off the layer and its shadow offset back, so only
      // the shadow lands: a picture that is still empty (or see-through) shows no dark box.
      const away = 100000;
      ctx.shadowOffsetX = -away * scale;
      ctx.shadowOffsetY = 10 * scale;
      ctx.fillStyle = '#000';
      ctx.translate(away, 0);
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

  /**
   * How many device pixels per CSS pixel the glass is drawn at. A very large surface keeps to a pixel
   * budget (the glass is soft, and the page's own text and edges stay sharp), and while frames run long
   * during continuous motion the glass steps its resolution down, then back up when it can, and draws
   * full again at rest. Steps of 0.25, so the canvas isn't reallocated for every small change.
   */
  /**
   * Device pixels per CSS pixel the glass is drawn at. `paced` (the default) includes the sharpness
   * pace() trades for frame rate; the still picture layer leaves it out, so a step doesn't send it again.
   */
  private scale(paced = true): number {
    const dpr = Math.min(Math.max(1, window.devicePixelRatio || 1), this.options.maxScale ?? 2);
    const budget = Math.sqrt(PIXEL_BUDGET / Math.max(1, this.width * this.height));
    const s = Math.min(dpr, Math.max(1, budget)) * (paced ? this.quality : 1);
    return Math.max(0.5, Math.round(s * 4) / 4);
  }

  /** Watches frame times while the glass moves, and trades sharpness for a steady 60fps when needed. */
  private pace(moving: boolean): boolean {
    // Timed from the start of each frame, not from when its drawing ended: a frame that draws a lot (a
    // picture sent to the GPU) followed by one that draws little would otherwise look shorter than the
    // screen's interval, and every normal frame after it too long.
    const now = frameAt || performance.now();
    const gap = now - this.lastFrameAt;
    this.lastFrameAt = now;
    if (!moving) {
      // At rest: one more frame at full sharpness.
      this.slowFrames = this.fastFrames = this.motionFrames = 0;
      this.qualityCap = 1;
      if (this.quality < 1) {
        this.quality = 1;
        return true;
      }
      return false;
    }
    if (gap > 100) return false;
    // The first frames of a motion carry one-off work (a picture fitted and sent to the GPU): they don't count.
    if (++this.motionFrames <= 6) return false;
    // The screen's frame interval, from the quickest frames seen (16.7ms at 60Hz, 8.3ms at 120Hz): a frame
    // a fifth longer than that has missed it (Safari's run at ~20ms, under a fixed 22ms bar). A quicker
    // frame only pulls it part of the way, so one odd short gap doesn't make every later frame look slow.
    this.period = Math.max(6, this.period + (gap - this.period) * (gap < this.period ? 0.1 : 0.002));
    if (gap > this.period * 1.2) {
      this.fastFrames = 0;
      if (++this.slowFrames >= 4 && this.quality > 0.5) {
        // Too slow here: step down, and don't climb back to this level until the motion stops.
        this.qualityCap = Math.min(this.qualityCap, this.quality - 0.25);
        this.quality = Math.max(0.5, this.quality - 0.25);
        this.slowFrames = 0;
      }
    } else {
      // Frames that miss the screen's beat come mixed with ones that keep it (33, 17, 33ms): a frame on
      // time takes back only part of a slow one, so a steady run of misses still adds up.
      this.slowFrames = Math.max(0, this.slowFrames - 0.25);
      if (this.quality < this.qualityCap && ++this.fastFrames >= 90) {
        this.quality = Math.min(this.qualityCap, this.quality + 0.25);
        this.fastFrames = 0;
      }
    }
    return false;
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
      blurInto(c, sharp, blur * scale);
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
          island = { kind, merge, flood: g.flood, dim: num(p.group.getAttribute('data-glass-dim'), 1), drops: [] };
          byGroup.set(p.group, island);
          list.push(island);
        }
        island.drops.push(drop);
      } else {
        const kind = kindAttr && KIND_NAMES.includes(kindAttr) ? kindAttr : 'glass';
        list.push({ kind, merge: 1, dim: num(p.el.getAttribute('data-glass-dim'), 1), drops: [drop] });
      }
    }
    // Glass the app draws itself (draw()).
    const named = new Map<string, Island & { drops: Drop[] }>();
    for (const drawer of this.drawers) {
      let shapes: readonly GlassShape[] | null | undefined;
      try {
        shapes = drawer();
      } catch (err) {
        console.error('[liquidglass] a draw() callback failed', err);
        continue;
      }
      for (const s of shapes ?? []) {
        if (!(s.width > 0 && s.height > 0)) continue;
        const drop: Drop = {
          x: s.x + s.width / 2,
          y: s.y + s.height / 2,
          w: s.width / 2,
          h: s.height / 2,
          r: s.radius ?? Math.min(s.width, s.height) / 2,
          fill: s.fill ?? 0,
          red: s.red ?? 0,
          pale: s.pale ?? false,
          level: s.level ?? 1,
          magnify: s.magnify ?? false,
        };
        const kind = s.kind && KIND_NAMES.includes(s.kind) ? s.kind : 'glass';
        const joined = s.group instanceof HTMLElement ? byGroup.get(s.group) : typeof s.group === 'string' ? named.get(s.group) : undefined;
        if (joined) {
          joined.drops.push(drop);
          continue;
        }
        const island = { kind, merge: s.merge ?? (s.group ? 10 : 1), drops: [drop] };
        if (s.group instanceof HTMLElement) byGroup.set(s.group, island);
        else if (typeof s.group === 'string') named.set(s.group, island);
        list.push(island);
      }
    }
    return list;
  }

  private render(): void {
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
    const islands = this.islands();
    const scale = this.scale();
    const light: [number, number] = [Math.cos(this.lightAngle), Math.sin(this.lightAngle)];
    const glow = this.glowNow(this.options.reducedMotion ?? this.calm?.matches ?? false);
    const damage = this.damage(islands, scale, light, glow, backdrop);
    if (damage === 'none') return;
    const frame: Frame = {
      width: this.width,
      height: this.height,
      scale,
      theme: this.theme,
      clock: this.clock,
      layer: this.layer,
      layerChanged: this.layerChanged,
      layerDirty: this.layerDirty,
      media: this.media,
      islands,
      backdrop,
      light,
      glow,
      damage,
    };
    if (this.renderer.draw(this, this.canvas, frame)) {
      this.drawn = this.pending;
      this.layerChanged = false;
      // Once the canvas holds a frame, what it now draws (pictures, closed menus' labels, already written)
      // can hand over: until then CSS keeps pictures showing as elements and hidden drops out of sight.
      if (!this.host.classList.contains('lg-drawn')) this.host.classList.add('lg-drawn');
    } else this.drawn = null;
  }

  /**
   * What changed since the canvas was last drawn: 'none' (nothing: it is left as it is), a rectangle
   * (only some glass moved, or a picture under it changed: only that is drawn), or null (draw it all).
   * A big surface redrawn whole for a small knob costs the GPU every frame, Safari's most of all.
   */
  private damage(
    islands: readonly Island[],
    scale: number,
    light: readonly [number, number],
    glow: Frame['glow'],
    backdrop: Frame['backdrop'],
  ): readonly [number, number, number, number] | null | 'none' {
    const r = (v: number): number => Math.round(v * 100) / 100;
    // Ripples on filling glass move with the clock, everywhere at once.
    const ripples = islands.some((i) => ((i.flood ?? 0) > 0 && (i.flood ?? 0) < 1) || i.drops.some((d) => (d.fill ?? 0) > 0.001 && (d.fill ?? 0) < 0.999));
    // Whether anything is painted is part of it too: when the last picture goes, the layer goes with it
    // (paintLayer drops it without marking it changed), and the whole surface must be drawn without it.
    const whole = [
      this.width, this.height, scale, light.map(r), glow ? glow.map(r) : 0, ripples ? r(this.clock) : 0,
      backdrop ? [backdrop.offset.map(r), backdrop.viewport, backdrop.blur, backdrop.veil] : 0,
      this.layer ? 1 : 0,
    ].join('|');
    const looks: string[] = [];
    const bounds: ([number, number, number, number] | null)[] = [];
    for (const island of islands) {
      const here = island.drops.filter((d) => d.w > 0.5 && d.h > 0.5);
      looks.push(`${island.kind}|${island.merge}|${r(island.dim ?? 1)}|${r(island.flood ?? 0)}|${island.glyph?.version ?? ''}|${here
        .map((d) => `${r(d.x)},${r(d.y)},${r(d.w)},${r(d.h)},${d.r},${r(d.fill ?? 0)},${r(d.red ?? 0)},${d.pale ? 1 : 0},${r(d.level ?? 1)},${d.magnify ? 1 : 0}`)
        .join(';')}`);
      if (!here.length) {
        bounds.push(null);
        continue;
      }
      // The same box the renderer draws the island in: its drops and how far the glass reaches past them.
      const reach = REACH + island.merge / 4 + 2;
      let [left, top, right, bottom] = [1e9, 1e9, -1e9, -1e9];
      for (const d of here) {
        left = Math.min(left, d.x - d.w);
        right = Math.max(right, d.x + d.w);
        top = Math.min(top, d.y - d.h);
        bottom = Math.max(bottom, d.y + d.h);
      }
      bounds.push([left - reach, top - reach, right - left + reach * 2, bottom - top + reach * 2]);
    }
    this.pending = { whole, theme: this.theme, looks, bounds };
    const was = this.drawn;
    if (!was || was.whole !== whole || was.theme !== this.theme || was.looks.length !== looks.length) return null;
    if (this.layerChanged && !this.layerDirty) return null;
    const rects: [number, number, number, number][] = [];
    looks.forEach((look, i) => {
      if (look === was.looks[i]) return;
      for (const b of [was.bounds[i], bounds[i]]) if (b) rects.push(b);
    });
    if (this.layerChanged && this.layerDirty) {
      // A picture under the glass changed there: what refracts it, a reach around, is drawn again.
      const k = this.layerScale || 1;
      for (const [x, y, w, h] of this.layerDirty) rects.push([x / k - REACH, y / k - REACH, w / k + REACH * 2, h / k + REACH * 2]);
    }
    // A live picture on the GPU showed a new frame: what bends it is drawn again.
    for (const m of this.media) {
      if (!m.fresh) continue;
      const [x, y, w, h] = m.clip;
      rects.push([x - REACH, y - REACH, w + REACH * 2, h + REACH * 2]);
    }
    if (!rects.length) return this.layerChanged ? null : 'none';
    let [x0, y0, x1, y1] = [1e9, 1e9, -1e9, -1e9];
    for (const [x, y, w, h] of rects) {
      x0 = Math.min(x0, x);
      y0 = Math.min(y0, y);
      x1 = Math.max(x1, x + w);
      y1 = Math.max(y1, y + h);
    }
    x0 = Math.max(0, x0);
    y0 = Math.max(0, y0);
    x1 = Math.min(this.width, x1);
    y1 = Math.min(this.height, y1);
    if (x1 <= x0 || y1 <= y0) return 'none';
    // Most of it changed: drawing it whole costs the same.
    if ((x1 - x0) * (y1 - y0) > this.width * this.height * 0.6) return null;
    return [x0, y0, x1 - x0, y1 - y0];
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
// A surface showing the page backdrop shows a different part of it when the page scrolls or resizes. A
// scroll moves only what is inside the element that scrolled: a panel scrolling beside a frosted sidebar
// leaves the sidebar where it is, so it is not drawn again (in Safari each redraw of a big surface costs).
if (typeof window !== 'undefined') {
  const move = (e: Event): void => {
    const by = e.type === 'scroll' ? e.target : null;
    const all = !by || by === document || by === window || by === document.documentElement || by === document.body;
    for (const s of live) if (s.backdropUrl && (all || (by instanceof Node && by.contains(s.host)))) s.wake();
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
