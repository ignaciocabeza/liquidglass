// One WebGL context for the whole page. Browsers allow only a handful of live
// WebGL contexts, so every glass surface draws through this one, offscreen,
// and copies the result into its own 2D canvas.
import { BLUR, COPY, GLASS, GROUND, KINDS, type Kind, MEDIA, MOST, REACH, SHRINK, SOFT_STEP, VERTEX } from './shaders.ts';
import { blurInto } from './blur.ts';

/** A box by its centre and half sizes, in CSS pixels. Half sizes at or below 0 mean "not there". */
export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}
export interface Drop extends Box {
  /** The roundest its corners get. */
  r?: number;
  /** 0 to 1: how far it has filled with the accent colour. */
  fill?: number;
  /** 0 to 1: fills with the danger colour instead. */
  red?: number;
  /** Milkier, to stand out on a busy picture. */
  pale?: boolean;
  /** 0 to 1: how far it has materialized. Glass comes and goes by bending light more or less. Default 1. */
  level?: number;
  /** Enlarges what is under its middle, like a lens (a knob in use). */
  magnify?: boolean;
}
export interface Island {
  kind: Kind;
  drops: readonly Drop[];
  /** How readily its drops run together, in pixels. */
  merge: number;
  /** 0 to 1: how far the whole island, as one shape, has filled with the accent colour. */
  flood?: number;
  /**
   * 0 to 1: how much clear glass may dim the picture under it (default 1). It also fades out with size:
   * full for a button, none past about 180px across, so big glass shows the picture as it is.
   */
  dim?: number;
  /**
   * Text made of glass (kind 'text'): its letters drawn soft (blurred) in white on `canvas`, which
   * covers x, y, w, h (CSS pixels, in the surface); `spread` is how far the blur reaches. Bump
   * `version` when the canvas changes.
   */
  glyph?: { canvas: HTMLCanvasElement; version: number; x: number; y: number; w: number; h: number; spread: number };
}
/** A picture that reaches the GPU itself, at full sharpness: a playing video, a live canvas, or a still picture while it moves. */
export interface Media {
  source: HTMLVideoElement | HTMLCanvasElement | HTMLImageElement;
  /** Where the picture is drawn, x, y, w, h in CSS pixels (bigger than its outline when it covers). */
  rect: readonly [number, number, number, number];
  /** Its outline, x, y, w, h in CSS pixels, and how round its corners are. */
  clip: readonly [number, number, number, number];
  radius: number;
  alpha: number;
  /** It has a new frame to send this time. */
  fresh: boolean;
}
export type RGB = readonly [number, number, number];
export interface Theme {
  ground: readonly [RGB, RGB, RGB];
  accent: RGB;
  danger: RGB;
  thread: RGB;
  shadow: RGB;
  /** How milky the glass is, 0 to 1; below 0 (the default), it follows how light the ground behind it is. */
  milk?: number;
  /** Reduce Transparency: 1 makes the glass nearly solid, in solidColor. */
  solid?: number;
  solidColor?: RGB;
  /** How much clear glass dims bright pictures, 0 to 1 (--lg-clear-dim). Default 1. */
  clearDim?: number;
  /** Increase Contrast: 1 strengthens the rim and draws an edge line in edgeColor. */
  contrast?: number;
  edgeColor?: RGB;
}
export interface Frame {
  width: number;
  height: number;
  /** Device pixels per CSS pixel. */
  scale: number;
  theme: Theme;
  /** Seconds, for the ripples on what is filling. */
  clock: number;
  /** What lies on the ground under the glass, the surface's size in device pixels, premultiplied. */
  layer: HTMLCanvasElement | null;
  /** The layer changed since this surface last drew. */
  layerChanged: boolean;
  /** Only these rectangles of the layer changed (device pixels), or null/undefined for all of it. */
  layerDirty?: readonly (readonly [number, number, number, number])[] | null;
  /** Live pictures laid over the layer on the GPU (the layer leaves them out). */
  media?: readonly Media[];
  /** A picture behind the whole page, seen through this surface: its address, where the surface is on the screen, and the screen's size, in CSS pixels. */
  backdrop?: {
    url: string;
    offset: readonly [number, number];
    viewport: readonly [number, number];
    /** Frosted: how blurred the picture is, in CSS pixels on the screen. */
    blur: number;
    /** A tint over the picture, [r, g, b, alpha]. */
    veil: readonly [number, number, number, number];
  } | null;
  islands: readonly Island[];
  /** Where the light comes from, as a unit vector (x right, y down). */
  light?: readonly [number, number];
  /**
   * Only this part changed since this surface last drew (CSS pixels, x, y, w, h): only it is drawn
   * and copied, the rest of the surface's canvas is kept. Null or missing: all of it.
   */
  damage?: readonly [number, number, number, number] | null;
  /** Light from within after a press: x, y, how far it has spread (CSS pixels), how bright (0 to 1). */
  glow?: readonly [number, number, number, number];
}

