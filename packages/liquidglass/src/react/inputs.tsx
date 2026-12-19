import {
  type ButtonHTMLAttributes,
  type CSSProperties,
  forwardRef,
  type HTMLAttributes,
  type DragEvent,
  type KeyboardEvent,
  type ReactNode,
  useRef,
  useState,
} from 'react';
import { liveKnob, placeThumb } from '../core/behaviors.ts';
import { setSwitch, switchControl } from '../core/switch.ts';
import { placeMenu } from '../core/place.ts';
import type { IconName } from '../core/icons.ts';
import { useControllable } from './buttons.tsx';
import { cx, Icon, inert, type Size, useIsoLayoutEffect } from './surface.tsx';

// ---------- one of several ----------

export interface SegmentOption {
  value: string;
  label: ReactNode;
  /** The size of the glass under it when chosen, [width, height] in px; default the option's own size. */
  thumb?: [number, number];
  /** An accessible name, when the label isn't text. */
  ariaLabel?: string;
}
export interface SegmentedProps extends Omit<HTMLAttributes<HTMLDivElement>, 'onChange' | 'defaultValue'> {
  options: readonly SegmentOption[];
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  /** The soft white plate under the options. Default true. */
  tray?: boolean;
  /** The glass of the drop that marks the choice: glass (default), clear or frost. */
  kind?: 'glass' | 'clear' | 'frost';
  /** Its whole height: xs 36px, sm 44px, md 56px (default), lg 64px. */
  size?: Size;
  /** The accessible name of the group. */
  label?: string;
}
/** A drop of glass that slides between options and takes the shape of the chosen one. */
export const Segmented = forwardRef<HTMLDivElement, SegmentedProps>(function Segmented(
  { options, value, defaultValue, onValueChange, tray = true, kind = 'glass', size, label, className, ...rest },
  ref,
) {
  const [current, setCurrent] = useControllable(value, defaultValue ?? options[0]?.value ?? '', onValueChange);
  const root = useRef<HTMLDivElement | null>(null);
  const thumb = useRef<HTMLSpanElement | null>(null);
  useIsoLayoutEffect(() => {
    const el = root.current;
    if (!el || !thumb.current) return;
    const place = (): void => {
      const on = el.querySelector<HTMLElement>('[aria-checked="true"]');
      if (thumb.current) placeThumb(thumb.current, on);
    };
    place();
    const ro = new ResizeObserver(place);
    ro.observe(el);
    return () => ro.disconnect();
  }, [current, options]);
  const key = (e: KeyboardEvent<HTMLDivElement>): void => {
    const step = { ArrowLeft: -1, ArrowUp: -1, ArrowRight: 1, ArrowDown: 1 }[e.key];
    if (!step) return;
    e.preventDefault();
    const at = options.findIndex((o) => o.value === current);
    const next = options[(at + step + options.length) % options.length];
    if (!next) return;
    setCurrent(next.value);
    root.current?.querySelector<HTMLElement>(`[data-value="${CSS.escape(next.value)}"]`)?.focus();
  };
  return (
    <div
      ref={(node) => {
        root.current = node;
        if (typeof ref === 'function') ref(node);
        else if (ref) ref.current = node;
      }}
      role="radiogroup"
      aria-label={label}
      className={cx('lg-segmented', className)}
      data-size={size && size !== 'md' ? size : undefined}
      onKeyDown={key}
      {...rest}
    >
      {tray && <span className="lg-tray" data-glass-tray="" />}
      <span ref={thumb} className="lg-thumb" data-glass={kind === 'glass' ? '' : kind} data-glass-fill="off" />
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="radio"
          className="lg-segment"
          data-value={o.value}
          data-lg-thumb={o.thumb ? o.thumb.join(',') : undefined}
          aria-checked={o.value === current}
          aria-label={o.ariaLabel}
          tabIndex={o.value === current ? 0 : -1}
          onClick={() => setCurrent(o.value)}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
});

// ---------- slider ----------

export interface SliderProps extends Omit<HTMLAttributes<HTMLDivElement>, 'onChange' | 'defaultValue'> {
  value?: number;
  defaultValue?: number;
  onValueChange?: (value: number) => void;
  min?: number;
  max?: number;
  step?: number;
  /** The input's accessible name. */
  label: string;
  /** An icon on the knob. */
  icon?: IconName;
  /** How the value reads aloud, e.g. v => `${v}%`. */
  valueText?: (value: number) => string;
  /** Height on the controls' scale: xs 36, sm 44, md 56 (default), lg 64 px. */
  size?: Size;
}
/** A thin glass track and a round knob that run together where they meet. */
export const Slider = forwardRef<HTMLDivElement, SliderProps>(function Slider(
  { value, defaultValue, onValueChange, min = 0, max = 100, step = 1, label, icon, valueText, size, className, style, ...rest },
  ref,
) {
  const [v, setV] = useControllable(value, defaultValue ?? (min + max) / 2, onValueChange);
  // The knob stays on the track even for a value outside min and max.
  const at = max > min ? Math.min(1, Math.max(0, (v - min) / (max - min))) : 0;
  const root = useRef<HTMLDivElement | null>(null);
  useIsoLayoutEffect(() => (root.current ? liveKnob(root.current) : undefined), []);
  return (
    <div
      ref={(node) => {
        root.current = node;
        if (typeof ref === 'function') ref(node);
        else if (ref) ref.current = node;
      }}
      className={cx('lg-slider', className)}
      data-size={size && size !== 'md' ? size : undefined}
      data-glass-group=""
      data-glass-merge="8"
      data-glass-runny="0"
      style={{ ...style, '--lg-value': at.toFixed(4) } as CSSProperties}
      {...rest}
    >
      <span className="lg-slider-track" data-glass="" />
      <span className="lg-slider-glass" data-glass="" data-glass-pale="" data-glass-still="" data-glass-magnify="" data-glass-hidden="keep" />
      <span className="lg-slider-knob">{icon && <Icon name={icon} size={20} />}</span>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={v}
        aria-label={label}
        aria-valuetext={valueText?.(v)}
        onChange={(e) => setV(Number(e.target.value))}
      />
    </div>
  );
});

// ---------- an on/off switch ----------

export interface SwitchProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'onChange' | 'defaultChecked'> {
  checked?: boolean;
  defaultChecked?: boolean;
  onCheckedChange?: (checked: boolean) => void;
  /** Its accessible name, when no visible label names it. */
  label?: string;
}
/** An on/off switch: a solid knob that lifts into glass while you press or drag it. */
export const Switch = forwardRef<HTMLButtonElement, SwitchProps>(function Switch(
  { checked, defaultChecked = false, onCheckedChange, label, className, style, ...rest },
  ref,
) {
  const [on, setOn] = useControllable(checked, defaultChecked, onCheckedChange);
  const root = useRef<HTMLButtonElement | null>(null);
  const latest = useRef(setOn);
  latest.current = setOn;
  useIsoLayoutEffect(() => {
    const el = root.current;
    if (!el) return undefined;
    const off = switchControl(el);
    const change = (e: Event): void => latest.current((e as CustomEvent<{ checked: boolean }>).detail.checked);
    el.addEventListener('lg-change', change);
    return () => {
      off();
      el.removeEventListener('lg-change', change);
    };
  }, []);
  useIsoLayoutEffect(() => {
    if (root.current) setSwitch(root.current, on);
  }, [on]);
  return (
    <button
      ref={(node) => {
        root.current = node;
        if (typeof ref === 'function') ref(node);
        else if (ref) ref.current = node;
      }}
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={label}
      className={cx('lg-switch', className)}
      data-lg-controlled=""
      style={{ ...style, '--lg-on': on ? 1 : 0 } as CSSProperties}
      {...rest}
    >
      <span className="lg-switch-track" data-glass-paint="" />
      <span className="lg-switch-glass" data-glass="" data-glass-still="" data-glass-magnify="" data-glass-hidden="keep" />
      <span className="lg-switch-knob" />
    </button>
  );
});

// ---------- object lines ----------

export interface ThreadProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  label: ReactNode;
  icon?: IconName;
  /** Chosen: fills with colour and shows its handles. */
  pressed?: boolean;
  /** Grown into a pill, as when it shows on screen now. */
  active?: boolean;
}
/** A thin line of solid colour that swells into a glass pill when it matters: on hover, chosen, or live. */
export const Thread = forwardRef<HTMLButtonElement, ThreadProps>(function Thread(
  { label, icon, pressed, active, className, ...rest },
  ref,
) {
  return (
    <button
      ref={ref}
      type="button"
      className={cx('lg-thread', className)}
      data-glass="thread"
      aria-pressed={pressed}
      data-active={active ? '' : undefined}
      {...rest}
    >
      <span>
        {icon && <Icon name={icon} size={14} />}
        {label}
      </span>
      <i />
      <i />
    </button>
  );
});

