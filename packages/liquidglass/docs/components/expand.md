# Expand

A button that opens into a row of related buttons, which grow out of it. With `replace`, the buttons take the trigger’s place while it is open. For example, Edit clip can turn into Cut, Mute, Delete and Done.

```
import { Expand, Icon, Button } from '@ignaciocabeza/liquidglass/react';
```

## Code

React:

```tsx
import { Expand, Icon, Button } from '@ignaciocabeza/liquidglass/react';

<Expand trigger={<Icon name="add" className="lg-plus" />} triggerLabel="Add">
  <Button>Video</Button>
  <Button>Text</Button>
  <Button>Picture</Button>
</Expand>
```

Astro:

```astro
---
import { Expand, Icon, Button } from '@ignaciocabeza/liquidglass/astro';
---
<Expand triggerLabel="Add">
  <span slot="trigger" class="lg-plus"><Icon name="add" /></span>
  <Button item>Video</Button>
  <Button item>Text</Button>
  <Button item>Picture</Button>
</Expand>
```

## Props

| Prop | Type | Description |
| --- | --- | --- |
| `trigger` | `ReactNode` | What the trigger button shows. In Astro, use `slot="trigger"`. |
| `triggerLabel` | `string` | The trigger’s accessible name. |
| `triggerShape` | `'round' \| 'pill'` default `'round'` | The trigger’s shape: a circle or a pill. |
| `replace` | `boolean` | Hides the trigger while it is open, so the buttons take its place. |
| `autoClose` | `boolean` default `true unless replace` | Closes it when you pick a button, press Escape or press elsewhere. |
| `open / defaultOpen / onOpenChange` | `boolean` | Whether it is open, how it starts, and a function that runs when it opens or closes. React only. In Astro, listen for the `lg-toggle` event. |
| `item / close (Astro)` | `boolean` | Astro only, set on a Button inside it. `item` shows the button only while it is open. `close` makes the button close it. |

## Events

| Event | Detail | When |
| --- | --- | --- |
| `lg-toggle` | `{ open }` | It opened or closed. |

Custom DOM events from the Astro components and plain HTML. They bubble, so you can listen on the element or on the document; in React, use the matching on… props.

---

From the liquidglass docs: https://ignaciocabeza.github.io/liquidglass/components/expand/