/** The light's resting direction: from the top left, as on Apple's glass. */
export const LIGHT: readonly [number, number] = [-0.552, -0.834];

/** A texture and the framebuffer that draws into it. */
interface Target {
  texture: WebGLTexture;
  buffer: WebGLFramebuffer;
}

interface Program {
  program: WebGLProgram;
  at: Uniforms;
}
const NAMES = [
  'backdrop',
  'hasBackdrop',
  'BOFF',
  'BVP',
  'BIMG',
  'BVEIL',
  'V',
  'S',
  'G0',
  'G1',
  'G2',
  'layer',
  'hasLayer',
  'b',
  'm',
  'n',
  'k',
  'kind',
  'clock',
  'flood',
  'LDIR',
  'GLOW',
  'THICK',
  'glyph',
  'GBOX',
  'GSPREAD',
  'ACC',
  'DNG',
  'THR',
  'SHD',
  'MILK',
  'SOLID',
  'SOLIDC',
  'CONTRAST',
  'EDGE',
  'DIM',
  // COPY and MEDIA (live pictures laid over the layer).
  'src',
  'CS',
  'RECT',
  'CLIP',
  'CR',
  'ALPHA',
  // Frost's blurred world (SHRINK, BLUR, and GLASS reading it).
  'DIR',
  'SIGMA',
  'soft',
  'hasSoft',
  'SOFT',
] as const;
type Uniforms = Record<(typeof NAMES)[number], WebGLUniformLocation | null>;

let shared: Renderer | null | undefined;

/**
 * A blurred copy of a backdrop picture, made once: `blur` is in CSS pixels on the screen, so it is turned
 * into the picture's own pixels for how it covers the viewport. The edges are drawn past the canvas so the
 * blur does not fade them.
 */
function frosted(image: HTMLImageElement, blur: number, viewport: readonly [number, number]): HTMLCanvasElement {
  const w = image.naturalWidth;
  const h = image.naturalHeight;
  const cover = Math.max(viewport[0] / w, viewport[1] / h) || 1;
  const px = Math.max(1, blur / cover);
  // Smaller is enough for a blurred picture, and much cheaper to blur.
  const shrink = Math.min(1, 640 / Math.max(w, h));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(w * shrink));
  canvas.height = Math.max(1, Math.round(h * shrink));
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;
  const r = px * shrink;
  // The picture is drawn on a larger canvas, stretched past its edges, then blurred back onto this one:
  // the blur then has picture to take from beyond the edges and does not fade them.
  const edge = Math.ceil(r * 3);
  const sharp = document.createElement('canvas');
  sharp.width = canvas.width + edge * 2;
  sharp.height = canvas.height + edge * 2;
  const s = sharp.getContext('2d');
  if (!s) return canvas;
  s.drawImage(image, 0, 0, sharp.width, sharp.height);
  blurInto(ctx, sharp, r, -edge, -edge);
  return canvas;
}

export class Renderer {
  readonly canvas: HTMLCanvasElement;
  private gl!: WebGLRenderingContext;
  private ground!: Program;
  private glass!: Program;
  private copy!: Program;
  private media!: Program;
  private shrink!: Program;
  private blur!: Program;
  private readonly layers = new Map<object, WebGLTexture>();
  /** Each surface's layer with its live pictures laid over it (see Frame.media), and what it last held. */
  private readonly combined = new Map<object, { texture: WebGLTexture; buffer: WebGLFramebuffer; w: number; h: number; key: string }>();
  /** Each surface's world blurred for frost, drawn small (see soften()): two textures, the blur goes back and forth. */
  private readonly softs = new Map<object, { a: Target; b: Target; w: number; h: number }>();
  /** Each live picture's own texture, and the size it was last sent at. */
  private sources = new WeakMap<HTMLVideoElement | HTMLCanvasElement | HTMLImageElement, { texture: WebGLTexture; w: number; h: number }>();
  /** Live pictures the browser refused (cross-origin without CORS), so the warning shows once each. */
  private refused = new WeakSet<object>();
  /** The size each surface's layer texture was last uploaded at, so a part of it can be replaced. */
  private readonly layerSizes = new Map<object, string>();
  /** A small canvas for uploading part of a layer (WebGL 1 uploads whole sources). */
  private patch: HTMLCanvasElement | null = null;
  /** Text made of glass: each text's soft letters, uploaded once per version. */
  private glyphs = new WeakMap<HTMLCanvasElement, { texture: WebGLTexture; version: number }>();
  private readonly boxes = new Float32Array(MOST * 4);
  private readonly looks = new Float32Array(MOST * 4);
  private readonly restored = new Set<() => void>();
  /** Page backdrops: each picture is uploaded once and shared by every surface. */
  private readonly backdrops = new Map<string, { texture: WebGLTexture | null; width: number; height: number; image: HTMLImageElement }>();
  private readonly loaded = new Set<() => void>();
  /** Surfaces whose painted layer the browser refused, so the warning shows once each. */
  private readonly tainted = new WeakSet<object>();
  private backdropNow: { width: number; height: number } | null = null;
  /** While drawing just a part of a surface: that part, as a WebGL scissor box. */
  private clip: [number, number, number, number] | null = null;
  /** A group held more drops than one island can draw: warned once. */
  private overfull = false;
  /** A tiny copy of each backdrop picture's pixels, for reading its colour on the CPU. */
  private readonly thumbs = new Map<string, { data: Uint8ClampedArray; width: number; height: number } | null>();
  lost = false;

