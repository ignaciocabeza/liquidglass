# Plate

A background for text on pictures and video, so the text stays readable. It is blue with white text, or pale with dark text. It is plain CSS and does not need a Surface.

```
import { Plate } from '@ignaciocabeza/liquidglass/react';
```

## Code

React:

```tsx
import { Plate } from '@ignaciocabeza/liquidglass/react';

<Plate>Day one</Plate>
```

Astro:

```astro
---
import { Plate } from '@ignaciocabeza/liquidglass/astro';
---
<Plate>Day one</Plate>
```

## Props

| Prop | Type | Description |
| --- | --- | --- |
| `tone` | `'blue' \| 'pale'` default `'blue'` | Blue glass with white text, or pale glass with dark text. |

---

From the liquidglass docs: https://ignaciocabeza.github.io/liquidglass/components/plate/
