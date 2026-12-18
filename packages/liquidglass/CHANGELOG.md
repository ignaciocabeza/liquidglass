# Changelog

Notable changes to liquidglass. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and versions follow [Semantic Versioning](https://semver.org/).

## 0.2.1 - 2026-12-18

### Fixed

- Pictures that hold still under the glass are no longer painted and sent to the GPU again each time the glass steps its sharpness down to keep up its frame rate.
- Big clear glass shows the picture under it as it is: the dimming of bright pictures, and the dark halo around clear glass, now fade out with size (full for a button, none past about 180px across). A `Pane` never dims, so white text under a selected pane stays white over video.

### Added

- The `Media` type (`Frame.media`'s items) is exported, for apps that call `Renderer.draw` themselves.
- `--lg-clear-dim` (0 to 1) sets how much small clear glass dims bright pictures; `data-glass-dim="0"` on a group or drop turns it off there.

## 0.2.0 - 2026-12-18

### Added

- `surface.draw(() => shapes)`: glass the app draws itself, with no element under it (bars on a chart, a lens over a canvas). Shapes can run together in a named group or join an element group.
- `data-glass-key`: a new element with the same key takes over the old one's drop, so the glass flows to its new place.
- `surface.settled()` and the `lg-rest` event: the glass has come to rest (handy before a screenshot).
- `--lg-lean: none`, `--lg-glow: none` and `--lg-ink-flip: none` turn off the lean toward the mouse, the light from within on a press, and labels flipping their ink.
- `Pane`: `shape` (`circle`, `square`), `width`/`height` for an empty pane, and `bounds` to keep it on a picture (`pane(el, { bounds })`, `data-pane-bounds`).

### Changed

- A playing video, or a canvas marked live, is sent to the GPU itself, at full sharpness, only when it shows a new frame, instead of being drawn at 1x through the painted layer.
- A group draws up to 16 drops (was 12), and warns instead of dropping the rest silently.

## 0.1.0 - 2026-12-18

The first release.

### Highlights

- Liquid glass drawn by one shared WebGL renderer, with a frosted CSS look where WebGL is missing.
- Components for React and Astro, and `@ignaciocabeza/liquidglass/auto` for plain HTML.
- Four tones (sky, dusk, mint, night). Every colour is a CSS custom property.
- Follows Apple's Liquid Glass guidance: tinted glass, light from within on touch, adaptive shadows and soft scroll edges, with Reduce Motion, Reduce Transparency and Increase Contrast support.
- One photo behind the whole page, shared by every surface (`--lg-backdrop`).
- Draws only what changed: a moving knob or a playing video redraws just its part, and scrolling redraws only what moved. 60fps in Chrome, Safari and Firefox.
- No flash while the glass starts: the look before it matches each tone, glass text waits for the glass, closed menus never show, and the Astro `Timeline` draws its clips on the server.

### Added

- **Foundation:** `Surface`, `Group`, `Icon`
- **Buttons:** `Button`, `Toggle`, `ConfirmButton`, `ProgressButton`
- **Menus:** `Expand`, `Popover`, `MenuItem`, `Toolbar`, `Tool`, `Nav`, `SideNav`, `Segmented`
- **Inputs:** `Slider`, `Switch`, `Select`, `DropZone`, `ScrollArea`
- **Timeline:** `Timeline`, `Thread`, `Sound`, `Take`
- **On pictures:** `Media`, `Tray`, `Pane`, `Lens`, `Plate`, `GlassText`
- **Windows and messages:** `Dialog`, `CommandMenu`, `Notice`, `Tag`, `PlainButton`
