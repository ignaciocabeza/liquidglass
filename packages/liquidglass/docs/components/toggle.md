# Toggle

A button that stays on or off. Use it for settings you switch, such as mute or bold. It fills with the accent colour when it is on, and sets `aria-pressed`.

```
import { Toggle, Icon } from '@ignaciocabeza/liquidglass/react';
```

## Code

React:

```tsx
import { Toggle, Icon } from '@ignaciocabeza/liquidglass/react';

<Toggle
  shape="round"
  aria-label="Mute"
  pressed={muted}
  onPressedChange={setMuted}
  onContent={<Icon name="silent" />}
>
  <Icon name="sound" />
</Toggle>
```

Astro:

```astro
---
import { Toggle, Icon } from '@ignaciocabeza/liquidglass/astro';
---
<Toggle shape="round" aria-label="Mute" pressed>
  <Icon name="sound" />
  <Icon name="silent" slot="on" />
</Toggle>
```

## Props

| Prop | Type | Description |
| --- | --- | --- |
| `pressed / defaultPressed` | `boolean` | Whether it is on. Use `pressed` to control it, or `defaultPressed` to set how it starts. In Astro, use `pressed`. |
| `onPressedChange` | `(pressed: boolean) => void` | Runs with the new state when it is switched. React only. In Astro, listen for the `lg-change` event. |
| `onContent` | `ReactNode` | What it shows while it is on, in place of its children. In Astro, use `slot="on"`. |
| `kind` | `'glass' \| 'frost' \| 'clear'` default `'glass'` | The type of glass. `glass` bends and brightens what is behind it, `frost` blurs it, and `clear` barely tints it. Use `glass` and `frost` anywhere. Use `clear` only over photos and video, with bold, bright labels, and don’t mix it with the other kinds in one place. |
| `shape` | `'pill' \| 'round'` default `'pill'` | A pill as wide as its label, or a circle for an icon. |
| `size` | `'xs' \| 'sm' \| 'md' \| 'lg'` default `'md'` | The height: 36, 44, 56 or 64 px. Every control uses this scale. Use `xs` for small tools over a preview or in a dense panel. On touch screens, `xs` still has a 44 px touch area. |
| `pale` | `boolean` | Makes the glass milkier, so it stands out on a busy picture. |
| `disabled` | `boolean` | Dims the label and ignores presses. It sets `aria-disabled`. |

## Events

| Event | Detail | When |
| --- | --- | --- |
| `lg-change` | `{ pressed }` | It was switched on or off. |

Custom DOM events from the Astro components and plain HTML. They bubble, so you can listen on the element or on the document; in React, use the matching on… props.

---

From the liquidglass docs: https://ignaciocabeza.github.io/liquidglass/components/toggle/
