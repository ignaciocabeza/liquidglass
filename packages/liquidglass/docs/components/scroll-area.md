# ScrollArea

A scrolling area with a slim glass scrollbar in place of the browser’s. The content scrolls as usual with the wheel, touch, keys and screen readers. Press the track to scroll by a page.

```
import { ScrollArea } from '@ignaciocabeza/liquidglass/react';
```

## Code

React:

```tsx
import { ScrollArea } from '@ignaciocabeza/liquidglass/react';

<ScrollArea
  ground="#ffffff"
  label="Clips"
  style={{ height: 260, borderRadius: 20 }}
>
  {clips.map((c) => <ClipRow key={c.id} clip={c} />)}
</ScrollArea>
```

Astro:

```astro
---
import { ScrollArea } from '@ignaciocabeza/liquidglass/astro';
---
<ScrollArea
  ground="#ffffff"
  label="Clips"
  style="height:260px;border-radius:20px"
>
  {clips.map((c) => <li>{c.name}</li>)}
</ScrollArea>
```

## Props

| Prop | Type | Description |
| --- | --- | --- |
| `material` | `'thin' \| 'regular' \| 'thick'` | Makes the area a frosted panel over the page backdrop, like `material` on Surface. Don’t use it with `ground`. |
| `edge` | `boolean \| 'soft' \| 'hard' \| 'dim'` default `true` | Fades content where it reaches an edge with more content past it. `soft` blurs and fades it. `hard` is one even band, for pinned headers. `dim` darkens it, and dark backgrounds use `dim` by default. `false` turns it off, and `--lg-scroll-edge: 0px` turns it off everywhere. |
| `ground` | `string` | A flat background colour for the content, usually your page’s. Only the scrollbar then shows as glass. |
| `tone` | `'sky' \| 'dusk' \| 'mint' \| 'night'` | A ready-made set of background colours for the glass, instead of `ground`. |
| `label` | `string` | The scrolling region’s accessible name. |
| `focusable` | `boolean` default `true` | Whether the area itself is in the tab order, so keyboard users can reach it and scroll it with the arrow keys. Set it to `false` when the content is mostly links and buttons: Tab reaches each of them and scrolls it into view, so the extra stop isn’t needed. A click or tap never shows the area’s focus ring. |
| `--lg-thread` | `CSS` default `#93aabd` | The colour of the scrollbar thumb. |
| `--lg-bar-room / --lg-thumb / --lg-thumb-hover` | `CSS` default `21px / 5px / 9px` | The width of the scrollbar’s gutter, and the width of the thumb at rest and when you point at it or drag it. The thumb sits in the middle of the gutter. |

---

From the liquidglass docs: https://ignaciocabeza.github.io/liquidglass/components/scroll-area/