  /** The page's renderer, or null where WebGL is missing (the CSS fallback shows then). */
  static get(): Renderer | null {
    if (shared !== undefined) return shared;
    if (typeof document === 'undefined') return null;
    try {
      shared = new Renderer();
    } catch {
      shared = null;
    }
    return shared;
  }

  private constructor() {
    this.canvas = document.createElement('canvas');
    this.canvas.width = this.canvas.height = 1;
    const gl = this.canvas.getContext('webgl', {
      alpha: false,
      antialias: false,
      depth: false,
      stencil: false,
      premultipliedAlpha: false,
      preserveDrawingBuffer: true,
    });
    if (!gl) throw new Error('liquidglass: no WebGL');
    this.gl = gl;
    this.start();
    this.canvas.addEventListener('webglcontextlost', (e) => {
      e.preventDefault();
      this.lost = true;
    });
    this.canvas.addEventListener('webglcontextrestored', () => {
      this.lost = false;
      this.layers.clear();
      this.layerSizes.clear();
      this.combined.clear();
      this.softs.clear();
      this.sources = new WeakMap();
      this.glyphs = new WeakMap();
      for (const b of this.backdrops.values()) b.texture = null;
      this.start();
      for (const again of this.restored) again();
    });
  }

  /** Runs `ready` when a backdrop picture has loaded, so surfaces can draw it. Returns an unsubscribe. */
  onBackdrop(ready: () => void): () => void {
    this.loaded.add(ready);
    return () => this.loaded.delete(ready);
  }

  /** The texture for a backdrop picture (blurred by `blur` CSS pixels on screen), loading it the first time (null until loaded). */
  private backdrop(url: string, blur: number, viewport: readonly [number, number]): { texture: WebGLTexture; width: number; height: number } | null {
    const key = `${url}|${blur}`;
    let b = this.backdrops.get(key);
    if (!b) {
      const plain = blur > 0 ? this.backdrops.get(`${url}|0`) : undefined;
      const image = plain?.image ?? new Image();
      b = { texture: null, width: 0, height: 0, image };
      this.backdrops.set(key, b);
      if (!plain) {
        // Only a picture from another site needs CORS. Asked for that way, a same-site picture would be
        // downloaded again instead of sharing the page's own download (its CSS background).
        try {
          if (new URL(url, location.href).origin !== location.origin) image.crossOrigin = 'anonymous';
        } catch {
          image.crossOrigin = 'anonymous';
        }
        image.decoding = 'async';
        image.addEventListener('load', () => {
          for (const ready of this.loaded) ready();
        });
        image.src = url;
        if (blur > 0) this.backdrops.set(`${url}|0`, { texture: null, width: 0, height: 0, image });
      }
    }
    if (!b.image.complete || !b.image.naturalWidth) return null;
    if (!b.texture) {
      const { gl } = this;
      const source = blur > 0 ? frosted(b.image, blur, viewport) : b.image;
      b.texture = this.texture();
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
      b.width = b.image.naturalWidth;
      b.height = b.image.naturalHeight;
    }
    return { texture: b.texture, width: b.width, height: b.height };
  }

