# ProgressButton

A button for tasks that take a while, such as Save or Upload. While the task runs, it turns round and fills with colour, with the percentage in the middle. When the task is done, it shows a tick.

```
import { ProgressButton } from '@ignaciocabeza/liquidglass/react';
```

## Code

React:

```tsx
import { ProgressButton } from '@ignaciocabeza/liquidglass/react';

// null at rest, 0 to 1 while saving, 'done' when finished
const progress = 0.45;

<ProgressButton progress={progress} onClick={save}>Save video</ProgressButton>
```

Astro:

```astro
---
import { ProgressButton } from '@ignaciocabeza/liquidglass/astro';
---
<ProgressButton id="save">Save video</ProgressButton>
<script>
  import { setProgress } from '@ignaciocabeza/liquidglass';
  setProgress(document.getElementById('save'), 0.45);
</script>
```

## Props

| Prop | Type | Description |
| --- | --- | --- |
| `progress` | `null \| number \| 'done'` | The task’s state: `null` at rest, 0 to 1 while it runs, and `done` when it has finished. React only. In Astro, call `setProgress(el, value)` from `@ignaciocabeza/liquidglass`. |
| `doneLabel` | `ReactNode / string` default `✓ Saved` | What it says when the task is done. |
| `kind` | `'glass' \| 'frost' \| 'clear'` default `'glass'` | The type of glass. `glass` bends and brightens what is behind it, `frost` blurs it, and `clear` barely tints it. Use `glass` and `frost` anywhere. Use `clear` only over photos and video, with bold, bright labels, and don’t mix it with the other kinds in one place. |
| `shape` | `'pill' \| 'round'` default `'pill'` | A pill as wide as its label, or a circle for an icon. |
| `size` | `'xs' \| 'sm' \| 'md' \| 'lg'` default `'md'` | The height: 36, 44, 56 or 64 px. Every control uses this scale. Use `xs` for small tools over a preview or in a dense panel. On touch screens, `xs` still has a 44 px touch area. |

---

From the liquidglass docs: https://ignaciocabeza.github.io/liquidglass/components/progress-button/
