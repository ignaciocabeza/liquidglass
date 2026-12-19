export { calmConfirm, enhance, liveKnob, placeThumb, prepare, setOpen, setProgress, setState, syncSlider } from './behaviors.ts';
export { inkFor, parseColor } from './color.ts';
export { type Material, MATERIALS } from './material.ts';
export { type PaneBounds, type PaneOptions, pane, selectPane } from './pane.ts';
export { type Box, type Drop, type Frame, type Island, type Media, Renderer, type RGB, type Theme } from './renderer.ts';
export { type Kind, KINDS } from './shaders.ts';
export { type Body, chase, ease, resting, SPRINGS, type Spring, still, stretched } from './springs.ts';
export { DEFAULT_THEME, type GlassShape, Surface, mountAll, refreshTheme, type SurfaceOptions } from './surface.ts';
export { setSwitch, switchControl } from './switch.ts';
export { Timeline, type TimelineClip, type TimelineOptions } from './timeline.ts';

/** True where this browser can draw the glass (WebGL). Elsewhere the CSS fallback shows. */
export const supportsGlass = (): boolean => {
  if (typeof document === 'undefined') return false;
  return Boolean(document.createElement('canvas').getContext('webgl'));
};
export { findIcons, ICON_GROUPS, ICONS, type IconDef, type IconGroup, type IconName, iconSvg } from './icons.ts';
export { listenLevel, samplePeaks, wavePath } from './sound.ts';
export { chooseSide, placeMenu, type Side } from './place.ts';
export { scrollArea } from './scroll.ts';
export { type Marker, markerAttrs, navBar, setNavMenu } from './nav.ts';
export { closeDialog, openDialog, wireDialog } from './dialog.ts';
export { type CommandMenu, type CommandMenuOptions, commandMenu, commandMenuOf } from './command.ts';
export { setCompact, sideNav } from './sidenav.ts';