  /**
   * The colour of a backdrop picture at a point on the screen (it covers the viewport, as drawn), 0 to 1,
   * or null until it has loaded. Read from a small copy, so it is the picture's colour there, roughly.
   */
  backdropColor(url: string, x: number, y: number, viewport: readonly [number, number]): RGB | null {
    let thumb = this.thumbs.get(url);
    if (thumb === undefined) {
      const image = this.backdrops.get(`${url}|0`)?.image ?? [...this.backdrops.entries()].find(([k]) => k.startsWith(`${url}|`))?.[1].image;
      if (!image?.complete || !image.naturalWidth) return null;
      const c = document.createElement('canvas');
      c.width = c.height = 48;
      const ctx = c.getContext('2d', { willReadFrequently: true });
      try {
        ctx?.drawImage(image, 0, 0, 48, 48);
        thumb = ctx ? { data: ctx.getImageData(0, 0, 48, 48).data, width: image.naturalWidth, height: image.naturalHeight } : null;
      } catch {
        thumb = null;
      }
      this.thumbs.set(url, thumb);
    }
    if (!thumb) return null;
    const [vw, vh] = viewport;
    const k = Math.max(vw / thumb.width, vh / thumb.height);
    const ix = Math.min(47, Math.max(0, Math.floor((((x - vw / 2) / k + thumb.width / 2) / thumb.width) * 48)));
    const iy = Math.min(47, Math.max(0, Math.floor((((y - vh / 2) / k + thumb.height / 2) / thumb.height) * 48)));
    const i = (iy * 48 + ix) * 4;
    return [(thumb.data[i] ?? 0) / 255, (thumb.data[i + 1] ?? 0) / 255, (thumb.data[i + 2] ?? 0) / 255];
  }

  /** True once a backdrop picture can be drawn (asking starts loading it). */
  backdropReady(url: string, blur: number, viewport: readonly [number, number]): boolean {
    return !this.lost && this.backdrop(url, blur, viewport) !== null;
  }

  /** Runs `again` when a lost context comes back, so surfaces can draw afresh. Returns an unsubscribe. */
  onRestore(again: () => void): () => void {
    this.restored.add(again);
    return () => this.restored.delete(again);
  }

  private start(): void {
    const { gl } = this;
    this.ground = this.build(GROUND);
    this.glass = this.build(GLASS);
    this.copy = this.build(COPY);
    this.media = this.build(MEDIA);
    this.shrink = this.build(SHRINK);
    this.blur = this.build(BLUR);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  }

