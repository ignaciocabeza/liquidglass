import { forwardRef, type HTMLAttributes, useEffect, useId, useImperativeHandle, useRef } from 'react';
import { type Marker, markerAttrs, navBar } from '../core/nav.ts';
import type { Material } from '../core/material.ts';
import { Surface, Icon, inert, type Size, type Tone, useIsoLayoutEffect } from './surface.tsx';

export interface NavLink {
  label: string;
  /** A link. Or give `value` instead: a choice, reported through onSelect. */
  href?: string;
  value?: string;
  /** This is the page you are on (or the chosen value). */
  current?: boolean;
}
export interface NavMenu {
  label: string;
  /** A card of glass with these links pours out of its trigger. */
  items: NavLink[];
  /** Fill the trigger when an item inside is current. Default true. */
  mark?: boolean;
}
export interface NavProps extends Omit<HTMLAttributes<HTMLElement>, 'children' | 'onSelect'> {
  items: (NavLink | NavMenu)[];
  /** The accessible name of the navigation. */
  label?: string;
  tone?: Tone;
  /** An item with a `value` was chosen. */
  onSelect?: (value: string) => void;
  /** The element: nav (default) or div, for a Nav that is not navigation. */
  as?: 'nav' | 'div';
  /** How the current item is marked: fill (default), glass, text or check. */
  marker?: Marker;
  /** The bar's height: xs 36px, sm 44px (default), md 56px, lg 64px. */
  size?: Size;
  /** The bar's panel material (thin, regular, thick): the page behind it blurred and veiled, so it shows on a photo. */
  material?: Material;
}
const isMenu = (i: NavLink | NavMenu): i is NavMenu => 'items' in i;
const holds = (i: NavLink | NavMenu): boolean => (isMenu(i) ? i.mark !== false && i.items.some((l) => l.current) : Boolean(i.current));
const keyOf = (l: NavLink): string => l.href ?? `=${l.value}`;

/**
 * A navigation bar of liquid glass. The current page sits on a filled drop; a
 * second drop flows out of it to the link you point at. An item with `items`
 * is a menu: a card of glass that pours out of its trigger and wobbles into place under it.
 */
export const Nav = forwardRef<HTMLElement, NavProps>(function Nav({ items, label, tone, onSelect, as: Tag = 'nav', marker = 'fill', size, material, className, ...rest }, ref) {
  const root = useRef<HTMLElement>(null);
  const uid = useId();
  const chosen = useRef(onSelect);
  chosen.current = onSelect;
  useImperativeHandle(ref, () => root.current as HTMLElement);
  const shape = items.map((i) => (isMenu(i) ? `[${i.items.map((l) => `${keyOf(l)}${l.current ? '*' : ''}`).join()}]` : `${keyOf(i)}${i.current ? '*' : ''}`)).join();
  useIsoLayoutEffect(() => (root.current ? navBar(root.current) : undefined), [shape]);
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const change = (e: Event): void => chosen.current?.((e as CustomEvent<{ value: string }>).detail.value);
    el.addEventListener('lg-change', change);
    return () => el.removeEventListener('lg-change', change);
  }, []);
  return (
    <Tag ref={root as never} className={['lg-nav', className].filter(Boolean).join(' ')} aria-label={label} data-lg-controlled="" data-marker={marker} data-size={size && size !== 'sm' ? size : undefined} {...rest}>
      <Surface tone={tone} material={material} className="lg-nav-glass">
        <div className="lg-nav-row" data-glass-group="glass" data-glass-merge="14">
          <span className="lg-nav-thumb" data-glass="glass" data-glass-fill="off" data-glass-hidden="keep" aria-hidden="true" />
          {items.map((item, i) => {
            const current = holds(item);
            if (isMenu(item)) {
              return (
                <button
                  key={`menu-${i}`}
                  type="button"
                  className="lg-nav-link lg-nav-trigger"
                  {...markerAttrs(marker, current)}
                  data-current={current ? '' : undefined}
                  aria-expanded="false"
                  aria-controls={`${uid}-${i}`}
                >
                  <span className="lg-nav-label">{item.label}</span>
                  <Icon name="down" size={16} className="lg-nav-chevron" />
                </button>
              );
            }
            return item.href !== undefined ? (
              <a key={keyOf(item)} className="lg-nav-link" href={item.href} aria-current={current ? 'page' : undefined} {...markerAttrs(marker, current)}>
                {item.label}
              </a>
            ) : (
              <button key={keyOf(item)} type="button" className="lg-nav-link" data-value={item.value} aria-current={current ? 'true' : undefined} {...markerAttrs(marker, current)}>
                {item.label}
              </button>
            );
          })}
        </div>
      </Surface>
      {items.map((item, i) =>
        isMenu(item) ? (
          <Surface key={`menu-${i}`} tone={tone} material="regular" className="lg-nav-card" id={`${uid}-${i}`} hidden>
            <div className="lg-nav-items" data-glass-group="glass" data-glass-merge="12">
              <span className="lg-nav-thumb" data-glass="glass" data-glass-fill="off" data-glass-hidden="keep" aria-hidden="true" />
              {item.items.map((l) =>
                l.href !== undefined ? (
                  <a key={keyOf(l)} className="lg-nav-item" href={l.href} aria-current={l.current ? 'page' : undefined} {...markerAttrs(marker, Boolean(l.current))} inert={inert(true)}>
                    {l.label}
                  </a>
                ) : (
                  <button key={keyOf(l)} type="button" className="lg-nav-item" data-value={l.value} aria-current={l.current ? 'true' : undefined} {...markerAttrs(marker, Boolean(l.current))} inert={inert(true)}>
                    {l.label}
                  </button>
                ),
              )}
            </div>
          </Surface>
        ) : null,
      )}
    </Tag>
  );
});

export interface SelectOption {
  value: string;
  label: string;
}
export interface SelectProps extends Omit<HTMLAttributes<HTMLDivElement>, 'children' | 'onChange' | 'onSelect'> {
  options: SelectOption[];
  value?: string;
  onValueChange?: (value: string) => void;
  /** Its accessible name. */
  label?: string;
  tone?: Tone;
  /** How the chosen option is marked: check (default, a tick before it), fill, glass or text. */
  marker?: Marker;
  /** The pill's height: xs 36px, sm 44px (default), md 56px, lg 64px. */
  size?: Size;
  /** The pill's panel material: thin, regular (default) or thick. It keeps the pill visible on a photo. */
  material?: Material;
}
/** A dropdown of glass: a pill showing the choice, whose card of options pours out of it. */
export const Select = forwardRef<HTMLElement, SelectProps>(function Select({ options, value, onValueChange, label, tone, marker = 'check', size, material = 'regular', className, ...rest }, ref) {
  const current = options.find((o) => o.value === value) ?? options[0];
  return (
    <Nav
      ref={ref}
      as="div"
      role="group"
      className={['lg-select', className].filter(Boolean).join(' ')}
      label={label}
      tone={tone}
      onSelect={onValueChange}
      marker={marker}
      size={size}
      material={material}
      items={[{ label: current?.label ?? '', mark: false, items: options.map((o) => ({ label: o.label, value: o.value, current: o.value === current?.value })) }]}
      {...rest}
    />
  );
});
