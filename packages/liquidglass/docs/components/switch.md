# Switch

An on/off switch for a setting, such as Wi-Fi or notifications. It is a real button with `role="switch"`, so clicks, Space, Enter and screen readers work. While you press or drag it, its knob turns into glass.

```
import { Switch } from '@ignaciocabeza/liquidglass/react';
```

## Code

React:

```tsx
import { Switch } from '@ignaciocabeza/liquidglass/react';

<label>
  <Switch checked={wifi} onCheckedChange={setWifi} />
  Wi-Fi
</label>
```

Astro:

```astro
---
import { Switch } from '@ignaciocabeza/liquidglass/astro';
---
<label>
  <Switch checked />
  Wi-Fi
</label>
```

## Props

| Prop | Type | Description |
| --- | --- | --- |
| `checked / defaultChecked / onCheckedChange` | `boolean` | Whether it is on, how it starts, and a function that runs when it changes. React only. In Astro, set `checked` and listen for the `lg-change` event. |
| `label` | `string` | Its accessible name, for when no visible label names it. |
| `disabled` | `boolean` | Stops it from being used, as on any button. |
| `--lg-switch-off` | `CSS` default `grey` | The colour of the track when it is off. When it is on, the track uses `--lg-accent`. |

## Events

| Event | Detail | When |
| --- | --- | --- |
| `lg-change` | `{ checked }` | It was switched by a click, a key or a drag. Cancel the event to keep it as it was. |

Custom DOM events from the Astro components and plain HTML. They bubble, so you can listen on the element or on the document; in React, use the matching on… props.

---

From the liquidglass docs: https://ignaciocabeza.github.io/liquidglass/components/switch/
