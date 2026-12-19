# Surface

The container that draws the glass. Put glass components inside it, and give it a size. Pick a ready-made tone, or set the colours as CSS custom properties.

```
import { Surface, Button } from '@ignaciocabeza/liquidglass/react';
```

## Code

React:

```tsx
import { Surface, Button } from '@ignaciocabeza/liquidglass/react';

<Surface><Button>Edit clip</Button></Surface>
```

Astro:

```astro
---
import { Surface, Button } from '@ignaciocabeza/liquidglass/astro';
---
<Surface><Button>Edit clip</Button></Surface>
```

## Props

| Prop | Type | Description |
| --- | --- | --- |
| `material` | `'thin' \| 'regular' \| 'thick'` | Makes it a frosted panel. It blurs the page backdrop set in `--lg-backdrop` and tints it with the tone’s page colour. Use `thin` for bars over media, `regular` for menus and sidebars, and `thick` for panels of text. |
| `tone` | `'sky' \| 'dusk' \| 'mint' \| 'night'` default `'sky'` | A ready-made set of background and accent colours. |
| `as` | `element` default `'div'` | The HTML element to render. |
| `options` | `{ maxScale?: number; reducedMotion?: boolean }` | React only. It is read once, when the Surface mounts. `maxScale` limits how many device pixels per CSS pixel the glass is drawn at, 2 by default. `reducedMotion` makes changes happen at once instead of animating. By default it follows the user’s reduced-motion setting. |
| `--lg-ground-1/2/3` `--lg-accent` `--lg-danger` `--lg-thread` `--lg-shadow` | `CSS` | The colours the glass uses. `--lg-ground-1/2/3` are the background colours behind it. You can change them at any time. |

---

From the liquidglass docs: https://ignaciocabeza.github.io/liquidglass/components/surface/
