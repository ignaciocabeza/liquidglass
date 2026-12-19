import {
  type ButtonHTMLAttributes,
  type CSSProperties,
  forwardRef,
  type HTMLAttributes,
  type ImgHTMLAttributes,
  type ReactNode,
  type Ref,
  useEffect,
  useImperativeHandle,
  useRef,
  type VideoHTMLAttributes,
} from 'react';
import { closeDialog, openDialog, wireDialog } from '../core/dialog.ts';
import { type PaneBounds, pane, selectPane } from '../core/pane.ts';
import { Timeline as TimelineEngine, type TimelineClip } from '../core/timeline.ts';
import { cx, Icon, type Size, useIsoLayoutEffect } from './surface.tsx';

// ---------- timeline ----------

export interface TimelineProps extends Omit<HTMLAttributes<HTMLDivElement>, 'onChange'> {
  clips: readonly TimelineClip[];
  /** Seconds, where the playhead stands. */
  time: number;
  onSeek?: (time: number) => void;
  onTrim?: (index: number, length: number, edge: 'from' | 'to') => void;
  /** Lets the ends of the clip under the playhead be dragged. Default true. */
  trim?: boolean;
}
/** Clips under the glass, a lens for the playhead, and grips to trim the clip under it. */
export const Timeline = forwardRef<HTMLDivElement, TimelineProps>(function Timeline(
  { clips, time, onSeek, onTrim, trim = true, className, ...rest },
  ref,
) {
  const el = useRef<HTMLDivElement | null>(null);
  const tl = useRef<TimelineEngine | null>(null);
  const handlers = useRef({ onSeek, onTrim });
  handlers.current = { onSeek, onTrim };
  useImperativeHandle(ref, () => el.current as HTMLDivElement);
  useIsoLayoutEffect(() => {
    if (!el.current) return;
    tl.current = new TimelineEngine(el.current, {
      clips,
      time,
      trim,
      onSeek: (t) => handlers.current.onSeek?.(t),
      onTrim: (i, l, e) => handlers.current.onTrim?.(i, l, e),
    });
    return () => {
      tl.current?.destroy();
      tl.current = null;
    };
  }, []);
  useEffect(() => {
    tl.current?.update({ clips, time, trim });
  }, [clips, time, trim]);
  return <div ref={el} className={cx('lg-timeline', className)} {...rest} />;
});

// ---------- the selection pane ----------

