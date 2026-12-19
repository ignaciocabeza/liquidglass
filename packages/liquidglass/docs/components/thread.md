# Thread

A thin coloured line that shows when an item, such as a title or a sticker, appears on the timeline. It grows into a glass pill with the item’s name when you hover it, when the item is on screen at the current time, or when it is selected.

```
import { Surface, Thread } from '@ignaciocabeza/liquidglass/react';
```

## Code

React:

```tsx
import { Surface, Thread } from '@ignaciocabeza/liquidglass/react';

const objects = [
  { id: 'our-summer', label: 'Our summer', icon: 'text', start: 0, length: 70 },
  { id: 'slow-morning', label: 'Slow morning', icon: 'music', start: 8, length: 86 },
  { id: 'day-one', label: 'Day one', icon: 'picture', start: 34, length: 30 },
];

<Surface>
  {objects.map((o) => (
    <div key={o.id} style={{ marginLeft: `${o.start}%`, width: `${o.length}%` }}>
      <Thread label={o.label} icon={o.icon} active={o.id === showing} pressed={o.id === chosen} onClick={() => choose(o.id)} />
    </div>
  ))}
</Surface>
```

Astro:

```astro
---
import { Surface, Thread } from '@ignaciocabeza/liquidglass/astro';
---
<Surface>
  <div style="margin-left:0%;width:70%">
    <Thread label="Our summer" icon="text" active toggle />
  </div>
  <div style="margin-left:8%;width:86%">
    <Thread label="Slow morning" icon="music" toggle />
  </div>
  <div style="margin-left:34%;width:30%">
    <Thread label="Day one" icon="picture" toggle />
  </div>
</Surface>
```

## Props

| Prop | Type | Description |
| --- | --- | --- |
| `label` | `string` | Shows the item’s name when the thread grows into a pill. |
| `icon` | `IconName` | An icon before the name. |
| `active` | `boolean` | Shows it as a pill. Set it while the item is on screen at the current time. |
| `pressed` | `boolean` | Shows it as selected: it fills with colour and shows its handles. In Astro, add `toggle` to select it with a click. |

---

From the liquidglass docs: https://ignaciocabeza.github.io/liquidglass/components/thread/
