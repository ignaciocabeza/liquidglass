# Getting started

## Install

npm:

```bash
npm install @ignaciocabeza/liquidglass
```

pnpm:

```bash
pnpm add @ignaciocabeza/liquidglass
```

yarn:

```bash
yarn add @ignaciocabeza/liquidglass
```

bun:

```bash
bun add @ignaciocabeza/liquidglass
```

## Usage

React:

```tsx
import '@ignaciocabeza/liquidglass/styles.css';
import { Surface, Button, Toggle, Icon } from '@ignaciocabeza/liquidglass/react';

export function Player() {
  const [muted, setMuted] = useState(false);
  return (
    <Surface style={{ padding: 24 }}>
      <Button shape="round" aria-label="Play"><Icon name="play" /></Button>
      <Toggle shape="round" aria-label="Mute" pressed={muted} onPressedChange={setMuted}>
        <Icon name="silent" />
      </Toggle>
    </Surface>
  );
}
```

The Astro components render plain HTML, and `Surface` loads one small script. You don't need a UI framework.

Astro:

```astro
---
import { Surface, Button, Toggle, Icon } from '@ignaciocabeza/liquidglass/astro';
---
<Surface style="padding:24px">
  <Button shape="round" aria-label="Play"><Icon name="play" /></Button>
  <Toggle shape="round" aria-label="Mute"><Icon name="silent" /></Toggle>
</Surface>

<script>
  document.addEventListener('lg-change', (e) => console.log(e.detail));
</script>
```

Use the CSS classes and data attributes directly. This also works with Vue, Svelte or server-rendered pages.

Plain HTML:

```html
<link rel="stylesheet" href="/node_modules/@ignaciocabeza/liquidglass/dist/liquidglass.css">
<div class="lg-surface" data-glass-surface style="padding:24px">
  <button class="lg-button" data-glass>Edit clip</button>
  <button class="lg-button" data-glass data-shape="round"
          data-lg="toggle" aria-pressed="false" aria-label="Mute">🔇</button>
</div>
<script type="module">import '@ignaciocabeza/liquidglass/auto';</script>
```

## Data attributes

Every component is built from these attributes. You can also use them on your own elements.

```ini
data-glass="glass|frost|clear|lens|thread"  a drop under this element
data-glass-group (data-glass-merge="10")   drops inside merge when close
data-glass-anchor                         hidden drops shrink into this one
data-glass-hidden                         the drop shrinks and fades out
aria-pressed="true" / data-glass-fill     fills it with colour
data-glass-tone="danger"                  fills it red
data-glass-paint                          painted under the glass (img, video, canvas)
data-glass-live                           a canvas you draw on: sent to the GPU every frame
data-glass-key="name"                     a new element takes over the drop of one with the same key
data-glass-dim="0"                        clear glass that doesn't dim the picture (a frame)
--lg-ground-1/2/3, --lg-accent, …         the theme
```

A group draws up to 16 glass shapes. If it has more, it logs a warning in the console and leaves the rest out.

## From a script

Each surface element has a `Surface` object. `Surface.of(element)` returns it, and `Surface.mount(element)` creates one.

### Glass your app draws itself

An app that draws on a canvas, such as a chart, a game, a map or a timeline, can give the surface glass shapes without an element for each one. Shapes with the same `group` name merge into one piece of glass. Set `group` to an element with `data-glass-group` to make a shape part of that element's glass.

```js
import { Surface } from '@ignaciocabeza/liquidglass';

const surface = Surface.of(document.querySelector('.lg-surface'));
const stop = surface.draw(() => [
  { x: 40, y: 200, width: 120, height: 36, group: 'bars' },
  { x: 150, y: 200, width: 80, height: 36, group: 'bars' },
  { x: playheadX - 20, y: 180, width: 40, height: 80, kind: 'lens', radius: 20, magnify: true },
]);
surface.wake(); // after changing what it returns (every frame while it moves)
stop();         // removes it
```

Positions are in CSS pixels from the surface's top left corner. A shape also takes `radius`, `kind`, `merge`, `fill`, `red`, `pale`, `level` and `magnify`.

### Moving glass from one control to the next

When a row of buttons changes with context, give a new button the same `data-glass-key` as the button it replaces. The new button takes over the old button's glass. The glass then moves to its new place, instead of disappearing and appearing again.

```html
<div data-glass-group>
  <button data-glass data-glass-key="first">Edit clip</button>
</div>
<!-- later, in its place -->
<div data-glass-group>
  <button data-glass data-glass-key="first">Volume</button>
</div>
```

### Waiting for the glass to stop moving

`await surface.settled()` resolves once all the glass has stopped moving, even while a video plays under it. The surface also fires `lg-rest` each time the glass stops. Use them before you take a screenshot.

```js
await surface.settled();
await page.screenshot(); // in a browser test
```

### Updating a canvas

After you draw on a canvas marked `data-glass-paint`, call `surface.repaint(canvas)` so the glass shows the change. A playing video, or a canvas marked `data-glass-live`, updates by itself on every new frame, at full sharpness.

## Font

The components were designed with the M PLUS Rounded 1c font, which is free under the SIL Open Font License. The library does not load it. Load it yourself, for example from Fontsource, or set `--lg-font` to your own font.

## WebGL fallback

Without WebGL, and before the scripts run, every component shows a plain frosted look. When the user prefers reduced motion, changes happen at once instead of animating.

## Photo credits

The photos in these docs are from [Unsplash](https://unsplash.com/?utm_source=liquidglass&utm_medium=referral), and are free to use under the Unsplash License.

- [Seashore during golden hour](https://unsplash.com/photos/seashore-during-golden-hour-KMn4VEeEPR8?utm_source=liquidglass&utm_medium=referral) by [Sean Oulashin](https://unsplash.com/@oulashin?utm_source=liquidglass&utm_medium=referral)
- [Green hills with forest under a cloudy sky](https://unsplash.com/photos/green-hills-with-forest-under-cloudy-sky-during-daytime--SO3JtE3gZo?utm_source=liquidglass&utm_medium=referral) by [Claudio Testa](https://unsplash.com/@claudiotesta?utm_source=liquidglass&utm_medium=referral)
- [Hills and mountains at sunset](https://unsplash.com/photos/hills-and-mountains-at-sunset-with-orange-sky-XUGJ1pIIaIo?utm_source=liquidglass&utm_medium=referral) by [Philipp Hubert](https://unsplash.com/@philipphubert?utm_source=liquidglass&utm_medium=referral)
- [Snow mountain under stars](https://unsplash.com/photos/snow-mountain-under-stars-phIFdC6lA4E?utm_source=liquidglass&utm_medium=referral) by [Benjamin Voros](https://unsplash.com/@vorosbenisop?utm_source=liquidglass&utm_medium=referral)

---

From the liquidglass docs: https://ignaciocabeza.github.io/liquidglass/start/
