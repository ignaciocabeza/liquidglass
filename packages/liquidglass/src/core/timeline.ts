// The clip strip from the video editor: clips painted on the ground, a lens of
// glass for the playhead that magnifies what it passes over, and grips to trim
// the clip under the playhead. Builds its own DOM inside `el`.

export interface TimelineClip {
  id: string | number;
  /** Seconds it plays for. */
  length: number;
  /** The longest it can be trimmed out to. Defaults to the longest it has been (its first length). */
  max?: number;
  /** The shortest it can be trimmed to. Default 0.5. */
  min?: number;
  color?: string;
  /** A picture to fill it with (a URL), painted under the glass. */
  thumb?: string;
  label?: string;
}
export interface TimelineOptions {
  clips: readonly TimelineClip[];
  /** Seconds, where the playhead stands. */
  time: number;
  /** Lets the ends of the clip under the playhead be dragged. Default true. */
  trim?: boolean;
  onSeek?: (time: number) => void;
  onTrim?: (index: number, length: number, edge: 'from' | 'to') => void;
  /** Accessible name for the playhead. */
  label?: string;
}

const COLORS = ['#5f93b5', '#7aa7c4', '#4f86ab', '#8db4cd', '#6a9cbd'];
const PAD = 14;
const fmt = (s: number): string => `${s.toFixed(1)} s`;
const clamp = (v: number, lo: number, hi: number): number => Math.min(hi, Math.max(lo, v));

interface Held {
  index: number;
  edge: 'from' | 'to';
  x0: number;
  length0: number;
  total: number;
  starts: number[];
}

export class Timeline {
  private readonly el: HTMLElement;
  private opts: TimelineOptions;
  private readonly clipsBox: HTMLDivElement;
  private readonly seek: HTMLInputElement;
  private readonly head: HTMLSpanElement;
  private readonly tag: HTMLSpanElement;
  private readonly grips: [HTMLButtonElement, HTMLButtonElement];
  private clipEls: HTMLElement[] = [];
  private held: Held | null = null;
  private lengths: number[] = [];
  private readonly ro: ResizeObserver;
  private readonly off: (() => void)[] = [];
  /** The longest each clip has been, by id: how far a clip without `max` can be trimmed back out. */
  private readonly longest = new Map<string | number, number>();

  constructor(el: HTMLElement, opts: TimelineOptions) {
    this.el = el;
    this.opts = opts;
    this.remember(opts.clips);
    el.classList.add('lg-timeline');
    el.setAttribute('role', 'group');
    el.setAttribute('aria-label', el.getAttribute('aria-label') ?? 'Timeline');
    el.replaceChildren();
    this.clipsBox = document.createElement('div');
    this.clipsBox.className = 'lg-clips';
    this.tag = document.createElement('span');
    this.tag.className = 'lg-tag lg-timeline-tag';
    this.seek = document.createElement('input');
    this.seek.type = 'range';
    this.seek.className = 'lg-seek';
    this.seek.step = '0.01';
    this.seek.min = '0';
    this.head = document.createElement('span');
    this.head.className = 'lg-playhead';
    this.head.setAttribute('data-glass', 'lens');
    this.head.setAttribute('data-glass-spring', 'stiff');
    this.head.setAttribute('data-glass-radius', '9');
    const grip = (edge: 'from' | 'to'): HTMLButtonElement => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'lg-grip';
      b.dataset.edge = edge;
      b.setAttribute('aria-label', edge === 'from' ? 'Trim the start of this clip' : 'Trim the end of this clip');
      b.append(document.createElement('i'));
      return b;
    };
    this.grips = [grip('from'), grip('to')];
    el.append(this.clipsBox, this.tag, this.seek, this.head, ...this.grips);

