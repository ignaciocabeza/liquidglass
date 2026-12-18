# Changelog

Notable changes to liquidglass. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and versions follow [Semantic Versioning](https://semver.org/).

## 0.1.0 - Unreleased

The first release.

### Highlights

- Liquid glass drawn by one shared WebGL renderer, with a frosted CSS look where WebGL is missing.
- Components for React and Astro, and `liquidglass/auto` for plain HTML.
- Four tones (sky, dusk, mint, night). Every colour is a CSS custom property.
- Follows Apple's Liquid Glass guidance: tinted glass, light from within on touch, adaptive shadows and soft scroll edges, with Reduce Motion, Reduce Transparency and Increase Contrast support.
- One photo behind the whole page, shared by every surface (`--lg-backdrop`).

### Added

- **Foundation:** `Surface`, `Group`, `Icon`
- **Buttons:** `Button`, `Toggle`, `ConfirmButton`, `ProgressButton`
- **Menus:** `Expand`, `Popover`, `MenuItem`, `Toolbar`, `Tool`, `Nav`, `SideNav`, `Segmented`
- **Inputs:** `Slider`, `Switch`, `Select`, `DropZone`, `ScrollArea`
- **Timeline:** `Timeline`, `Thread`, `Sound`, `Take`
- **On pictures:** `Media`, `Tray`, `Pane`, `Lens`, `Plate`, `GlassText`
- **Windows and messages:** `Dialog`, `CommandMenu`, `Notice`, `Tag`, `PlainButton`
