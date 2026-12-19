# Pane

A frame for an object on a picture, such as a text box or a sticker. Press it to select it, drag it to move it, and drag its corner to resize it. Arrow keys move it and Escape deselects it.

```
import { Pane } from '@ignaciocabeza/liquidglass/react';
```

## Code

React:

```tsx
import { Pane } from '@ignaciocabeza/liquidglass/react';

<Pane
  x={40}
  y={50}
  selected={selected}
  onSelect={setSelected}
  onMove={(x, y) => save({ x, y })}
>
  Beach weekend
</Pane>
```

Astro:

```astro
---
import { Pane } from '@ignaciocabeza/liquidglass/astro';
---
<Pane x={40} y={50} selected>Beach weekend</Pane>
```

## Props

| Prop | Type | Description |
| --- | --- | --- |
| `x / y` | `number` | Its top left corner, in px, inside the nearest positioned parent. |
| `scale` | `number` default `1` | The size of its content. Dragging the corner changes it. |
| `selected` | `boolean` | Shows it as selected, with its glass frame. |
| `fontSize` | `number` default `30` | The font size of its content at scale 1. |
| `shape` | `'rounded' \| 'circle' \| 'square'` default `'rounded'` | The shape of the frame, to match what it holds. |
| `width / height` | `number` | A fixed size at scale 1, in px. Use it for an empty pane over something your app draws. |
| `bounds` | `element \| selector \| () => area` | The area it can be dragged in. By default, its positioned parent. In Astro, it takes a selector. |
| `onMove / onResize / onSelect` | `functions` | Run when it is moved, resized, or selected. React only. In Astro, listen for the `lg-move`, `lg-resize` and `lg-select` events. |

## Events

| Event | Detail | When |
| --- | --- | --- |
| `lg-select` | `{ selected }` | It was selected or deselected. |
| `lg-move` | `{ x, y }` | It was moved. |
| `lg-resize` | `{ scale }` | Its corner was dragged to resize it. |

Custom DOM events from the Astro components and plain HTML. They bubble, so you can listen on the element or on the document; in React, use the matching on… props.

---

From the liquidglass docs: https://ignaciocabeza.github.io/liquidglass/components/pane/
