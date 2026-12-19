# Popover + MenuItem

A round button that opens a menu of `MenuItem` rows. The menu opens below the button when there is room and above it when there is not, and moves sideways to stay on screen. Picking an item closes the menu.

```
import { Popover, MenuItem } from '@ignaciocabeza/liquidglass/react';
```

## Code

React:

```tsx
import { Popover, MenuItem } from '@ignaciocabeza/liquidglass/react';

<Popover label="Menu">
  <MenuItem>Download it again</MenuItem>
  <MenuItem>Start again</MenuItem>
  <MenuItem>Help</MenuItem>
</Popover>
```

Astro:

```astro
---
import { Popover, MenuItem } from '@ignaciocabeza/liquidglass/astro';
---
<Popover label="Menu">
  <MenuItem>Download it again</MenuItem>
  <MenuItem>Start again</MenuItem>
  <MenuItem>Help</MenuItem>
</Popover>
```

## Props

| Prop | Type | Description |
| --- | --- | --- |
| `size` | `'xs' \| 'sm' \| 'md' \| 'lg'` default `'md'` | The height of the round button: 36, 44, 56 or 64 px. |
| `label` | `string` default `'Menu'` | The button’s accessible name. |
| `trigger` | `ReactNode` default `three dots` | What the button shows. In Astro, use `slot="trigger"`. |
| `side` | `'auto' \| 'top' \| 'bottom'` default `'auto'` | Where the menu opens. `auto` opens it below when there is room, and above when there is not. |
| `align` | `'start' \| 'end'` default `'end'` | Which edge of the button the menu lines up with. |
| `kind` | `'frost' \| 'glass'` default `'frost'` | The type of glass for the button and the menu. |
| `open / defaultOpen / onOpenChange` | `boolean` | Whether the menu is open, how it starts, and a function that runs when it opens or closes. React only. |

---

From the liquidglass docs: https://ignaciocabeza.github.io/liquidglass/components/popover/