// ---------- drop files ----------

export interface DropZoneProps extends Omit<HTMLAttributes<HTMLDivElement>, 'onDrop'> {
  onFiles: (files: File[]) => void;
  accept?: string;
  multiple?: boolean;
  /** The big words. Default "Choose files". */
  label?: ReactNode;
  /** The small words under them, hidden on touch screens. Default "or drop them here". */
  hint?: ReactNode;
  /** While files are held over it. Default "Let go to add them". */
  overLabel?: ReactNode;
}
/** A big pool of glass that floods with colour while files are held over it. */
export const DropZone = forwardRef<HTMLDivElement, DropZoneProps>(function DropZone(
  { onFiles, accept, multiple = true, label = 'Choose files', hint = 'or drop them here', overLabel = 'Let go to add them', className, ...rest },
  ref,
) {
  const [over, setOver] = useState(false);
  const input = useRef<HTMLInputElement | null>(null);
  const has = (e: DragEvent): boolean => e.dataTransfer.types.includes('Files');
  return (
    <div
      ref={ref}
      className={cx('lg-dropzone', className)}
      data-glass-group=""
      data-glass-merge="40"
      data-glass-flood={over ? '1' : undefined}
      data-over={over ? '' : undefined}
      onDragOver={(e) => {
        if (!has(e)) return;
        e.preventDefault();
        setOver(true);
      }}
      onDragLeave={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setOver(false);
      }}
      onDrop={(e) => {
        if (!has(e)) return;
        e.preventDefault();
        setOver(false);
        onFiles([...e.dataTransfer.files]);
      }}
      {...rest}
    >
      <button type="button" className="lg-button lg-pool" data-glass="" data-glass-radius="60" onClick={() => input.current?.click()}>
        <span>
          {over ? overLabel : label}
          {!over && hint && <small>{hint}</small>}
        </span>
      </button>
      <input
        ref={input}
        type="file"
        accept={accept}
        multiple={multiple}
        tabIndex={-1}
        aria-hidden="true"
        onChange={(e) => {
          if (e.target.files?.length) onFiles([...e.target.files]);
          e.target.value = '';
        }}
      />
    </div>
  );
});

