import { forwardRef, type HTMLAttributes, useImperativeHandle, useRef } from 'react';
import { type Marker, markerAttrs } from '../core/nav.ts';
import type { IconName } from '../core/icons.ts';
import { setCompact, sideNav } from '../core/sidenav.ts';
import { ScrollArea } from './scroll.tsx';
import { Icon, type Material, type Tone, useIsoLayoutEffect } from './surface.tsx';

export interface SideNavLink {
  label: string;
  href: string;
  /** This is the page you are on. */
  current?: boolean;
  /** An icon before the label (and over it in the tab bar). */
  icon?: IconName;
  /** It stays as a tab when the side navigation is compact. */
  tab?: boolean;
}
export interface SideNavSection {
  /** A heading over the section's links. */
  title?: string;
  items: SideNavLink[];
}
export interface SideNavProps extends Omit<HTMLAttributes<HTMLElement>, 'children'> {
  sections: SideNavSection[];
  /** The accessible name of the navigation. */
  label?: string;
  /** A flat colour behind the list (the page's), so only the drops show as glass. */
  ground?: string;
  tone?: Tone;
  /** A panel material for the list: the page backdrop blurred and veiled in the page colour (see Surface). */
  material?: Material;
  /** How the current page is marked: fill (default), glass or text. */
  marker?: Exclude<Marker, 'check'>;
  /** Items melt as they scroll to an edge with more past it: true or 'soft' (default), 'hard', 'dim' or false. */
  edge?: boolean | 'soft' | 'hard' | 'dim';
  /** Show it as a tab bar: only the links marked tab, in a row. The change morphs. */
  compact?: boolean;
}

/**
 * A side navigation of liquid glass: links in sections, in a list that scrolls.
 * The page you are on sits on a filled drop; a drop slides to the link you point at.
 */
export const SideNav = forwardRef<HTMLElement, SideNavProps>(function SideNav({ sections, label, ground, tone, material, marker = 'fill', edge = true, compact = false, className, ...rest }, ref) {
  const root = useRef<HTMLElement>(null);
  useImperativeHandle(ref, () => root.current as HTMLElement);
  const shape = sections.map((s) => `${s.title}[${s.items.map((l) => `${l.href}${l.current ? '*' : ''}`).join()}]`).join();
  useIsoLayoutEffect(() => (root.current ? sideNav(root.current) : undefined), [shape]);
  const first = useRef(true);
  useIsoLayoutEffect(() => {
    if (root.current) setCompact(root.current, compact, !first.current);
    first.current = false;
  }, [compact]);
  return (
    <nav ref={root} className={['lg-sidenav', className].filter(Boolean).join(' ')} aria-label={label} data-marker={marker} {...rest}>
      <ScrollArea ground={ground} tone={tone} material={material} label={label} edge={edge} focusable={false}>
        <div className="lg-sidenav-list" data-glass-group="glass" data-glass-merge="12">
          <span className="lg-sidenav-thumb" data-glass="glass" data-glass-fill="off" data-glass-hidden="keep" aria-hidden="true" />
          {sections.map((s, i) => (
            <div key={s.title ?? i} className="lg-sidenav-section">
              {s.title && <p className="lg-sidenav-title">{s.title}</p>}
              {s.items.map((l) => (
                <a key={l.href} className="lg-sidenav-item" href={l.href} aria-current={l.current ? 'page' : undefined} data-tab={l.tab ? '' : undefined} {...markerAttrs(marker, Boolean(l.current), false)}>
                  {l.icon && <Icon name={l.icon} size={18} className="lg-sidenav-icon" />}
                  <span>{l.label}</span>
                </a>
              ))}
            </div>
          ))}
        </div>
      </ScrollArea>
    </nav>
  );
});
