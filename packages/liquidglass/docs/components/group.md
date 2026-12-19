# Group

A row or column of controls whose glass is drawn as one shape. When two controls come close, their glass merges, and it merges a little more for a moment after the layout changes. Hidden controls shrink into the one marked `anchor`, and grow back out of it when shown.

```
import { Group, Button, Icon } from '@ignaciocabeza/liquidglass/react';
```

## Code

React:

```tsx
import { Group, Button, Icon } from '@ignaciocabeza/liquidglass/react';

<Group>
  <Button shape="round" anchor aria-label="Play"><Icon name="play" /></Button>
  <Button shape="round" aria-label="Undo"><Icon name="undo" /></Button>
  <Button>Edit clip</Button>
</Group>
```

Astro:

```astro
---
import { Group, Button, Icon } from '@ignaciocabeza/liquidglass/astro';
---
<Group>
  <Button shape="round" anchor aria-label="Play"><Icon name="play" /></Button>
  <Button shape="round" aria-label="Undo"><Icon name="undo" /></Button>
  <Button>Edit clip</Button>
</Group>
```

## Props

| Prop | Type | Description |
| --- | --- | --- |
| `merge` | `number` default `10` | How close two controls must be for their glass to merge, in pixels. |
| `runny` | `number` default `30` | How much further the glass merges for a moment after a change, in pixels. |
| `flood` | `number \| boolean` | Fills the whole group with the accent colour, as one shape. `true` fills it completely, and a number from 0 to 1 fills it part of the way. |
| `kind` | `'glass' \| 'frost' \| 'clear' \| 'thread'` | One type of glass for every control in the group. |
| `direction` | `'row' \| 'column'` default `'row'` | Lines the controls up in a row or in a column. |

---

From the liquidglass docs: https://ignaciocabeza.github.io/liquidglass/components/group/
