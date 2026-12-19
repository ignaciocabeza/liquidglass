# Dialog

A modal window for a short task or a question. It opens from the button that pressed it, keeps focus inside, and closes with Escape, the backdrop or the close button. It does not need a Surface.

```
import { PlainButton, Dialog } from '@ignaciocabeza/liquidglass/react';
```

## Code

React:

```tsx
import { PlainButton, Dialog } from '@ignaciocabeza/liquidglass/react';

<PlainButton onClick={() => setOpen(true)}>Open</PlainButton>
<Dialog
  open={open}
  onClose={() => setOpen(false)}
  title="Free videos run up to 60 seconds"
>
  <p>One payment saves videos up to 20 minutes long.</p>
</Dialog>
```

Astro:

```astro
---
import { PlainButton, Dialog } from '@ignaciocabeza/liquidglass/astro';
---
<PlainButton dialog="offer">Open</PlainButton>
<Dialog id="offer" title="Free videos run up to 60 seconds">
  <p>One payment saves videos up to 20 minutes long.</p>
</Dialog>
```

## Props

| Prop | Type | Description |
| --- | --- | --- |
| `open / onClose` | `boolean / () => void` | Whether it is open, and a function that runs when it closes. React only. In Astro, any element with `data-lg-dialog="<id>"` opens it. |
| `title` | `ReactNode / string` | Its heading. |
| `closeLabel` | `string` default `'Close'` | The accessible name of the close button. |
| `openDialog(el` `from?) / closeDialog(el)` | `from @ignaciocabeza/liquidglass` | Open or close any `.lg-dialog` from a script, with the same animation. It opens from `from`, or from the focused element if you leave it out. |

---

From the liquidglass docs: https://ignaciocabeza.github.io/liquidglass/components/dialog/