  private build(fragment: string): Program {
    const { gl } = this;
    const program = gl.createProgram();
    if (!program) throw new Error('liquidglass: no program');
    for (const [type, source] of [
      [gl.VERTEX_SHADER, VERTEX],
      [gl.FRAGMENT_SHADER, fragment],
    ] as const) {
      const shader = gl.createShader(type);
      if (!shader) throw new Error('liquidglass: no shader');
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      gl.attachShader(program, shader);
    }
    gl.bindAttribLocation(program, 0, 'a');
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      throw new Error(`liquidglass: the glass did not compile: ${gl.getProgramInfoLog(program)}`);
    }
    return { program, at: Object.fromEntries(NAMES.map((n) => [n, gl.getUniformLocation(program, n)])) as Uniforms };
  }

  private texture(): WebGLTexture {
    const { gl } = this;
    const t = gl.createTexture();
    if (!t) throw new Error('liquidglass: no texture');
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([0, 0, 0, 0]));
    for (const side of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, side, gl.CLAMP_TO_EDGE);
    for (const side of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, side, gl.LINEAR);
    return t;
  }

  /** Forgets what a surface left behind on the GPU. */
  release(owner: object): void {
    const t = this.layers.get(owner);
    if (t && !this.lost) this.gl.deleteTexture(t);
    this.layers.delete(owner);
    this.layerSizes.delete(owner);
    const c = this.combined.get(owner);
    if (c && !this.lost) {
      this.gl.deleteTexture(c.texture);
      this.gl.deleteFramebuffer(c.buffer);
    }
    this.combined.delete(owner);
    const f = this.softs.get(owner);
    if (f && !this.lost) for (const t of [f.a, f.b]) this.dropTarget(t);
    this.softs.delete(owner);
  }

  /** A texture to draw into, w x h, or null where the GPU refuses one. */
  private target(w: number, h: number): Target | null {
    const { gl } = this;
    const texture = this.texture();
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    const buffer = gl.createFramebuffer();
    if (!buffer) {
      gl.deleteTexture(texture);
      return null;
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, buffer);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);
    const ok = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE;
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    if (ok) return { texture, buffer };
    this.dropTarget({ texture, buffer });
    return null;
  }

  private dropTarget(t: Target): void {
    this.gl.deleteTexture(t.texture);
    this.gl.deleteFramebuffer(t.buffer);
  }

  /**
   * Frost's view of the world: the ground, the backdrop and every picture, drawn small (one texel for
   * SOFT_STEP CSS pixels, each averaging its square) and blurred, on texture unit 3. Frost reads this instead
   * of the sharp world, so fine detail under it (a page of text) can't show through as shifted copies.
   * Leaves the default framebuffer bound and unit 0 active. Null where the GPU won't draw into a texture.
   */
  private soften(owner: object, frame: Frame): { w: number; h: number } | null {
    const { gl } = this;
    const w = Math.max(1, Math.ceil(frame.width / SOFT_STEP));
    const h = Math.max(1, Math.ceil(frame.height / SOFT_STEP));
    let f = this.softs.get(owner);
    if (!f || f.w !== w || f.h !== h) {
      if (f) for (const t of [f.a, f.b]) this.dropTarget(t);
      this.softs.delete(owner);
      gl.activeTexture(gl.TEXTURE3);
      const a = this.target(w, h);
      const b = a && this.target(w, h);
      gl.activeTexture(gl.TEXTURE0);
      if (!a || !b) {
        if (a) this.dropTarget(a);
        return null;
      }
      f = { a, b, w, h };
      this.softs.set(owner, f);
    }
    gl.disable(gl.SCISSOR_TEST);
    gl.disable(gl.BLEND);
    gl.viewport(0, 0, w, h);
    // The world, small: it reads the ground (unit 0) and the backdrop (unit 1) as the glass does.
    gl.bindFramebuffer(gl.FRAMEBUFFER, f.a.buffer);
    this.world(this.shrink, frame);
    gl.uniform1f(this.shrink.at.S, 1 / SOFT_STEP);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    // Blurred across, then down: about 10 CSS pixels of deviation.
    // biome-ignore lint/correctness/useHookAtTopLevel: a WebGL call, not a React hook
    gl.useProgram(this.blur.program);
    const { at } = this.blur;
    gl.uniform1i(at.src, 3);
    gl.uniform2f(at.CS, w, h);
    gl.uniform1f(at.SIGMA, 10 / SOFT_STEP);
    gl.activeTexture(gl.TEXTURE3);
    for (const [from, to, dir] of [
      [f.a, f.b, [1 / w, 0]],
      [f.b, f.a, [0, 1 / h]],
    ] as const) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, to.buffer);
      gl.bindTexture(gl.TEXTURE_2D, from.texture);
      gl.uniform2f(at.DIR, dir[0], dir[1]);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    gl.bindTexture(gl.TEXTURE_2D, f.a.texture);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    return { w: w * SOFT_STEP, h: h * SOFT_STEP };
  }

  /**
   * Lays a surface's live pictures over its painted layer, at full sharpness, into one texture the
   * glass then bends (each picture reaches the GPU itself, only when it has a new frame). Returns that
   * texture, or null to use the layer as it is. Leaves texture unit 0 bound to what it returns.
   */
  private combine(owner: object, layer: WebGLTexture, layerSent: boolean, frame: Frame, W: number, H: number): WebGLTexture | null {
    const { gl } = this;
    const media = frame.media ?? [];
    if (!media.length || !frame.layer) return null;
    let sent = layerSent;
    for (const m of media) if (this.send(m)) sent = true;
    let c = this.combined.get(owner);
    if (!c || c.w !== W || c.h !== H) {
      if (c) {
        gl.deleteTexture(c.texture);
        gl.deleteFramebuffer(c.buffer);
      }
      const texture = this.texture();
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, W, H, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      const buffer = gl.createFramebuffer();
      if (!buffer) return null;
      gl.bindFramebuffer(gl.FRAMEBUFFER, buffer);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);
      const ok = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE;
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      if (!ok) {
        gl.deleteTexture(texture);
        gl.deleteFramebuffer(buffer);
        return null;
      }
      c = { texture, buffer, w: W, h: H, key: '' };
      this.combined.set(owner, c);
      sent = true;
    }
    const key = media.map((m) => [...m.rect, ...m.clip, m.radius, m.alpha].map((v) => Math.round(v * 100)).join(',')).join(';');
    if (sent || key !== c.key) {
      c.key = key;
      gl.bindFramebuffer(gl.FRAMEBUFFER, c.buffer);
      gl.viewport(0, 0, W, H);
      gl.disable(gl.SCISSOR_TEST);
      // The layer as it is...
      gl.disable(gl.BLEND);
      // biome-ignore lint/correctness/useHookAtTopLevel: a WebGL call, not a React hook
      gl.useProgram(this.copy.program);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, layer);
      gl.uniform1i(this.copy.at.src, 0);
      gl.uniform2f(this.copy.at.CS, W, H);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      // ...and each live picture over it.
      gl.enable(gl.BLEND);
      // biome-ignore lint/correctness/useHookAtTopLevel: a WebGL call, not a React hook
      gl.useProgram(this.media.program);
      const { at } = this.media;
      gl.uniform1i(at.src, 0);
      gl.uniform1f(at.S, frame.scale);
      for (const m of media) {
        const s = this.sources.get(m.source);
        if (!s) continue;
        gl.bindTexture(gl.TEXTURE_2D, s.texture);
        gl.uniform4f(at.RECT, ...m.rect);
        gl.uniform4f(at.CLIP, ...m.clip);
        gl.uniform1f(at.CR, m.radius);
        gl.uniform1f(at.ALPHA, m.alpha);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      }
      gl.disable(gl.BLEND);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    }
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, c.texture);
    return c.texture;
  }

  /**
   * Whether a picture can go to the GPU: it is sent now if it isn't there yet, so one the browser refuses
   * (cross-origin without CORS) is known before it is left off the layer.
   */
  takes(source: Media['source']): boolean {
    if (this.lost || this.refused.has(source)) return false;
    if (this.sources.has(source)) return true;
    this.send({ source, rect: [0, 0, 0, 0], clip: [0, 0, 0, 0], radius: 0, alpha: 1, fresh: true });
    return this.sources.has(source);
  }

  /** Frees the texture of a picture that no longer goes to the GPU (a still picture that came to rest). */
  forget(source: Media['source']): void {
    const s = this.sources.get(source);
    if (!s) return;
    if (!this.lost) this.gl.deleteTexture(s.texture);
    this.sources.delete(source);
  }

  /** Sends a live picture's new frame to its texture. True when it sent one. */
  private send(m: Media): boolean {
    const { gl } = this;
    const el = m.source;
    const [w, h] = el instanceof HTMLVideoElement ? [el.videoWidth, el.videoHeight] : el instanceof HTMLImageElement ? [el.naturalWidth, el.naturalHeight] : [el.width, el.height];
    // A video that has no frame yet (still loading) has nothing to send, nor a picture still loading.
    if (!w || !h || (el instanceof HTMLVideoElement && el.readyState < 2) || (el instanceof HTMLImageElement && !el.complete)) return false;
    let s = this.sources.get(el);
    if (s && !m.fresh && s.w === w && s.h === h) return false;
    if (this.refused.has(el)) return false;
    if (!s) {
      s = { texture: this.texture(), w: 0, h: 0 };
      this.sources.set(el, s);
    }
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, s.texture);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    try {
      if (s.w === w && s.h === h) gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, gl.RGBA, gl.UNSIGNED_BYTE, el);
      else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, el);
      s.w = w;
      s.h = h;
    } catch (err) {
      // A cross-origin video or picture without CORS: WebGL refuses it. The glass is drawn without it.
      this.refused.add(el);
      this.sources.delete(el);
      gl.deleteTexture(s.texture);
      console.warn('[liquidglass] a picture could not be sent to the GPU (cross-origin without CORS?)', err);
      return false;
    }
    return true;
  }

  /** Draws a frame for `owner` and copies it into `target`, which is sized to match. */
  draw(owner: object, target: HTMLCanvasElement, frame: Frame): boolean {
    const { gl } = this;
    if (this.lost || gl.isContextLost()) return false;
    const W = Math.max(1, Math.round(frame.width * frame.scale));
    const H = Math.max(1, Math.round(frame.height * frame.scale));
    if (this.canvas.width < W || this.canvas.height < H) {
      this.canvas.width = Math.max(this.canvas.width, W);
      this.canvas.height = Math.max(this.canvas.height, H);
    }
    const resized = target.width !== W || target.height !== H;
    if (resized) {
      target.width = W;
      target.height = H;
    }
    gl.viewport(0, 0, W, H);
    // Drawing just a part: the damaged rectangle in device pixels, measured from the top (a canvas that
    // was just resized has nothing to keep, so it is drawn whole).
    const d = resized ? null : frame.damage;
    const x0 = d ? Math.max(0, Math.floor(d[0] * frame.scale)) : 0;
    const y0 = d ? Math.max(0, Math.floor(d[1] * frame.scale)) : 0;
    const x1 = d ? Math.min(W, Math.ceil((d[0] + d[2]) * frame.scale)) : W;
    const y1 = d ? Math.min(H, Math.ceil((d[1] + d[3]) * frame.scale)) : H;
    if (x1 <= x0 || y1 <= y0) return true;
    const clip: [number, number, number, number] | null = d ? [x0, H - y1, x1 - x0, y1 - y0] : null;

    let layer = this.layers.get(owner);
    const fresh = !layer;
    if (!layer) {
      layer = this.texture();
      this.layers.set(owner, layer);
    }
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, layer);
    const layerSent = Boolean(frame.layer && (frame.layerChanged || fresh) && frame.layer.width && frame.layer.height);
    if (frame.layer && layerSent) {
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
      try {
        const size = `${frame.layer.width}x${frame.layer.height}`;
        if (!fresh && frame.layerDirty?.length && this.layerSizes.get(owner) === size) {
          // Only part of it changed (a playing video): upload just those rectangles.
          this.patch ??= document.createElement('canvas');
          const pc = this.patch.getContext('2d');
          for (const [x, y, w, h] of frame.layerDirty) {
            if (w <= 0 || h <= 0 || !pc) continue;
            if (this.patch.width !== w || this.patch.height !== h) {
              this.patch.width = w;
              this.patch.height = h;
            } else pc.clearRect(0, 0, w, h);
            pc.drawImage(frame.layer, x, y, w, h, 0, 0, w, h);
            gl.texSubImage2D(gl.TEXTURE_2D, 0, x, y, gl.RGBA, gl.UNSIGNED_BYTE, this.patch);
          }
        } else {
          gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, frame.layer);
          this.layerSizes.set(owner, size);
        }
      } catch (err) {
        // A cross-origin picture without CORS taints the layer and WebGL refuses it (SecurityError):
        // draw the glass without its painted content rather than stop.
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([0, 0, 0, 0]));
        if (!this.tainted.has(owner)) {
          this.tainted.add(owner);
          console.warn('[liquidglass] a painted layer could not be uploaded (cross-origin image without CORS?)', err);
        }
      }
    }
    // Live pictures laid over the layer, sharp: the glass then reads that instead of the layer alone.
    const ground = this.combine(owner, layer, layerSent, frame, W, H) ?? layer;
    gl.viewport(0, 0, W, H);

    // The page backdrop, on texture unit 1 (the surface's own layer is on 0).
    const backdrop = frame.backdrop ? this.backdrop(frame.backdrop.url, frame.backdrop.blur, frame.backdrop.viewport) : null;
    // Until its backdrop has loaded the surface draws nothing, so its CSS ground (the same photo) shows, never a gradient.
    if (frame.backdrop && !backdrop) {
      target.getContext('2d')?.clearRect(0, 0, W, H);
      return false;
    }
    this.backdropNow = backdrop;
    if (backdrop) {
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, backdrop.texture);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, ground);
    }

    // Frost reads the world blurred: made first, whole, whenever a frame has frost in it.
    const soft = frame.islands.some((i) => i.kind === 'frost') ? this.soften(owner, frame) : null;
    gl.viewport(0, 0, W, H);

    gl.disable(gl.BLEND);
    this.clip = clip;
    if (this.clip) {
      gl.enable(gl.SCISSOR_TEST);
      gl.scissor(...this.clip);
    } else gl.disable(gl.SCISSOR_TEST);
    this.world(this.ground, frame);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.enable(gl.BLEND);
    gl.enable(gl.SCISSOR_TEST);
    this.world(this.glass, frame);
    const { at } = this.glass;
    const { theme } = frame;
    gl.uniform1f(at.clock, frame.clock);
    gl.uniform1i(at.soft, 3);
    gl.uniform1f(at.hasSoft, soft ? 1 : 0);
    if (soft) gl.uniform2f(at.SOFT, soft.w, soft.h);
    gl.uniform3fv(at.ACC, theme.accent);
    gl.uniform3fv(at.DNG, theme.danger);
    gl.uniform3fv(at.THR, theme.thread);
    gl.uniform3fv(at.SHD, theme.shadow);
    gl.uniform1f(at.MILK, theme.milk ?? -1);
    gl.uniform1f(at.SOLID, theme.solid ?? 0);
    gl.uniform3fv(at.SOLIDC, theme.solidColor ?? [1, 1, 1]);
    gl.uniform1f(at.CONTRAST, theme.contrast ?? 0);
    gl.uniform3fv(at.EDGE, theme.edgeColor ?? [0.06, 0.12, 0.17]);
    const [lx, ly] = frame.light ?? LIGHT;
    gl.uniform2f(at.LDIR, lx, ly);
    const [gx, gy, gr, gs] = frame.glow ?? [0, 0, 1, 0];
    gl.uniform4f(at.GLOW, gx, gy, Math.max(1, gr), gs);
    for (const island of frame.islands) this.island(island, frame);
    gl.disable(gl.SCISSOR_TEST);

    const ctx = target.getContext('2d');
    this.clip = null;
    if (!ctx) return false;
    ctx.globalCompositeOperation = 'copy';
    if (d) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(x0, y0, x1 - x0, y1 - y0);
      ctx.clip();
      ctx.drawImage(this.canvas, x0, this.canvas.height - H + y0, x1 - x0, y1 - y0, x0, y0, x1 - x0, y1 - y0);
      ctx.restore();
    } else ctx.drawImage(this.canvas, 0, this.canvas.height - H, W, H, 0, 0, W, H);
    ctx.globalCompositeOperation = 'source-over';
    return true;
  }

  private world({ program, at }: Program, frame: Frame): void {
    const { gl } = this;
    // biome-ignore lint/correctness/useHookAtTopLevel: a WebGL call, not a React hook
    gl.useProgram(program);
    gl.uniform2f(at.V, frame.width, frame.height);
    gl.uniform1f(at.S, frame.scale);
    const [a, b, c] = frame.theme.ground;
    gl.uniform3fv(at.G0, a);
    gl.uniform3fv(at.G1, b);
    gl.uniform3fv(at.G2, c);
    gl.uniform1i(at.layer, 0);
    gl.uniform1f(at.hasLayer, frame.layer ? 1 : 0);
    const shown = this.backdropNow;
    gl.uniform1i(at.backdrop, 1);
    gl.uniform1f(at.hasBackdrop, shown && frame.backdrop ? 1 : 0);
    if (shown && frame.backdrop) {
      gl.uniform2f(at.BOFF, frame.backdrop.offset[0], frame.backdrop.offset[1]);
      gl.uniform2f(at.BVP, frame.backdrop.viewport[0], frame.backdrop.viewport[1]);
      gl.uniform2f(at.BIMG, shown.width, shown.height);
      gl.uniform4fv(at.BVEIL, frame.backdrop.veil);
    }
  }

  private island({ kind, drops, merge, flood = 0, glyph, dim = 1 }: Island, frame: Frame): void {
    const { gl, boxes, looks } = this;
    const { at } = this.glass;
    const { scale, height } = frame;
    const shown = drops.filter((d) => d.w > 0.5 && d.h > 0.5);
    if (shown.length > MOST && !this.overfull) {
      this.overfull = true;
      console.warn(`[liquidglass] a group has ${shown.length} drops; only ${MOST} are drawn. Split it into smaller groups.`);
    }
    const here = shown.length > MOST ? shown.slice(0, MOST) : shown;
    if (!here.length) return;
    if (kind === 'text') {
      if (!glyph) return;
      let g = this.glyphs.get(glyph.canvas);
      gl.activeTexture(gl.TEXTURE2);
      if (!g || g.version !== glyph.version) {
        const texture = g?.texture ?? this.texture();
        gl.bindTexture(gl.TEXTURE_2D, texture);
        gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, glyph.canvas);
        g = { texture, version: glyph.version };
        this.glyphs.set(glyph.canvas, g);
      } else gl.bindTexture(gl.TEXTURE_2D, g.texture);
      gl.activeTexture(gl.TEXTURE0);
      gl.uniform1i(at.glyph, 2);
      gl.uniform4f(at.GBOX, glyph.x, glyph.y, glyph.w, glyph.h);
      gl.uniform1f(at.GSPREAD, glyph.spread);
    }
    let [left, top, right, bottom] = [1e9, 1e9, -1e9, -1e9];
    let thick = 0;
    let across = 0;
    here.forEach((d, i) => {
      boxes.set([d.x, d.y, d.w, d.h], i * 4);
      looks.set([d.fill ?? 0, (d.magnify ? 2 : 0) + (d.red ?? 0), d.r ?? 31, (d.pale ? 2 : 0) + Math.min(1, Math.max(0, d.level ?? 1))], i * 4);
      thick = Math.max(thick, Math.min(d.w, d.h));
      across = Math.max(across, 2 * Math.sqrt(d.w * d.h));
      left = Math.min(left, d.x - d.w);
      right = Math.max(right, d.x + d.w);
      top = Math.min(top, d.y - d.h);
      bottom = Math.max(bottom, d.y + d.h);
    });
    // Where drops run together they bulge, by up to a quarter of the merge.
    const reach = REACH + merge / 4;
    const x = Math.max(0, Math.floor((left - reach) * scale));
    const y = Math.max(0, Math.floor((height - bottom - reach) * scale));
    const w = Math.ceil((right - left + reach * 2) * scale) + 1;
    const h = Math.ceil((bottom - top + reach * 2) * scale) + 1;
    if (w <= 0 || h <= 0) return;
    if (this.clip) {
      // Drawing just a part: an island outside it is left as it was.
      const [cx, cy, cw, ch] = this.clip;
      const ix = Math.max(x, cx);
      const iy = Math.max(y, cy);
      const iw = Math.min(x + w, cx + cw) - ix;
      const ih = Math.min(y + h, cy + ch) - iy;
      if (iw <= 0 || ih <= 0) return;
      gl.scissor(ix, iy, iw, ih);
    } else gl.scissor(x, y, w, h);
    gl.uniform4fv(at.b, boxes);
    gl.uniform4fv(at.m, looks);
    gl.uniform1f(at.n, here.length);
    gl.uniform1f(at.k, Math.max(1, merge));
    gl.uniform1f(at.kind, KINDS[kind]);
    // Big glass (a menu, a sidebar: half its short side past ~24px) reads as a thicker material.
    gl.uniform1f(at.THICK, Math.min(1, Math.max(0, (thick - 24) / 70)));
    // Clear glass dims bright pictures so a small control's symbol stays legible; big glass doesn't.
    const small = 1 - Math.min(1, Math.max(0, (across - 90) / 90));
    gl.uniform1f(at.DIM, Math.min(1, Math.max(0, dim)) * small * (frame.theme.clearDim ?? 1));
    gl.uniform3f(at.flood, flood, top - merge / 4, bottom + merge / 4);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
}
