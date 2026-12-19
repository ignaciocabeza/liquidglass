# Tag

A small frosted label for values and hints, such as the length of a clip. It does not need a Surface.

```
import { Tag } from '@ignaciocabeza/liquidglass/react';
```

## Code

React:

```tsx
import { Tag } from '@ignaciocabeza/liquidglass/react';

<Tag>11.4 s</Tag>
```

Astro:

```astro
---
import { Tag } from '@ignaciocabeza/liquidglass/astro';
---
<Tag>11.4 s</Tag>
```

## Props

| Prop | Type | Description |
| --- | --- | --- |
| `round` | `boolean` | Makes it a circle, for an icon. |
| `tone` | `'accent'` | Fills it with the accent colour. |

---

From the liquidglass docs: https://ignaciocabeza.github.io/liquidglass/components/tag/
