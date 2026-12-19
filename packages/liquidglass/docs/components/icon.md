# Icon

A set of line icons that take the text colour. Icons are decorative, so give the button around them an accessible name. In plain HTML, `iconSvg(name)` returns the SVG as a string.

```
import { Icon } from '@ignaciocabeza/liquidglass/react';
```

## Code

React:

```tsx
import { Icon } from '@ignaciocabeza/liquidglass/react';

<Icon name="play" />
```

Astro:

```astro
---
import { Icon } from '@ignaciocabeza/liquidglass/astro';
---
<Icon name="play" />
```

## Props

| Prop | Type | Description |
| --- | --- | --- |
| `name` | `IconName` | The icon’s name, from the list below. |
| `size` | `number` default `22` | The width and height, in px. |

---

From the liquidglass docs: https://ignaciocabeza.github.io/liquidglass/components/icon/
