# Notice

A frosted bar for a status message, a success or an error. A small badge before the text shows which one it is. The × button hides it.

```
import { Notice } from '@ignaciocabeza/liquidglass/react';
```

## Code

React:

```tsx
import { Notice } from '@ignaciocabeza/liquidglass/react';

<Notice tone="success" onDismiss={() => setNotice(null)}>
  Saved to your downloads.
</Notice>
```

Astro:

```astro
---
import { Notice } from '@ignaciocabeza/liquidglass/astro';
---
<Notice tone="success">Saved to your downloads.</Notice>
```

## Props

| Prop | Type | Description |
| --- | --- | --- |
| `tone` | `'info' \| 'success' \| 'danger'` default `'info'` | The kind of message: a status with a blue i, a success with a green ✓, or an error with a red !. |
| `onDismiss` | `() => void` | Shows the × button, and runs when it is pressed. React only. In Astro, the × shows unless `dismissible` is false, and pressing it fires `lg-dismiss`. |

## Events

| Event | Detail | When |
| --- | --- | --- |
| `lg-dismiss` | — | The × button was pressed. |

Custom DOM events from the Astro components and plain HTML. They bubble, so you can listen on the element or on the document; in React, use the matching on… props.

---

From the liquidglass docs: https://ignaciocabeza.github.io/liquidglass/components/notice/
