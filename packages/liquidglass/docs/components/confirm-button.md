# ConfirmButton

A button that asks for confirmation before a destructive action, such as delete. The first press turns it red and shows the confirm label, and the second press confirms. It resets after a few seconds, on Escape, or when you press elsewhere.

```
import { ConfirmButton, Icon } from '@ignaciocabeza/liquidglass/react';
```

## Code

React:

```tsx
import { ConfirmButton, Icon } from '@ignaciocabeza/liquidglass/react';

<ConfirmButton shape="round" aria-label="Delete this clip" onConfirm={remove}>
  <Icon name="trash" />
</ConfirmButton>
```

Astro:

```astro
---
import { ConfirmButton, Icon } from '@ignaciocabeza/liquidglass/astro';
---
<ConfirmButton id="remove" shape="round" aria-label="Delete this clip">
  <Icon name="trash" />
</ConfirmButton>
<script>document.getElementById('remove').addEventListener('lg-confirm', remove);</script>
```

## Props

| Prop | Type | Description |
| --- | --- | --- |
| `onConfirm` | `() => void` | Runs on the second press. React only. In Astro, listen for the `lg-confirm` event. |
| `confirmLabel` | `ReactNode / string` default `'Delete?'` | What it says while it waits for the second press. |
| `confirmAria` | `string` default `'Press again to confirm'` | Its accessible name while it waits for the second press. |
| `wait` | `number` default `3500` | How long it waits for the second press, in ms. |

## Events

| Event | Detail | When |
| --- | --- | --- |
| `lg-confirm` | — | It was pressed a second time. Run the action here. |

Custom DOM events from the Astro components and plain HTML. They bubble, so you can listen on the element or on the document; in React, use the matching on… props.

---

From the liquidglass docs: https://ignaciocabeza.github.io/liquidglass/components/confirm-button/
