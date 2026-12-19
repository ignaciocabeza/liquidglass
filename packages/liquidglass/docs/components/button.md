# Button

A button with a glass background. Use it for actions shown over content, such as photos, video or panels.

```
import { Button } from '@ignaciocabeza/liquidglass/react';
```

## Code

React:

```tsx
import { Button } from '@ignaciocabeza/liquidglass/react';

<Button>Edit clip</Button>
```

Astro:

```astro
---
import { Button } from '@ignaciocabeza/liquidglass/astro';
---
<Button>Edit clip</Button>
```

## Props

| Prop | Type | Description |
| --- | --- | --- |
| `kind` | `'glass' \| 'frost' \| 'clear'` default `'glass'` | The type of glass. `glass` bends and brightens what is behind it, `frost` blurs it, and `clear` barely tints it. Use `glass` and `frost` anywhere. Use `clear` only over photos and video, with bold, bright labels, and don’t mix it with the other kinds in one place. |
| `shape` | `'pill' \| 'round'` default `'pill'` | A pill as wide as its label, or a circle for an icon. |
| `size` | `'xs' \| 'sm' \| 'md' \| 'lg'` default `'md'` | The height: 36, 44, 56 or 64 px. Every control uses this scale. Use `xs` for small tools over a preview or in a dense panel. On touch screens, `xs` still has a 44 px touch area. |
| `pale` | `boolean` | Makes the glass milkier, so it stands out on a busy picture. |
| `disabled` | `boolean` | Dims the label and ignores presses. It sets `aria-disabled`. |
| `hidden` | `boolean` | Hides it: the glass shrinks and fades out. In a Group with an `anchor`, it shrinks into the anchor. |
| `anchor` | `boolean` | Hidden items in the same Group shrink into this one, and grow back out of it when shown. |
| `fill` | `number \| boolean` | Fills it with colour by hand, from 0 to 1. `true` fills it completely. `false` means it never fills, even when pressed. Fill one main action, not every button. |
| `tone` | `'accent' \| 'danger'` default `'accent'` | The colour it fills with. |
| `href` | `string` | Renders a link instead of a button. |

---

From the liquidglass docs: https://ignaciocabeza.github.io/liquidglass/components/button/
