# Changelog

Notable changes to liquidglass. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and versions follow [Semantic Versioning](https://semver.org/).

## 0.3.3 - 2026-12-19

### Fixed

- The glass keeps its full resolution while a picture under it moves on a page that keeps up (a hover lift on a light page). It dropped to half resolution a few frames into the motion and stayed there until everything stopped, so the picture still looked soft: it took normal frames for slow ones. It still steps down where frames really run long.
- Frost (`data-glass="frost"`, `Popover`, `Toolbar`) blurs what is under it. Over fine, sharp detail, such as a page of small text, it showed two or three shifted copies of it, and its shadow traced the text in more copies: it averaged a few points of the sharp picture instead of blurring it. Over soft pictures it looks as before.

## 0.3.2 - 2026-12-19

### Added

- `focusable` on `ScrollArea` (default `true`): `false` leaves the area out of the tab order, for areas of links and buttons, which Tab reaches anyway. `SideNav` sets it.

### Fixed

- A picture under the glass (`Media`, `data-glass-paint`) stays sharp while it moves (a hover lift, a dragged pane). It went soft for as long as it moved: it now reaches the GPU on its own and is only moved there. When moving pictures cover much of the surface, the ground under them is still drawn at a lower resolution while they move.
- `ScrollArea` draws its focus ring inside its edge, following its corners, in the accent colour. The area cut the ring down to a thin dark line, which looked like a dark border around a page that scrolls inside one. A click or a tap shows no ring, even when keys then scroll the area.
- A `Thread` that swells into a pill casts a shadow again, like a button of its size, growing in as it swells. A thin thread and the scrollbar thumb still cast none.

## 0.3.1 - 2026-12-19

### Changed

- `Select` shows on any background: its button is frosted (`material`, default `regular`), like its menu. The whole button lights up under the pointer and while open, instead of a smaller drop sliding inside it.
- `Select` marks the chosen option with a tick before it (`marker="check"`, the new default). `marker="fill"` gives the old look.
- A `Select` menu is at least as wide as its button, and lines up with its left edge.

### Added

- The docs ship in the package, in Markdown, for AI agents working in your project: `AGENTS.md` has the rules for using the library and a list of every page, and `docs/` has the guides, one page per component (props, events, React and Astro code) and every icon with what it means. They match the installed version.
- `marker="check"` on `Nav`, for its menus: a tick before the current item, in the text colour.
- `material` on `Nav`: blurs and veils what is behind the bar, so it shows on a photo.
- The `markdown` icon.

## 0.3.0 - 2026-12-19

### Added

- One size scale for controls: `size` `xs` (36px), `sm` (44px), `md` (56px) and `lg` (64px), rendered as `data-size`. `Button` (and `Toggle`, `ConfirmButton`, `ProgressButton`) gains `xs`; `Segmented`, `Nav`, `Select` and `PlainButton` take `size` too, and the `.lg-input` class takes `data-size`. On a touch screen an `xs` control still takes touches 44px around it.
- `Popover`, `Toolbar` and `Slider` take `size` too, on the same scale. `Toolbar` defaults to `sm` (44px; it was 48px, with 40px tools); `Slider` to `md` (56px with a 48px knob; it was 52px with a 46px knob).
- `material` on `Surface` (`thin`, `regular`, `thick`; also on `ScrollArea` and `SideNav`): the page backdrop blurred and veiled in the page colour, drawn by the glass and, before it draws, by CSS. Each tone now sets its own `--lg-page`.
- The `Material` and `Size` types, and `MATERIALS`.
- 112 new icons, for 155 in all: navigation (`close`, `menu`, `external`, chevrons and arrows), common actions (`edit`, `copy`, `download`, `settings`, `lock`, `eye`), status (`info`, `warning`, `error`, `loading`), people and messages, time and place, files, devices, text formatting and commerce.
- Every icon has a `group` and `tags`. `ICON_GROUPS` lists the groups in display order, and `findIcons(query, limit?)` finds icons by name, tag or group, best match first (`findIcons('delete')` gives `trash`).

### Changed

- `Segmented` is 56px tall at its default size, its padding included (it was 64px: 56px options plus the padding).
- `Nav`, `Select`, `PlainButton` and `.lg-input` are 44px tall by default (were 48px).

### Fixed

- A `SideNav` with rounded corners drew its glass and its scroll edges with square corners: its scroll area now takes the same corners.
- Thread glass (the scrollbar thumb, `Thread`) no longer casts a shadow.
- Labels follow the ground behind the glass they sit on, as Apple's do: a `Segmented`'s chosen option, the current item of `Nav`, `Select` and `SideNav` with the glass marker, and a `Slider`'s icon take the ink the surface picks for that glass (they kept a fixed ink, unreadable over a dark picture).
- Menus of `Nav` and `Select` are the `regular` material: over a page backdrop they frost it in the page colour, so their items read over any picture.
- `CommandMenu`'s search field showed the browser's square focus outline inside the rounded card; focus now shows as the accent line under the field.
- `ConfirmButton` turns red at once when it asks, instead of pouring red in slowly like a toggle (it read as loading). `data-glass-fill-fast` gives any glass that quick fill.
- Glass picks its labels' ink from how light the glass itself is (its milk over the ground), not the ground alone, and big glass (menus, popovers, dialogs) adapts too, judged at five points.
- Glass checks its labels' ink again after the page loads, after it scrolls, and after any change, even when nothing is moving then, and never decides before the picture behind it has loaded. Glass over a page photo could keep the ink that suited where it was before a scroll: a light label on light glass.
- Frosted glass (menus, popovers, toolbars) judges its labels' ink by how light frost really is: it is milkier than plain glass, so it kept light labels on a light panel in dark themes.
- Small glass judges its ink on what is around it too, not only the point under its middle, and counts the white tray under a `Segmented`'s options: a chosen option over a dark strip of a photo got light text on light glass.
- `Tag` keeps dark text in dark themes: its plate is always light.
- `ScrollArea` with a `ground` colour sets its text to the ink that reads on that colour (it kept the page's: light text on a white pane in a dark theme). `inkFor()` gives that ink for any colour.
- A `Slider`'s knob, while it is glass, is pale glass: over a dark picture it magnified the dark ground and its icon was lost.
- Glass no longer redraws for changes nobody can see: a menu scaling open, glass that has already faded out, or a group still settling by less than a third of a pixel. This saves work on every page, most of all in Safari.
- Removing the last picture painted under the glass (`Media`, `data-glass-paint`) left it on screen outside the glass until something else redrew the whole surface.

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
