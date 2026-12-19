# Select

A dropdown for choosing one option from a list. It shows the current choice; press it to open the list. For two to four short options, use Segmented instead.

```
import { Select } from '@ignaciocabeza/liquidglass/react';
```

## Code

React:

```tsx
import { Select } from '@ignaciocabeza/liquidglass/react';

<Select
  label="Quality"
  value={quality}
  onValueChange={setQuality}
  options={[
    { value: '720p', label: '720p' },
    { value: '1080p', label: '1080p' },
    { value: '4k', label: '4K' },
  ]}
/>
```

Astro:

```astro
---
import { Select } from '@ignaciocabeza/liquidglass/astro';
---
<Select
  label="Quality"
  options={[
    { value: '720p', label: '720p' },
    { value: '1080p', label: '1080p' },
    { value: '4k', label: '4K' },
  ]}
/>
```

## Props

| Prop | Type | Description |
| --- | --- | --- |
| `size` | `'xs' \| 'sm' \| 'md' \| 'lg'` default `'sm'` | The height: 36, 44, 56 or 64 px, the same scale as Button. |
| `marker` | `'check' \| 'fill' \| 'glass' \| 'text'` default `'check'` | How the chosen option is marked in the list: a tick before it, filled with colour, on plain glass with accent text, or in accent text with a small bar. |
| `material` | `'thin' \| 'regular' \| 'thick'` default `'regular'` | How much the button blurs and veils what is behind it, so it stays visible on a photo. |
| `options` | `{ value, label }[]` | The choices. |
| `value` | `string` | The chosen value. By default, the first option is chosen. |
| `onValueChange` | `(value: string) => void` | Runs when an option is chosen. React only. |
| `label` | `string` | Its accessible name. |
| `tone` | `'sky' \| 'dusk' \| 'mint' \| 'night'` | A ready-made set of background colours behind the glass. By default they are a pale blue-grey. |

## Events

| Event | Detail | When |
| --- | --- | --- |
| `lg-change` | `{ value }` | An option was chosen. |

Custom DOM events from the Astro components and plain HTML. They bubble, so you can listen on the element or on the document; in React, use the matching on… props.

---

From the liquidglass docs: https://ignaciocabeza.github.io/liquidglass/components/select/