// ---------- a lens ----------

export interface LensProps extends HTMLAttributes<HTMLSpanElement> {
  /** Where its centre is, in px from the surface's top left. */
  x: number;
  y: number;
  /** Its diameter. Default 96. */
  size?: number;
}
/** A round lens of glass that magnifies whatever lies under it on the surface. */
export const Lens = forwardRef<HTMLSpanElement, LensProps>(function Lens(
  { x, y, size = 96, className, style, ...rest },
  ref,
) {
  return (
    <span
      ref={ref}
      className={cx('lg-lens', className)}
      data-glass="lens"
      data-glass-spring="stiff"
      style={{ ...style, left: x - size / 2, top: y - size / 2, width: size, height: size }}
      {...rest}
    />
  );
});

// ---------- the text toolbar ----------

export interface ToolbarProps extends HTMLAttributes<HTMLDivElement> {
  /** A menu that flows out of the bar, under it (a ToolList). */
  menu?: ReactNode;
  /** Shows the menu. */
  menuOpen?: boolean;
  /** Where the menu opens. Default auto: below when it fits, else above. */
  menuSide?: 'auto' | 'top' | 'bottom';
  label?: string;
  /** Height on the controls' scale: xs 36, sm 44 (default), md 56, lg 64 px; the tools are 8px less. */
  size?: Size;
  children?: ReactNode;
}
/** A frosted bar of small tools; its menu oozes out of it. */
export const Toolbar = forwardRef<HTMLDivElement, ToolbarProps>(function Toolbar(
  { menu, menuOpen = false, menuSide = 'auto', label = 'Tools', size, className, children, ...rest },
  ref,
) {
  const wrap = useRef<HTMLDivElement | null>(null);
  useIsoLayoutEffect(() => {
    const list = wrap.current?.querySelector<HTMLElement>(':scope > .lg-list');
    if (menuOpen && list) placeMenu(list);
  }, [menuOpen, menuSide]);
  return (
    <div
      ref={(node) => {
        wrap.current = node;
        if (typeof ref === 'function') ref(node);
        else if (ref) ref.current = node;
      }}
      className={cx('lg-toolbar-wrap', className)}
      data-size={size && size !== 'sm' ? size : undefined}
      data-glass-group="frost"
      data-glass-merge="8"
      {...rest}
    >
      <div className="lg-toolbar" role="toolbar" aria-label={label} data-glass="frost" data-glass-anchor="">
        {children}
      </div>
      {menu !== undefined && (
        <div className="lg-list" data-side={menuSide === 'auto' ? undefined : menuSide} data-glass="frost" data-glass-radius="22" data-glass-hidden={menuOpen ? undefined : ''} inert={inert(!menuOpen)}>
          {menu}
        </div>
      )}
    </div>
  );
});

export interface ToolProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  /** On: a blue drop pops in behind it. */
  pressed?: boolean;
  /** For a choice in a list (role menuitemradio). */
  checked?: boolean;
  /** Wider, for a label and an arrow (the font picker). */
  wide?: boolean;
  expanded?: boolean;
  children?: ReactNode;
}
/** A small button for a Toolbar, or a row of its menu. */
export const Tool = forwardRef<HTMLButtonElement, ToolProps>(function Tool(
  { pressed, checked, wide, expanded, className, children, ...rest },
  ref,
) {
  return (
    <button
      ref={ref}
      type="button"
      className={cx('lg-tool', className)}
      aria-pressed={pressed}
      aria-checked={checked}
      role={checked === undefined ? undefined : 'menuitemradio'}
      aria-expanded={expanded}
      data-wide={wide ? '' : undefined}
      {...rest}
    >
      {wide ? <span>{children}</span> : children}
    </button>
  );
});
