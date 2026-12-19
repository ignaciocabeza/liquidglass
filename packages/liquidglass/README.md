# liquidglass

A UI library inspired by Apple's Liquid Glass, for **React**, **Astro** and plain HTML.
[Live demo](https://ignaciocabeza.github.io/liquidglass/).

Each glass element gets a *drop*: a rounded shape of glass drawn under it.

- **WebGL glass.** One WebGL context for the whole page draws the drops. Each drop refracts, blurs
  or magnifies the background under it, including pictures, video and canvases you mark.
- **Native elements.** Buttons are `<button>`, sliders are `<input type="range">`. The glass is
  drawn under them, so keyboards, forms and screen readers work as usual.
- **Animated.** Drops follow their element with a spring animation when the layout changes. Drops
  in a group merge when they come close, and hidden drops shrink into an anchor drop and grow back
  out of it.
- **Fallback.** Without WebGL, or before scripts run, every component shows a plain frosted look.
  Reduced motion is respected.
- **Small.** No runtime dependencies. Minified and gzipped: about 16 kB of JS for the core, 5.5 kB
  more for the React components, and 4.5 kB of CSS.

```sh
npm install @ignaciocabeza/liquidglass
```

## React

React 18 or 19. The components are client components (`'use client'`), ready for Next.js.

```tsx
import '@ignaciocabeza/liquidglass/styles.css';
import { useState } from 'react';
import { Surface, Button, Toggle, Slider, Icon } from '@ignaciocabeza/liquidglass/react';

export function Player() {
  const [muted, setMuted] = useState(false);
  const [volume, setVolume] = useState(60);
  return (
    <Surface style={{ padding: 24, display: 'flex', gap: 12 }}>
      <Button shape="round" aria-label="Play"><Icon name="play" /></Button>
      <Toggle shape="round" aria-label="Mute" pressed={muted} onPressedChange={setMuted}>
        <Icon name="silent" />
      </Toggle>
      <Slider label="Volume" icon="volume" value={volume} onValueChange={setVolume} />
    </Surface>
  );
}
```

## Astro

Native `.astro` components that render plain HTML. `Surface` loads one small script
(`@ignaciocabeza/liquidglass/auto`) that draws the glass and adds the components' behaviour. The stylesheet is
imported for you.

```astro
---
import { Surface, Button, Toggle, Slider, Icon } from '@ignaciocabeza/liquidglass/astro';
---
<Surface style="padding:24px;display:flex;gap:12px">
  <Button shape="round" aria-label="Play"><Icon name="play" /></Button>
  <Toggle shape="round" aria-label="Mute"><Icon name="silent" /></Toggle>
  <Slider label="Volume" icon="volume" value={60} />
</Surface>

<script>
  // Components report changes with DOM events.
  document.addEventListener('lg-change', (e) => console.log(e.target, e.detail));
</script>
```

The React components also work in Astro through `@astrojs/react`, and both can share a page.

## Plain HTML, Vue, Svelte…

The glass is driven by data attributes, so any framework that renders HTML can use it:

```html
<link rel="stylesheet" href="/node_modules/@ignaciocabeza/liquidglass/dist/liquidglass.css" />
<div class="lg-surface" data-glass-surface style="padding:24px">
  <button class="lg-button" data-glass>Edit clip</button>
  <button class="lg-button" data-glass data-shape="round" data-lg="toggle"
          aria-pressed="false" aria-label="Mute">🔇</button>
</div>
<script type="module">
  import '@ignaciocabeza/liquidglass/auto';
</script>
```

Or mount it yourself:

```js
import { Surface, enhance } from '@ignaciocabeza/liquidglass';
const surface = Surface.mount(document.querySelector('#editor')); // null without WebGL
enhance(document); // data-lg behaviours
```

### Glass your app draws itself

Glass usually comes from elements, but an app drawn on a canvas (a chart, a game, a map, an editor's
timeline) can hand the surface shapes instead, with no element under each one:

```js
const stop = surface.draw(() => [
  { x: 40, y: 200, width: 120, height: 36, group: 'bars' }, // same group: they run together
  { x: 150, y: 200, width: 80, height: 36, group: 'bars' },
  { x: playheadX - 20, y: 180, width: 40, height: 80, kind: 'lens', radius: 20, magnify: true },
]);
surface.wake(); // after changing what it returns (every frame while it moves)
stop(); // removes it
```

Coordinates are CSS pixels from the surface's top left corner. A shape can join an element group's glass
with `group: groupElement`; it also takes `radius`, `kind`, `merge`, `fill`, `red`, `pale`, `level` and
`magnify`.

### Waiting for the glass to rest

`await surface.settled()` resolves once every drop has stopped moving, even while a video plays under
them; the surface also fires `lg-rest` each time it comes to rest. Use it before a screenshot.

## Components

Every component has a page with a playground (change its props, copy the React or Astro code) and its props in the [docs](https://ignaciocabeza.github.io/liquidglass/). Every component exists in both `@ignaciocabeza/liquidglass/react` and `@ignaciocabeza/liquidglass/astro` with the same name.

| Component | What it is |
| --- | --- |
| `Surface` | The container the glass is drawn in. Give it a size; put every glass component inside it. `tone`: `sky` (default), `dusk`, `mint`, `night`. `material`: `thin`, `regular`, `thick` (see [Materials](#materials)). |
| `Button` | A button (or link, with `href`) on a drop. `shape` `pill`/`round`, `size` `xs`/`sm`/`md`/`lg`, `kind` `glass`/`frost`/`clear`, `pale`, `disabled`, `fill`. |
| `Toggle` | A button with an on and off state: when on, the drop fills with colour from the bottom and the label turns white. React: `pressed`/`defaultPressed`/`onPressedChange`, `onContent`. Astro: `pressed`, `slot="on"`. |
| `ConfirmButton` | A delete button that needs two presses: the first widens it and fills it red, the second confirms. React `onConfirm`; Astro event `lg-confirm`. |
| `ProgressButton` | A button that shows progress: it becomes a circle that fills with colour. React `progress={null \| 0..1 \| 'done'}`; Astro `setProgress(el, value)`. |
| `Group` | Merges the drops of its children into one shape when they are close. `merge`, `runny`, `flood`. |
| `Expand` | A button that opens into a row of buttons ("Add"). With `replace`, the trigger is replaced by its items ("Edit clip"). |
| `Popover` + `MenuItem` | A round button whose frosted glass grows into a menu panel. It opens below when it fits and above when it doesn't (`side="auto"`). |
| `Nav` | A navigation bar: the current page on a filled drop, a drop that moves to the hovered link, and menus that grow out of their trigger as glass cards. `size` (default `sm`). |
| `Select` | A dropdown: a frosted pill showing the chosen option, with a glass card of options that grows out of it; a tick marks the chosen one. `size` (default `sm`), `material` (default `regular`), `marker` (default `check`). |
| `SideNav` | A side navigation: links in sections in a scrolling list, the current page on a filled drop, a drop that follows the hovered link. |
| `CommandMenu` | A ⌘K menu: a dialog that searches your pages and actions; the arrow keys move the selection through the matches. |
| `ScrollArea` | Native scrolling with a glass scrollbar: a slim tinted thumb with a glass rim that grows a little when hovered or dragged. Set `ground` to your page's background colour to blend it in. |
| `Segmented` | Choose one of several options: a drop slides to the chosen option and takes its shape (`thumb: [w, h]`). `size` (default `md`). A radio group for assistive tech. |
| `Slider` | A native range input with a thin glass track and a round knob that merge where they touch. |
| `Switch` | An on/off switch (`role="switch"`) whose solid knob lifts into glass while you press or drag it. |
| `GlassText` | One line of text made of glass, like the lock-screen clock: its letters bend the picture behind them. |
| `Timeline` | Video clips painted under the glass, a playhead that magnifies them, and handles to trim the clip under it. |
| `Sound` | An audio clip on the timeline: its waveform (`peaks`) in a glass pill; the part that has `played` is drawn fully opaque, the rest faded; `pressed` fills it with colour. |
| `Take` | A recording indicator: a circle with a camera `stream` (or a microphone icon), a ring that grows with the sound `level`, and a `count`down. Pair it with `listenLevel(stream, cb)`. |
| `Thread` | A thin coloured line that shows where an item (a title, a sticker) appears on the timeline. It grows into a glass pill when hovered, `active` or `pressed`. |
| `Pane` | A clear glass frame around an object on a picture: select it, drag it, and resize it from its corner handle. `shape` `rounded`/`circle`/`square`; `width`/`height` for an empty pane over something the app draws; `bounds` keeps it on the picture. |
| `Toolbar` + `Tool` | A frosted bar of small tools with an optional menu that grows out of it (like a text toolbar with a font menu). The menu opens where there is room (`menuSide="auto"`). |
| `Lens` | A round lens that magnifies what is under it. |
| `DropZone` | A file drop area that fills with colour while files are dragged over it. |
| `Media` | An `img`, `video` or `canvas` painted under the glass, so drops bend it (`live` for a canvas you draw on). |
| `Tray` | A light background panel under other glass. |
| `Tag`, `Plate` | Small frosted labels; glass behind text on a picture. |
| `Dialog`, `Notice`, `PlainButton` | A modal that grows out of the button that opened it and shrinks back into it, a message bar, and plain buttons that match the glass. |
| `Icon` | One of 155 line icons (`play`, `trash`, `settings`, `user`, `calendar`, …). See [Icons](#icons). |

### Sizes

Controls share one size scale, set with `size` (rendered as `data-size`):

| `size` | Height | Default on |
| --- | --- | --- |
| `xs` | 36px | |
| `sm` | 44px | `Nav`, `Select`, `PlainButton` (and the `.lg-input` class) |
| `md` | 56px | `Button` (and `Toggle`, `ConfirmButton`, `ProgressButton`), `Segmented` |
| `lg` | 64px | |

The height is the whole control: a `Segmented` of size `md` is 56px with its padding. On a touch
screen (`pointer: coarse`), `xs` controls keep their look but reach for touches 44px around them.
`Switch`, `Slider`, `Tool` and `SideNav` have their own sizes.

### Icons

The set has 155 icons, 24×24, drawn as lines with round ends in `currentColor`. `ICONS` holds them
by name. Each icon has a `group` (one of `ICON_GROUPS`, such as `Actions`, `Media` or `Devices`) and
a few `tags`: other words for it and what it is used for (`trash` has `delete`, `remove`, `bin`).

`findIcons(query, limit?)` returns the names that match a search, best first: an exact name, then a
name that starts with the word, an exact tag, a tag that starts with it, the group, and finally a
match anywhere. Every word of the query must match. An empty query returns every icon.

```ts
import { findIcons, iconSvg } from '@ignaciocabeza/liquidglass';

findIcons('delete'); // ['trash']
findIcons('volume up'); // ['sound']
iconSvg('settings', 20); // '<svg …>' for innerHTML or Astro's set:html
```

## Data attributes

Every component is made of these, and you can use them on your own elements inside a surface.

| Attribute | Effect |
| --- | --- |
| `data-glass="glass\|frost\|clear\|lens\|thread"` | A drop of that kind under this element. |
| `data-glass-group` (+ `data-glass-merge`, `data-glass-runny`, `data-glass-flood`) | Drops inside merge into one shape when close. A group draws up to 16 drops (it warns past that). |
| `data-glass-anchor` | Hidden drops of the group shrink into this one. |
| `data-glass-hidden` (`="keep"` keeps its place in the layout) | The drop shrinks and fades out, and so does its label. |
| `aria-pressed` / `aria-checked` / `aria-selected`, or `data-glass-fill="0..1"` | Fills the drop with the accent colour. `data-glass-fill="off"` never fills. |
| `data-glass-tone="danger"` | Fills with the danger colour. |
| `data-glass-pale`, `data-glass-radius`, `data-glass-inset`, `data-glass-size="w,h"` | Paler glass; overrides for its radius, inset and size. |
| `data-glass-spring="soft\|stiff\|slow\|bouncy\|pull,drag"` | The spring used to animate it. |
| `data-glass-solo` | Never merges with the other drops of its group. |
| `data-glass-dim="0..1"` | On a group or drop of clear glass: how much it dims bright pictures under it (default 1). `0` for a frame around content, as on `Pane`. |
| `data-glass-key="name"` | A new element with the same key takes over the drop of one that left, so the glass flows from the old place to the new one (a row of buttons that changes with context) instead of melting and growing again. |
| `data-glass-paint` (+ `data-glass-shadow="none"`, `data-glass-live`) | Painted on the background under the glass: images, video, canvases, coloured boxes. A playing video, or a canvas marked live, is sent to the GPU itself, at full sharpness, only when it shows a new frame. A still picture is too while it moves, so it stays sharp. |
| `data-glass-tray` | A light background panel. |

An element with a drop moves with its drop, so the glass sets its inline `translate`,
`opacity`, `filter` and `visibility`. Don't position such an element with `translate` in your CSS:
use `top`/`left` or margins instead.

Behaviours for pages without a framework (`@ignaciocabeza/liquidglass/auto` or `enhance()`): `data-lg="toggle"`,
`"confirm"`, `"expand"`, `"segmented"`, `"slider"`, `"progress"`, `"dropzone"`, `"timeline"`;
`data-lg-radio`; `data-lg-dialog="id"`; `data-lg-dismiss`. They report changes with bubbling events:
`lg-change`, `lg-confirm`, `lg-toggle`, `lg-files`, `lg-seek`, `lg-trim`, `lg-move`, `lg-resize`,
`lg-select`, `lg-dismiss`.

## Theming

Set CSS custom properties on a surface, or use `tone`. You can change them at any time; after changing
them on an ancestor (a `data-theme` on `<html>`), call `refreshTheme()` from `@ignaciocabeza/liquidglass`.

```css
.my-surface {
  --lg-ground-1: #fdf1e7;  /* the background gradient, light to dark */
  --lg-ground-2: #f6cfa9;
  --lg-ground-3: #e08c62;
  --lg-accent: #b4441f;    /* the fill colour: toggles, progress, drop areas */
  --lg-accent-ink: #b4441f; /* the accent as text on the ground (default: --lg-accent) */
  --lg-marker-ink: #b4441f; /* the current item's text on a glass marker (default: --lg-accent) */
  --lg-danger: #c22b1c;
  --lg-thread: #c2602f;    /* timeline item lines and the scrollbar */
  --lg-shadow: #7a3416;    /* the tint of drop shadows */
  --lg-ink: #10202c;
  --lg-font: "M PLUS Rounded 1c", system-ui, sans-serif;
}
```

### A photo behind the whole page

Set `--lg-backdrop` to a picture and every surface without its own `tone` shows the part of it behind
the surface and refracts it. The picture is uploaded to the GPU once and shared; scrolling only
moves the part each surface shows. Use the same picture, fixed, as the page background so the glass and
the page match:

```css
body {
  --lg-backdrop: url("/images/beach.jpg");
  background: url("/images/beach.jpg") center / cover fixed;
}
.panel { --lg-backdrop: none; } /* glass here keeps its own background */
```

Put text on frosted panels over the photo, and keep the refracting glass for controls and navigation.

### Materials

A panel with `material` shows the page backdrop blurred and veiled in the page colour (`--lg-page`),
like Apple's materials: `thin` (12px blur, 35% veil), `regular` (28px, 60%) or `thick` (40px, 86%).
Each tone sets its own `--lg-page`, so a material suits every tone; set `--lg-page` to your page's
colour. Until the glass draws (and without WebGL) the panel shows the same frost with CSS
`backdrop-filter`, so the page itself should show the backdrop picture, as above.

```tsx
<Surface material="regular" className="sidebar">…</Surface>
<SideNav material="thin" sections={sections} />
```

Without `material`, `--lg-backdrop-blur` (px) and `--lg-backdrop-veil` (a colour with alpha) set the
frost by hand.

The look was designed with **M PLUS Rounded 1c** (SIL Open Font License). Load it yourself
(for example from Fontsource) or set `--lg-font` to your own.

## How it works

`Surface` puts a canvas behind its children. Each frame, it measures every `[data-glass]`
element, moves its drop (a rounded box) towards it with a spring, and draws the drops with a fragment shader:
a smooth minimum joins drops that come close, and each kind of glass offsets, blurs or magnifies
the background behind it (the gradient plus anything marked `data-glass-paint`). Frost reads a blurred
copy of that background (about 10px), so small text under a frosted panel shows as a soft blur. All surfaces
on a page share one offscreen WebGL context and copy their pixels into their own canvas, so a page
can hold dozens of them. A surface stops drawing when nothing moves and when it is off screen. If frames
run long during an animation, the glass is drawn at a lower resolution until the motion stops; on a page
that keeps up, it stays at full resolution.

## Accessibility

- The real controls stay on top: buttons, links, radios, range inputs, `<dialog>`.
- Toggles use `aria-pressed`, the segmented control is a radio group, sliders have labels and
  `aria-valuetext`, menus close on Escape and return focus to their button.
- `prefers-reduced-motion` turns springs into instant moves and stops ripples; menus and dialogs appear without the grow animation.
- `prefers-reduced-transparency` makes the glass nearly solid (and is applied the moment it changes).
- `prefers-contrast: more` strengthens the glass rim, draws an edge line, and makes secondary text as strong as the main text.
- Without WebGL the components fall back to plain frosted CSS.

## Apple's Liquid Glass guidelines

The look follows Apple's [Adopting Liquid Glass](https://developer.apple.com/documentation/technologyoverviews/adopting-liquid-glass)
and the HIG [Materials](https://developer.apple.com/design/human-interface-guidelines/materials) page:

- Glass is a layer for controls and navigation that floats above content. `Nav`, `SideNav`, `Toolbar`,
  `Popover`, `Select`, `CommandMenu` and the buttons belong there.
- Shapes morph and merge (`Group`); menus and dialogs grow out of their button and shrink back into it.
- `--lg-milk: auto` (the default) makes glass lighter over a light background and darker over a dark one, like
  Apple's regular glass. `frost` is the regular variant for text-heavy pieces, and for panels over text or busy pictures; `clear` is for controls over
  photos and video, and dims itself over bright parts (Apple suggests 35%).
- A slider's knob and a switch's knob are solid at rest and turn into glass while you use them.
- Filled glass is tinted, not painted: the accent becomes a tone that follows the brightness behind it,
  so content still shows through.
- A press lights the glass from within, starting under the pointer and spreading to nearby glass; while
  you use the glass, its highlight turns toward the pointer.
- Shadows adapt: light over plain ground, stronger over pictures and video.
- Big glass (menus, sidebars) reads as a thicker material: deeper shadow, stronger lensing, and colour from
  nearby content spilling onto it. Small glass (bars, buttons) flips its ink light or dark to suit what is
  behind it; big glass keeps its tone's.
- Clear glass over pictures and video dims just around itself, so small controls stay legible. Big clear
  glass, and frames around content such as `Pane`, show the picture as it is (`--lg-clear-dim` sets how much
  small clear glass dims, 0 to 1).
- Knobs in use magnify what is under them, so you can read the exact value.
- For a calmer surface, turn effects off: `--lg-lean: none` (glass leaning toward the mouse),
  `--lg-glow: none` (light from within on a press), `--lg-ink-flip: none` (labels keep their tone's ink).
- When the window is in the background its glass recedes (`--lg-recede: none` turns that off). With
  `data-glass-tilt` on a surface, the light also follows how the device is held.
- Swap the children of a `Group` and the glass morphs from one set of controls to the other. A `SideNav`
  with `compact` becomes a tab bar, and the current item's glass travels to its tab.
- Tint only the primary action (one filled button, such as Buy or View bag). When everything is tinted
  nothing stands out; put colour in the content instead.
- At rest (when a screen first shows), keep content clear of the glass: move or scale it so nothing sits
  under a bar or button until the person scrolls.
- Glass that appears or leaves on its own materializes: its lensing ramps up or down in place, rather
  than fading or shrinking.
- A scroll area has Apple's soft scroll edge: content blurs and fades near an edge when there is more to
  scroll past it. `edge={false}` turns it off for one `ScrollArea` or `SideNav`; `--lg-scroll-edge: 0px` turns
  it off everywhere (it is the edge's depth, 48px by default), and `--lg-scroll-edge-blur` sets the blur.
  `edge="hard"` is one even band for pinned headers; over a dark ground the edge dims instead (`edge="dim"`).
- Nested corners are concentric: an inner radius is its container's less the space between them.
- Use glass sparingly, for the most important controls, and avoid stacking glass on glass.

Apple keeps glass out of the content layer. `Media`, `Pane`, `Lens`, `Plate`, `Timeline` and `Thread`
put glass in the content on purpose: they come from a video editor, where the timeline and the
text on the picture are the tools. Use them where your content is the thing being edited.

## Docs for AI agents

The package includes its docs in Markdown. An AI agent working in your project can read `node_modules/@ignaciocabeza/liquidglass/AGENTS.md` (the rules and a list of every page) and the pages in `docs/`. They match the version you installed. The website has the same docs at [`llms.txt`](https://ignaciocabeza.github.io/liquidglass/llms.txt), and every page is also a `.md` file.

## Browser support

Any browser with WebGL 1 for the glass (all current browsers). Others get the CSS fallback.

## License

MIT
