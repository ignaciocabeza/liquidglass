import { type CSSProperties, forwardRef, type HTMLAttributes, type ReactNode, useImperativeHandle, useRef } from 'react';
import { inkFor } from '../core/color.ts';
import { scrollArea } from '../core/scroll.ts';
import { type Material, Surface, type Tone, useIsoLayoutEffect } from './surface.tsx';

export interface ScrollAreaProps extends HTMLAttributes<HTMLDivElement> {
  /**
   * The colour behind the content. The area is its own glass surface: with a
   * colour here its ground is that flat colour, so only the scrollbar shows as
   * glass. Without one it has the tone's gradient.
   */
  ground?: string;
  tone?: Tone;
  /** A panel material: the page backdrop blurred and veiled in the page colour (see Surface). Not with `ground`. */
  material?: Material;
  /** The accessible name of the scrolling region. */
  label?: string;
  /**
   * Content melts as it reaches an edge with more past it. true or 'soft' (the default) blurs and
   * fades; 'hard' is one even band, for pinned headers; 'dim' darkens (what a dark ground gets by
   * itself); false turns it off.
   */
  edge?: boolean | 'soft' | 'hard' | 'dim';
  /**
   * Whether the area itself takes focus, so keyboard users can Tab to it and scroll it with keys
   * (default true). Set false when what it holds is links and buttons: Tab reaches them anyway and
   * scrolls the area to each one.
   */
  focusable?: boolean;
  children?: ReactNode;
}
/** Content that scrolls natively, with a slim glass scrollbar that grows a little when pointed at or dragged. */
export const ScrollArea = forwardRef<HTMLDivElement, ScrollAreaProps>(function ScrollArea(
  { ground, tone, material, label, edge = true, focusable = true, className, style, children, ...rest },
  ref,
) {
  const root = useRef<HTMLDivElement>(null);
  useImperativeHandle(ref, () => root.current as HTMLDivElement);
  useIsoLayoutEffect(() => (root.current ? scrollArea(root.current) : undefined), []);
  // A flat ground of your colour, and text in the ink that reads on it (not the page's, which may be the
  // opposite: light ink on a white pane in a dark theme).
  const ink = ground ? inkFor(ground) : null;
  const flat = ground
    ? ({ '--lg-ground-1': ground, '--lg-ground-2': ground, '--lg-ground-3': ground, '--lg-scroll-ground': ground, '--lg-backdrop': 'none', ...(ink ? { '--lg-ink': ink.ink, '--lg-ink-soft': ink.soft, color: ink.ink } : {}) } as CSSProperties)
    : {};
  return (
    <Surface ref={root as never} tone={tone} material={material} className={['lg-scroll', className].filter(Boolean).join(' ')} data-plain={ground ? '' : undefined} data-edge={edge === false ? 'off' : edge === 'hard' || edge === 'dim' ? edge : undefined} style={{ ...flat, ...style }}>
      <div className="lg-scroll-view" tabIndex={focusable ? 0 : undefined} role="region" aria-label={label} {...rest}>
        {children}
      </div>
      <div className="lg-scroll-bar" aria-hidden="true">
        <span className="lg-scroll-thumb" data-glass="thread" data-glass-spring="420,34" />
      </div>
    </Surface>
  );
});
