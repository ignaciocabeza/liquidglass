import {
  type CSSProperties,
  createContext,
  type ElementType,
  forwardRef,
  type HTMLAttributes,
  type ReactNode,
  type Ref,
  useContext,
  useEffect,
  useImperativeHandle,
  useLayoutEffect,
  useRef,
  version,
} from 'react';
import { ICONS, type IconDef, type IconName } from '../core/icons.ts';
import type { Material } from '../core/material.ts';
import { Surface as SurfaceEngine, type SurfaceOptions } from '../core/surface.ts';

/** useLayoutEffect in the browser, nothing on the server. */
export const useIsoLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect;

export type Tone = 'sky' | 'dusk' | 'mint' | 'night';
export type { Material };
/** One scale for every control's height: xs 36px, sm 44px, md 56px, lg 64px. */
export type Size = 'xs' | 'sm' | 'md' | 'lg';

export interface SurfaceProps extends HTMLAttributes<HTMLElement> {
  /** The element to render; default div. */
  as?: ElementType;
  /** A ready-made ground. Or set --lg-ground-1/2/3 and --lg-accent in `style`. */
  tone?: Tone;
  /**
   * A panel material: the page backdrop (--lg-backdrop) blurred and veiled in the page colour
   * (--lg-page). thin (12px, 35%), regular (28px, 60%) or thick (40px, 86%).
   */
  material?: Material;
  options?: SurfaceOptions;
  children?: ReactNode;
}

const SurfaceContext = createContext<{ current: SurfaceEngine | null }>({ current: null });
/** The glass surface this component sits on, once it is mounted. */
export const useSurface = (): { current: SurfaceEngine | null } => useContext(SurfaceContext);

/**
 * The ground the glass is drawn on. Every `data-glass` element inside gets a
 * drop of liquid glass under it. Give it a size: the glass fills it.
 */
export const Surface = forwardRef<HTMLElement, SurfaceProps>(function Surface(
  { as: Tag = 'div', tone, material, options, className, children, ...rest },
  ref,
) {
  const host = useRef<HTMLElement | null>(null);
  const surface = useRef<SurfaceEngine | null>(null);
  useImperativeHandle(ref, () => host.current as HTMLElement);
  useIsoLayoutEffect(() => {
    const el = host.current;
    if (!el) return;
    surface.current = SurfaceEngine.mount(el, options);
    return () => {
      surface.current?.destroy();
      surface.current = null;
    };
    // Options are read once, when the surface mounts.
  }, []);
  return (
    <SurfaceContext.Provider value={surface}>
      <Tag
        ref={host as Ref<HTMLElement>}
        className={cx('lg-surface', className)}
        data-glass-surface="manual"
        data-tone={tone}
        data-material={material}
        {...rest}
      >
        {children}
      </Tag>
    </SurfaceContext.Provider>
  );
});

export const cx = (...names: (string | false | null | undefined)[]): string | undefined =>
  names.filter(Boolean).join(' ') || undefined;

// React 19 knows `inert` as a boolean (and treats "" as false); React 18 does not know it, drops
// `true` and passes only a string through. So each gets the value it writes as the attribute.
const INERT = (Number.parseInt(version, 10) >= 19 ? true : '') as unknown as boolean;
/** The `inert` prop for any React: on when `on`, left out otherwise. */
export const inert = (on: boolean): boolean | undefined => (on ? INERT : undefined);

export interface IconProps {
  name: IconName;
  size?: number;
  className?: string;
  style?: CSSProperties;
}
/** One of the editor's icons. Decorative: label the button around it. */
export function Icon({ name, size = 22, className, style }: IconProps): ReactNode {
  const def: IconDef = ICONS[name];
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      aria-hidden="true"
      focusable="false"
      className={className}
      style={style}
      fill={def.solid ? 'currentColor' : 'none'}
      stroke={def.solid ? undefined : 'currentColor'}
      strokeWidth={def.solid ? undefined : (def.stroke ?? 2)}
      strokeLinecap="round"
      strokeLinejoin="round"
      // biome-ignore lint/security/noDangerouslySetInnerHtml: fixed markup from the icon set
      dangerouslySetInnerHTML={{ __html: def.body }}
    />
  );
}
