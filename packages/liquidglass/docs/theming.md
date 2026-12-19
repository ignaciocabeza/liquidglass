# Theming and tokens

Pick a ready-made `tone`, or set the colours as CSS custom properties on any surface.

```
import { Surface } from '@ignaciocabeza/liquidglass/react';
```

## Code

React:

```tsx
import { Surface } from '@ignaciocabeza/liquidglass/react';

<Surface tone="sky">…</Surface>
```

Astro:

```astro
---
import { Surface } from '@ignaciocabeza/liquidglass/astro';
---
<Surface tone="sky">…</Surface>
```

## Using colour

- Tint only the main action, with one filled button such as Buy or View bag. When everything is tinted, nothing stands out.
- Put colour in the content, not in the glass. The glass takes its colour from what is behind it.

More in [Guidelines](https://ignaciocabeza.github.io/liquidglass/guidelines/#tint).

## Foundations

The design tokens are all CSS custom properties. The colours below are the ones the playground above uses.

### Colour

- **Ground 1** `--lg-ground-1` #E3EFF7
- **Ground 2** `--lg-ground-2` #BED8EA
- **Ground 3** `--lg-ground-3` #8FB6D2
- **Ink** `--lg-ink` #10202C
- **Accent** `--lg-accent` #095C99
- **Thread** `--lg-thread` #2678B5
- **Danger** `--lg-danger` #C22B1C
- **Shadow** `--lg-shadow` #245E91
- **Text yellow** `--lg-yellow` #FFD84D
- **Page** `--lg-page` #F4F7F9

### Type, radius and size

### Title

M PLUS Rounded 1c, 700. You load the font yourself: see Getting started.

### Button text

16 px, 500

### Small label

13 px, 500

### Radius 10

Clip · `--lg-radius-clip`

### Radius 20

Selection pane · `--lg-radius-pane`

### Radius 22

Picture, menu · `--lg-radius-panel`

### Radius 28

Button · `round`

### Height 56

Button · `--lg-size`

### Height 48

Clip strip

### Height 40

Toolbar button

### Height 26

Thread, as a pill

## Effects

Set these on a surface, or on `:root` for every surface. Turn effects off for a calmer look, such as in an editor.

| Property | What it does |
| --- | --- |
| `--lg-milk` | How milky the glass is. `auto`, the default, makes it lighter over a light background and darker over a dark one. A number sets it, from 0 for clear to 1 for milky. |
| `--lg-lean: none` | Stops the glass from leaning toward the pointer. Its highlight stays in place. |
| `--lg-glow: none` | Stops the glass from lighting up when it is pressed. |
| `--lg-ink-flip: none` | Labels keep the tone's text colour, instead of turning light or dark to suit what is behind them. |
| `--lg-clear-dim` | How much small clear glass dims a bright picture under it, so its symbols stay readable. It goes from 1, the default, to 0. Big clear glass, and frames such as `Pane`, never dim. |
| `--lg-recede: none` | Stops the glass from turning duller while the window is in the background. |

---

From the liquidglass docs: https://ignaciocabeza.github.io/liquidglass/theming/