export interface PaneProps extends Omit<HTMLAttributes<HTMLDivElement>, 'onSelect'> {
  /** Its top left corner, in px within the nearest positioned parent. Used when it mounts. */
  x?: number;
  y?: number;
  /** Size multiplier for what is inside; the corner drop changes it. Default 1. */
  scale?: number;
  selected?: boolean;
  /** Font size of the content at scale 1. Default 30px. */
  fontSize?: number;
  /** The glass's shape: rounded (default), a circle, or a square with small corners. */
  shape?: 'rounded' | 'circle' | 'square';
  /** A set size at scale 1, in px, instead of its content's: for an empty pane over something its app draws. */
  width?: number;
  height?: number;
  /**
   * Where it can be dragged: an element (a picture), a CSS selector, or a function giving the area in
   * px within its positioned parent (a picture's visible part). Default: its positioned parent.
   */
  bounds?: Element | string | (() => PaneBounds) | null;
  onMove?: (x: number, y: number) => void;
  onResize?: (scale: number) => void;
  onSelect?: (selected: boolean) => void;
  /** The resize handle's accessible name. */
  resizeLabel?: string;
  children?: ReactNode;
}
/** Clear glass around something on a picture: press it to choose it, drag it, pull the corner to resize. */
export const Pane = forwardRef<HTMLDivElement, PaneProps>(function Pane(
  { x = 0, y = 0, scale = 1, selected, fontSize, shape, width, height, bounds, onMove, onResize, onSelect, resizeLabel = 'Resize', className, style, children, ...rest },
  ref,
) {
  const el = useRef<HTMLDivElement | null>(null);
  const handlers = useRef({ onMove, onResize, onSelect, bounds });
  handlers.current = { onMove, onResize, onSelect, bounds };
  useImperativeHandle(ref, () => el.current as HTMLDivElement);
  useIsoLayoutEffect(() => {
    if (!el.current) return;
    return pane(el.current, {
      selected: selected ?? false,
      // Read on every move, so a new bounds prop takes effect without mounting it again.
      get bounds() {
        const b = handlers.current.bounds;
        return typeof b === 'string' || !b ? undefined : b;
      },
      onMove: (a, b) => handlers.current.onMove?.(a, b),
      onResize: (s) => handlers.current.onResize?.(s),
      onSelect: (s) => handlers.current.onSelect?.(s),
    });
  }, []);
  useEffect(() => {
    if (el.current && selected !== undefined) selectPane(el.current, selected);
  }, [selected]);
  const sized = width !== undefined || height !== undefined;
  const vars = {
    ...(fontSize ? { '--lg-pane-size': `${fontSize}px` } : {}),
    ...(width !== undefined ? { '--lg-pane-w': `${width}px` } : {}),
    ...(height !== undefined ? { '--lg-pane-h': `${height}px` } : {}),
  };
  const empty = children === undefined || children === null || children === false;
  return (
    <div
      ref={el}
      className={cx('lg-pane', className)}
      data-glass-group="clear"
      data-glass-merge="16"
      data-glass-runny="0"
      data-glass-dim="0"
      data-shape={shape && shape !== 'rounded' ? shape : undefined}
      data-sized={sized ? '' : undefined}
      data-pane-bounds={typeof bounds === 'string' ? bounds : undefined}
      style={{ left: x, top: y, '--lg-scale': scale, ...vars, ...style } as CSSProperties}
      {...rest}
    >
      <span className="lg-pane-glass" data-glass="clear" />
      {empty ? null : <div className="lg-pane-body">{children}</div>}
      <span className="lg-pane-joint" data-glass="clear" />
      <button type="button" className="lg-pane-corner" data-glass="" data-glass-solo="" data-glass-pale="" aria-label={resizeLabel}>
        <Icon name="resize" size={18} />
      </button>
    </div>
  );
});

// ---------- pictures and video under the glass ----------

type MediaElement =
  | ({ as?: 'img' } & ImgHTMLAttributes<HTMLImageElement>)
  | ({ as: 'video' } & VideoHTMLAttributes<HTMLVideoElement>)
  | ({ as: 'canvas'; live?: boolean } & HTMLAttributes<HTMLCanvasElement> & { width?: number; height?: number });
export type MediaProps = MediaElement & {
  /** Soft shadow under it. Default true. */
  shadow?: boolean;
  /** Springs to a new size or place instead of jumping. Default true. */
  spring?: boolean;
};
/**
 * A picture, video or canvas painted on the ground under the glass, so the
 * glass bends it. For a canvas you draw on every frame, pass `live`.
 */
export const Media = forwardRef<HTMLElement, MediaProps>(function Media(props, ref) {
  const { as = 'img', shadow = true, spring = true, className, ...rest } = props as MediaProps & { as?: string; live?: boolean };
  const live = (rest as { live?: boolean }).live;
  delete (rest as { live?: boolean }).live;
  const common = {
    ref: ref as Ref<never>,
    className: cx('lg-media', className),
    'data-glass-paint': '',
    'data-glass-shadow': shadow ? undefined : 'none',
    'data-glass-spring': spring ? undefined : 'none',
  };
  if (as === 'video') return <video {...common} {...(rest as VideoHTMLAttributes<HTMLVideoElement>)} />;
  if (as === 'canvas') return <canvas {...common} data-glass-live={live ? '' : undefined} {...(rest as HTMLAttributes<HTMLCanvasElement>)} />;
  // biome-ignore lint/a11y/useAltText: alt comes in through the props
  return <img {...common} {...(rest as ImgHTMLAttributes<HTMLImageElement>)} />;
});

/** A soft white plate painted on the ground, under other glass. */
export function Tray({ className, ...rest }: HTMLAttributes<HTMLSpanElement>): ReactNode {
  return <span className={cx('lg-tray', className)} data-glass-tray="" {...rest} />;
}

// ---------- small pieces ----------

export interface TagProps extends HTMLAttributes<HTMLSpanElement> {
  round?: boolean;
  tone?: 'accent';
  children?: ReactNode;
}
/** A small frosted label: a length, a speed, a hint. */
export function Tag({ round, tone, className, children, ...rest }: TagProps): ReactNode {
  return (
    <span className={cx('lg-tag', className)} data-shape={round ? 'round' : undefined} data-tone={tone} {...rest}>
      {children}
    </span>
  );
}

