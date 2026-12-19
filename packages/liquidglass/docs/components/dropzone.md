# DropZone

An area for adding files. Press it to choose files, or drag files onto it. While files are dragged over it, the whole area fills with colour.

```
import { DropZone } from '@ignaciocabeza/liquidglass/react';
```

## Code

React:

```tsx
import { DropZone } from '@ignaciocabeza/liquidglass/react';

<DropZone
  label="Choose videos"
  accept="video/*"
  onFiles={(files) => open(files)}
/>
```

Astro:

```astro
---
import { DropZone } from '@ignaciocabeza/liquidglass/astro';
---
<DropZone label="Choose videos" accept="video/*" />
<script>document.addEventListener('lg-files', (e) => open(e.detail.files));</script>
```

## Props

| Prop | Type | Description |
| --- | --- | --- |
| `onFiles` | `(files: File[]) => void` | Runs with the files when they are chosen or dropped. React only. In Astro, listen for the `lg-files` event. |
| `accept / multiple` | `string / boolean` default `— / true` | The same as on a file input. |
| `label / hint / overLabel` | `ReactNode / string` | `label` is the main text. `hint` is the smaller text under it, hidden on touch screens. `overLabel` is the text shown while files are dragged over it. |

## Events

| Event | Detail | When |
| --- | --- | --- |
| `lg-files` | `{ files }` | Files were chosen or dropped on it. |

Custom DOM events from the Astro components and plain HTML. They bubble, so you can listen on the element or on the document; in React, use the matching on… props.

---

From the liquidglass docs: https://ignaciocabeza.github.io/liquidglass/components/dropzone/
