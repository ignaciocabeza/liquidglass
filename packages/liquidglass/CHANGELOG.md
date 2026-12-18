# Changelog

Notable changes to liquidglass. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and versions follow [Semantic Versioning](https://semver.org/).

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