export interface PlateProps extends HTMLAttributes<HTMLSpanElement> {
  tone?: 'blue' | 'pale';
  children?: ReactNode;
}
/** Glass behind text on a picture, so it reads on anything. */
export function Plate({ tone = 'blue', className, children, ...rest }: PlateProps): ReactNode {
  return (
    <span className={cx('lg-plate', className)} data-tone={tone === 'pale' ? 'pale' : undefined} {...rest}>
      {children}
    </span>
  );
}

export interface PlainButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  tone?: 'accent';
  /** Its height: xs 36px, sm 44px (default), md 56px, lg 64px. */
  size?: Size;
  children?: ReactNode;
}
/** A plain button for windows and forms, away from the glass. */
export const PlainButton = forwardRef<HTMLButtonElement, PlainButtonProps>(function PlainButton(
  { tone, size, className, children, type, ...rest },
  ref,
) {
  return (
    <button ref={ref} type={type ?? 'button'} className={cx('lg-btn', className)} data-tone={tone} data-size={size && size !== 'sm' ? size : undefined} {...rest}>
      {children}
    </button>
  );
});

export interface DialogProps extends Omit<HTMLAttributes<HTMLDialogElement>, 'title'> {
  open: boolean;
  onClose: () => void;
  title?: ReactNode;
  closeLabel?: string;
  children?: ReactNode;
}
/**
 * A window over everything, on a blurred backdrop. It pours out of the button
 * that opened it like a drop and drains back into it. Escape, the backdrop and the × close it.
 */
export function Dialog({ open, onClose, title, closeLabel = 'Close', className, children, ...rest }: DialogProps): ReactNode {
  const el = useRef<HTMLDialogElement | null>(null);
  const shut = useRef(onClose);
  shut.current = onClose;
  useEffect(() => {
    const d = el.current;
    return d ? wireDialog(d, () => shut.current()) : undefined;
  }, []);
  useEffect(() => {
    const d = el.current;
    if (!d) return;
    if (open) openDialog(d);
    else void closeDialog(d);
  }, [open]);
  return (
    <dialog
      ref={el}
      className={cx('lg-dialog', 'lg-root', className)}
      data-lg-manual=""
      onClose={() => {
        if (open) onClose();
      }}
      {...rest}
    >
      <button type="button" className="lg-close" aria-label={closeLabel} onClick={onClose}>
        ×
      </button>
      {title && <h2>{title}</h2>}
      {children}
    </dialog>
  );
}

export interface NoticeProps extends HTMLAttributes<HTMLDivElement> {
  onDismiss?: () => void;
  /** What kind of message: info (default), success or danger. A small badge before the text shows it. */
  tone?: 'info' | 'success' | 'danger';
  dismissLabel?: string;
  children?: ReactNode;
}
/** A message at the top of the work: what went wrong, or what happened. */
export function Notice({ onDismiss, tone = 'info', dismissLabel = 'Close this message', className, children, ...rest }: NoticeProps): ReactNode {
  return (
    <div className={cx('lg-notice', 'lg-root', className)} role={tone === 'danger' ? 'alert' : 'status'} data-tone={tone} {...rest}>
      <span className="lg-notice-mark" aria-hidden="true">
        {tone === 'success' ? <Icon name="tick" size={16} /> : tone === 'danger' ? '!' : 'i'}
      </span>
      <div>{children}</div>
      {onDismiss && (
        <button type="button" aria-label={dismissLabel} onClick={onDismiss}>
          ×
        </button>
      )}
    </div>
  );
}

// ---------- text made of glass ----------

export interface GlassTextProps extends HTMLAttributes<HTMLSpanElement> {
  /** The text: one line, drawn as glass (its letters bend what is behind them). */
  children: string;
}
/** Text made of glass, like Apple's lock-screen clock. Set its size with font-size; put it over a picture. */
export const GlassText = forwardRef<HTMLSpanElement, GlassTextProps>(function GlassText({ className, children, ...rest }, ref) {
  return (
    <span ref={ref} className={cx('lg-glass-text', className)} data-glass="text" {...rest}>
      {children}
    </span>
  );
});
