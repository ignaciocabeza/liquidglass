# Timeline

A video editor’s timeline of clips. Drag along it to move the playhead, which magnifies the clips under it. The clip under the playhead has handles at its ends: drag them, or use the arrow keys, to trim it.

```
import { Timeline } from '@ignaciocabeza/liquidglass/react';
```

## Code

React:

```tsx
import { Timeline } from '@ignaciocabeza/liquidglass/react';

const clips = [
  { id: 1, length: 8, thumb: '/beach.jpg' },
  { id: 2, length: 13, thumb: '/hills.jpg' },
  { id: 3, length: 7, thumb: '/dusk.jpg' },
];

<Timeline
  clips={clips}
  time={time}
  onSeek={setTime}
  onTrim={(index, length) => trim(index, length)}
/>
```

Astro:

```astro
---
import { Timeline } from '@ignaciocabeza/liquidglass/astro';
---
<Timeline
  clips={[
    { id: 1, length: 8, thumb: '/beach.jpg' },
    { id: 2, length: 13, thumb: '/hills.jpg' },
    { id: 3, length: 7, thumb: '/dusk.jpg' },
  ]}
  time={12}
/>
```

## Props

| Prop | Type | Description |
| --- | --- | --- |
| `clips` | `{ id, length, max?, min?, color?, thumb?, label? }[]` | The clips, in order. `length` is how many seconds a clip plays. `min` and `max` limit how far it can be trimmed. `color` or `thumb` fills it with a colour or a picture. |
| `time` | `number` | Where the playhead is, in seconds. |
| `onSeek / onTrim` | `functions` | Run when the playhead moves and when a clip is trimmed. React only. In Astro, listen for the `lg-seek` and `lg-trim` events. |
| `trim` | `boolean` default `true` | Shows the trim handles. |

## Events

| Event | Detail | When |
| --- | --- | --- |
| `lg-seek` | `{ time }` | The playhead was moved. |
| `lg-trim` | `{ index, length, edge }` | A clip was trimmed. `edge` says which end moved. |

Custom DOM events from the Astro components and plain HTML. They bubble, so you can listen on the element or on the document; in React, use the matching on… props.

---

From the liquidglass docs: https://ignaciocabeza.github.io/liquidglass/components/timeline/
