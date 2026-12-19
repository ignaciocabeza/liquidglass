# Slider

A control for choosing a value in a range, such as volume or brightness. It is a native range input, so keyboard, forms and screen readers work.

```
import { Slider } from '@ignaciocabeza/liquidglass/react';
```

## Code

React:

```tsx
import { Slider } from '@ignaciocabeza/liquidglass/react';

<Slider label="Volume" icon="volume" value={volume} onValueChange={setVolume} />
```

Astro:

```astro
---
import { Slider } from '@ignaciocabeza/liquidglass/astro';
---
<Slider label="Volume" icon="volume" value={60} />
```

## Props

| Prop | Type | Description |
| --- | --- | --- |
| `size` | `'xs' \| 'sm' \| 'md' \| 'lg'` default `'md'` | The height: 36, 44, 56 or 64 px. The knob grows with it. |
| `label` | `string` | The input’s accessible name. |
| `value / defaultValue / onValueChange` | `number` | The value, the starting value, and a function that runs when it changes. React only. In Astro, set `value` and listen for the input’s own `input` event. |
| `min / max / step` | `number` default `0 / 100 / 1` | The same as on any range input. |
| `icon` | `IconName` | An icon on the knob. |
| `valueText` | `(v) => string` | How screen readers read the value aloud, such as `v => v + "%"`. React only. |
| `--lg-knob` | `CSS` default `46px` | The size of the knob. |

---

From the liquidglass docs: https://ignaciocabeza.github.io/liquidglass/components/slider/
