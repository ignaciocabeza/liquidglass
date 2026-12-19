# GlassText

One line of text with glass letters that bend the picture behind them. Put it on a Surface over a picture. Screen readers read the text as usual, and without WebGL it shows as frosted text.

```
import { Surface, Media, GlassText } from '@ignaciocabeza/liquidglass/react';
```

## Code

React:

```tsx
import { Surface, Media, GlassText } from '@ignaciocabeza/liquidglass/react';

<Surface>
  <Media src="/hills.jpg" alt="" />
  <GlassText style={{ fontSize: 130 }}>9:41</GlassText>
</Surface>
```

Astro:

```astro
---
import { Surface, Media, GlassText } from '@ignaciocabeza/liquidglass/astro';
---
<Surface>
  <Media src="/hills.jpg" alt="" />
  <GlassText style="font-size: 130px">9:41</GlassText>
</Surface>
```

## Props

| Prop | Type | Description |
| --- | --- | --- |
| `children` | `string` | The text, on one line. |
| `font-size / font-weight` | `CSS` default `— / 800` | Its size and weight. Big, bold letters show the glass best. |

---

From the liquidglass docs: https://ignaciocabeza.github.io/liquidglass/components/glass-text/
