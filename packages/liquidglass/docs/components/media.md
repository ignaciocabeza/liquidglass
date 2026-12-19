# Media + Tray

An image, video or canvas that the glass over it bends. Put it inside a Surface, under your glass controls. For a canvas you draw on every frame, set `live`.

```
import { Media } from '@ignaciocabeza/liquidglass/react';
```

## Code

React:

```tsx
import { Media } from '@ignaciocabeza/liquidglass/react';

<Media
  src="/beach.jpg"
  alt="A beach"
  style={{ width: 380, height: 214, borderRadius: 22, objectFit: 'cover' }}
/>
```

Astro:

```astro
---
import { Media } from '@ignaciocabeza/liquidglass/astro';
---
<Media
  src="/beach.jpg"
  alt="A beach"
  style="width:380px;height:214px;border-radius:22px;object-fit:cover"
/>
```

## Props

| Prop | Type | Description |
| --- | --- | --- |
| `as` | `'img' \| 'video' \| 'canvas'` default `'img'` | The element to render. |
| `shadow` | `boolean` default `true` | Adds a soft shadow under it. |
| `spring` | `boolean` default `true` | Animates it to a new size or position, instead of jumping. |
| `live` | `boolean` | For a canvas you draw on every frame. The glass shows each new frame at full sharpness. A playing video does this by itself. |

---

From the liquidglass docs: https://ignaciocabeza.github.io/liquidglass/components/media/
