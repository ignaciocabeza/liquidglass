# PlainButton

Buttons and text fields for forms and dialogs, styled to match the glass. They don’t need a Surface. For text fields, use the `lg-input` class.

```
import { PlainButton } from '@ignaciocabeza/liquidglass/react';
```

## Code

React:

```tsx
import { PlainButton } from '@ignaciocabeza/liquidglass/react';

<PlainButton tone="accent" onClick={buy}>Unlock, one-off</PlainButton>
```

Astro:

```astro
---
import { PlainButton } from '@ignaciocabeza/liquidglass/astro';
---
<PlainButton tone="accent">Unlock, one-off</PlainButton>
```

## Props

| Prop | Type | Description |
| --- | --- | --- |
| `size` | `'xs' \| 'sm' \| 'md' \| 'lg'` default `'sm'` | The height: 36, 44, 56 or 64 px. The `lg-input` class takes the same sizes with `data-size`. |
| `tone` | `'accent'` | Marks it as the main action, in the accent colour. |
| `dialog` | `string` | Astro only. Opens the `<dialog>` with this id. |

---

From the liquidglass docs: https://ignaciocabeza.github.io/liquidglass/components/plain-button/
