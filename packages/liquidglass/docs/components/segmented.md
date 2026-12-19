# Segmented

A row of options where exactly one is chosen. It is a radio group, so the arrow keys change the choice. The glass slides to the chosen option and can change shape to fit it.

```
import { Segmented } from '@ignaciocabeza/liquidglass/react';
```

## Code

React:

```tsx
import { Segmented } from '@ignaciocabeza/liquidglass/react';

<Segmented
  label="Choose"
  value={value}
  onValueChange={setValue}
  options={[
    { value: '720p', label: '720p' },
    { value: '1080p', label: '1080p' },
    { value: '4K', label: '4K' },
  ]}
/>
```

Astro:

```astro
---
import { Segmented } from '@ignaciocabeza/liquidglass/astro';
---
<Segmented
  label="Choose"
  options={[
    { value: '720p', label: '720p' },
    { value: '1080p', label: '1080p' },
    { value: '4K', label: '4K' },
  ]}
/>
```

## Props

| Prop | Type | Description |
| --- | --- | --- |
| `size` | `'xs' \| 'sm' \| 'md' \| 'lg'` default `'md'` | The height: 36, 44, 56 or 64 px, the same scale as Button. Use `sm` in forms and `xs` on toolbars. |
| `options` | `{ value, label, thumb?: [w, h], ariaLabel? }[]` | The choices. `thumb` sets the width and height of the glass under an option when it is chosen. `ariaLabel` names an option that has no text. |
| `value / defaultValue / onValueChange` | `string` | The chosen value, the starting value, and a function that runs when it changes. React only. In Astro, set `value` and listen for the `lg-change` event. |
| `tray` | `boolean` default `true` | Shows a light background behind the options. |
| `label` | `string` | The group’s accessible name. |

## Events

| Event | Detail | When |
| --- | --- | --- |
| `lg-change` | `{ value }` | Another option was chosen. |

Custom DOM events from the Astro components and plain HTML. They bubble, so you can listen on the element or on the document; in React, use the matching on… props.

---

From the liquidglass docs: https://ignaciocabeza.github.io/liquidglass/components/segmented/