    const listen = <K extends keyof HTMLElementEventMap>(t: HTMLElement, type: K, fn: (e: HTMLElementEventMap[K]) => void): void => {
      t.addEventListener(type, fn);
      this.off.push(() => t.removeEventListener(type, fn));
    };
    listen(this.seek, 'input', () => this.seekTo(Number(this.seek.value)));
    listen(this.seek, 'pointerdown', () => el.toggleAttribute('data-scrubbing', true));
    for (const type of ['pointerup', 'pointercancel'] as const) {
      listen(this.seek, type, () => el.removeAttribute('data-scrubbing'));
    }
    for (const g of this.grips) {
      listen(g, 'pointerdown', (e) => this.grab(e, g));
      listen(g, 'pointermove', (e) => this.drag(e));
      listen(g, 'pointerup', () => this.letGo());
      listen(g, 'pointercancel', () => this.letGo());
      listen(g, 'keydown', (e) => this.nudge(e, g));
    }
    this.ro = new ResizeObserver(() => this.render());
    this.ro.observe(el);
    this.render();
  }

  update(opts: Partial<TimelineOptions>): void {
    if (opts.clips) this.remember(opts.clips);
    this.opts = { ...this.opts, ...opts };
    if (!this.held) this.render();
  }

  private remember(clips: readonly TimelineClip[]): void {
    for (const c of clips) this.longest.set(c.id, Math.max(this.longest.get(c.id) ?? 0, c.length));
  }
  /** The longest `clip` can be trimmed out to: its `max`, or else the longest it has been. */
  private ceiling(clip: TimelineClip): number {
    return clip.max ?? this.longest.get(clip.id) ?? clip.length;
  }

  destroy(): void {
    this.ro.disconnect();
    for (const off of this.off) off();
    this.el.replaceChildren();
  }

  private get total(): number {
    return this.lengthsNow().reduce((a, b) => a + b, 0);
  }
  private lengthsNow(): number[] {
    return this.held ? this.lengths : this.opts.clips.map((c) => c.length);
  }
  /** The clip under the playhead. */
  private current(): number {
    if (this.held) return this.held.index;
    let at = 0;
    const lengths = this.lengthsNow();
    for (let i = 0; i < lengths.length; i++) {
      at += lengths[i] as number;
      if (this.opts.time < at - 1e-6) return i;
    }
    return Math.max(0, lengths.length - 1);
  }

  private render(): void {
    const { clips } = this.opts;
    const width = this.el.clientWidth - PAD * 2;
    if (width <= 0) return;
    const lengths = this.lengthsNow();
    const total = this.held?.total ?? lengths.reduce((a, b) => a + b, 0);
    const x = (t: number): number => PAD + (total ? (t / total) * width : 0);
    const now = this.current();

    while (this.clipEls.length > clips.length) this.clipEls.pop()?.remove();
    let start = 0;
    clips.forEach((clip, i) => {
      let el = this.clipEls[i];
      const kind = clip.thumb ? 'IMG' : 'DIV';
      if (!el || el.tagName !== kind) {
        const next = document.createElement(kind.toLowerCase()) as HTMLElement;
        next.className = 'lg-clip';
        next.setAttribute('data-glass-paint', '');
        next.setAttribute('data-glass-shadow', 'none');
        if (el) el.replaceWith(next);
        else this.clipsBox.append(next);
        this.clipEls[i] = next;
        el = next;
      }
      if (el instanceof HTMLImageElement && el.getAttribute('src') !== clip.thumb) {
        el.src = clip.thumb as string;
        el.alt = '';
      }
      const length = lengths[i] ?? clip.length;
      let from = start;
      let to = start + length;
      if (this.held) {
        const s0 = this.held.starts[i] as number;
        const original = this.opts.clips[i]?.length ?? length;
        from = s0;
        to = s0 + original;
        if (i === this.held.index) {
          if (this.held.edge === 'from') from = to - length;
          else to = from + length;
        }
      }
      start += length;
      const left = x(from) + (i ? 2 : 0);
      const w = Math.max(2, x(to) - left);
      const s = el.style;
      s.left = `${left.toFixed(2)}px`;
      s.width = `${w.toFixed(2)}px`;
      s.background = clip.color ?? COLORS[i % COLORS.length] ?? '#5f93b5';
      s.opacity = i === now ? '1' : '0.5';
      el.setAttribute('data-glass-spring', this.held ? 'none' : 'soft');
      el.title = clip.label ?? '';
    });

    const t = clamp(this.opts.time, 0, Math.max(0, total - 0.01));
    this.seek.max = String(total || 1);
    if (!this.held) this.seek.value = String(t);
    this.seek.setAttribute('aria-label', this.opts.label ?? 'Playhead');
    this.seek.setAttribute('aria-valuetext', `${t.toFixed(1)} of ${total.toFixed(1)} seconds`);
    const headAt = this.held ? -100 : x(t);
    this.head.style.left = `${headAt}px`;
    this.head.toggleAttribute('data-glass-hidden', Boolean(this.held) || !clips.length);

    const el = this.clipEls[now];
    const trim = this.opts.trim !== false && clips.length > 0 && el;
    for (const g of this.grips) g.hidden = !trim;
    if (el && trim) {
      const left = parseFloat(el.style.left);
      const w = parseFloat(el.style.width);
      this.grips[0].style.left = `${left}px`;
      this.grips[1].style.left = `${left + w - 28}px`;
      this.tag.hidden = w < 110;
      this.tag.textContent = fmt(lengths[now] ?? 0);
      const headX = x(t);
      this.tag.style.left = `${headX < left + w / 2 ? left + w - 84 : left + 34}px`;
    } else this.tag.hidden = true;
  }

  private seekTo(time: number): void {
    this.opts = { ...this.opts, time };
    this.render();
    this.opts.onSeek?.(time);
    this.el.dispatchEvent(new CustomEvent('lg-seek', { detail: { time }, bubbles: true }));
  }

  private grab(e: PointerEvent, g: HTMLButtonElement): void {
    if (e.button) return;
    g.setPointerCapture(e.pointerId);
    const lengths = this.opts.clips.map((c) => c.length);
    const index = this.current();
    let at = 0;
    const starts = lengths.map((l) => {
      const s = at;
      at += l;
      return s;
    });
    this.lengths = lengths;
    this.held = {
      index,
      edge: g.dataset.edge as 'from' | 'to',
      x0: e.clientX,
      length0: lengths[index] as number,
      total: at,
      starts,
    };
    this.el.toggleAttribute('data-trimming', true);
    this.render();
  }
  private drag(e: PointerEvent): void {
    const h = this.held;
    if (!h) return;
    const width = this.el.clientWidth - PAD * 2;
    const clip = this.opts.clips[h.index];
    if (!clip) return;
    const d = ((e.clientX - h.x0) / width) * h.total * (h.edge === 'from' ? -1 : 1);
    this.lengths[h.index] = clamp(h.length0 + d, clip.min ?? 0.5, this.ceiling(clip));
    this.render();
  }
  private letGo(): void {
    const h = this.held;
    if (!h) return;
    const length = this.lengths[h.index] as number;
    const before = this.lengths.slice(0, h.index).reduce((a, b) => a + b, 0);
    this.held = null;
    this.el.removeAttribute('data-trimming');
    // The playhead lands on the edge that moved.
    const time = h.edge === 'from' ? before + 0.05 : before + length - 0.05;
    this.opts = {
      ...this.opts,
      time,
      clips: this.opts.clips.map((c, i) => (i === h.index ? { ...c, length } : c)),
    };
    this.render();
    this.opts.onTrim?.(h.index, length, h.edge);
    this.el.dispatchEvent(new CustomEvent('lg-trim', { detail: { index: h.index, length, edge: h.edge }, bubbles: true }));
    this.opts.onSeek?.(time);
  }
  private nudge(e: KeyboardEvent, g: HTMLButtonElement): void {
    const d = { ArrowLeft: -0.5, ArrowRight: 0.5 }[e.key];
    if (!d) return;
    e.preventDefault();
    const index = this.current();
    const clip = this.opts.clips[index];
    if (!clip) return;
    const edge = g.dataset.edge as 'from' | 'to';
    const length = clamp(clip.length + (edge === 'from' ? -d : d), clip.min ?? 0.5, this.ceiling(clip));
    const before = this.opts.clips.slice(0, index).reduce((a, c) => a + c.length, 0);
    this.opts = {
      ...this.opts,
      time: before + 0.05,
      clips: this.opts.clips.map((c, i) => (i === index ? { ...c, length } : c)),
    };
    this.render();
    this.opts.onTrim?.(index, length, edge);
    this.el.dispatchEvent(new CustomEvent('lg-trim', { detail: { index, length, edge }, bubbles: true }));
  }
}
