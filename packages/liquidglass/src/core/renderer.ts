// One WebGL context for the whole page. Browsers allow only a handful of live
// WebGL contexts, so every glass surface draws through this one, offscreen,
// and copies the result into its own 2D canvas.
import { GLASS, GROUND, KINDS, type Kind, MOST, REACH, VERTEX } from './shaders.ts';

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
   * Text made of glass (kind 'text'): its letters drawn soft (blurred) in white on `canvas`, which
   * covers x, y, w, h (CSS pixels, in the surface); `spread` is how far the blur reaches. Bump
   * `version` when the canvas changes.
   */
  glyph?: { canvas: HTMLCanvasElement; version: number; x: number; y: number; w: number; h: number; spread: number };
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
  /** Light from within after a press: x, y, how far it has spread (CSS pixels), how bright (0 to 1). */
  glow?: readonly [number, number, number, number];
}

/** The light's resting direction: from the top left, as on Apple's glass. */
export const LIGHT: readonly [number, number] = [-0.552, -0.834];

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
  const edge = r * 2;
  if ('filter' in ctx) ctx.filter = `blur(${r.toFixed(1)}px)`;
  ctx.drawImage(image, -edge, -edge, canvas.width + edge * 2, canvas.height + edge * 2);
  return canvas;
}

export class Renderer {
  readonly canvas: HTMLCanvasElement;
  private gl!: WebGLRenderingContext;
  private ground!: Program;
  private glass!: Program;
  private readonly layers = new Map<object, WebGLTexture>();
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
    if (target.width !== W || target.height !== H) {
      target.width = W;
      target.height = H;
    }
    gl.viewport(0, 0, W, H);

    let layer = this.layers.get(owner);
    const fresh = !layer;
    if (!layer) {
      layer = this.texture();
      this.layers.set(owner, layer);
    }
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, layer);
    if (frame.layer && (frame.layerChanged || fresh) && frame.layer.width && frame.layer.height) {
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
      try {
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, frame.layer);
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
      gl.bindTexture(gl.TEXTURE_2D, layer);
    }

    gl.disable(gl.BLEND);
    gl.disable(gl.SCISSOR_TEST);
    this.world(this.ground, frame);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.enable(gl.BLEND);
    gl.enable(gl.SCISSOR_TEST);
    this.world(this.glass, frame);
    const { at } = this.glass;
    const { theme } = frame;
    gl.uniform1f(at.clock, frame.clock);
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
    if (!ctx) return false;
    ctx.globalCompositeOperation = 'copy';
    ctx.drawImage(this.canvas, 0, this.canvas.height - H, W, H, 0, 0, W, H);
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

  private island({ kind, drops, merge, flood = 0, glyph }: Island, frame: Frame): void {
    const { gl, boxes, looks } = this;
    const { at } = this.glass;
    const { scale, height } = frame;
    const here = drops.filter((d) => d.w > 0.5 && d.h > 0.5).slice(0, MOST);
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
    here.forEach((d, i) => {
      boxes.set([d.x, d.y, d.w, d.h], i * 4);
      looks.set([d.fill ?? 0, (d.magnify ? 2 : 0) + (d.red ?? 0), d.r ?? 31, (d.pale ? 2 : 0) + Math.min(1, Math.max(0, d.level ?? 1))], i * 4);
      thick = Math.max(thick, Math.min(d.w, d.h));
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
    gl.scissor(x, y, w, h);
    gl.uniform4fv(at.b, boxes);
    gl.uniform4fv(at.m, looks);
    gl.uniform1f(at.n, here.length);
    gl.uniform1f(at.k, Math.max(1, merge));
    gl.uniform1f(at.kind, KINDS[kind]);
    // Big glass (a menu, a sidebar: half its short side past ~24px) reads as a thicker material.
    gl.uniform1f(at.THICK, Math.min(1, Math.max(0, (thick - 24) / 70)));
    gl.uniform3f(at.flood, flood, top - merge / 4, bottom + merge / 4);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
}
