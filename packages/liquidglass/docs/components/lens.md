# Lens

A round glass lens that magnifies the background and the pictures under it. Place it by its centre. When you move it, it slides to the new place.

```
import { Lens } from '@ignaciocabeza/liquidglass/react';
```

## Code

React:

```tsx
import { Lens } from '@ignaciocabeza/liquidglass/react';

<Lens x={220} y={150} size={110} />
```

Astro:

```astro
---
import { Lens } from '@ignaciocabeza/liquidglass/astro';
---
<Lens x={220} y={150} size={110} />
```

## Props

| Prop | Type | Description |
| --- | --- | --- |
| `x / y` | `number` | Its centre, in px from the surface’s top left corner. |
| `size` | `number` default `96` | Its diameter, in px. |

---

From the liquidglass docs: https://ignaciocabeza.github.io/liquidglass/components/lens/
