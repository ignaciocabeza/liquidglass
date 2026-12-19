# Sound

An audio clip on the timeline, shown as its waveform. Quieter parts are drawn thinner. Use `samplePeaks()` for placeholder data, or pass your own loudness values.

```
import { Sound } from '@ignaciocabeza/liquidglass/react';
```

## Code

React:

```tsx
import { Sound } from '@ignaciocabeza/liquidglass/react';

<Sound
  name="Slow morning"
  peaks={peaks}
  played={time / length}
  onClick={choose}
/>
```

Astro:

```astro
---
import { Sound } from '@ignaciocabeza/liquidglass/astro';
import { samplePeaks } from '@ignaciocabeza/liquidglass';
---
<Sound name="Slow morning" peaks={samplePeaks(160, 1)} played={0.35} toggle />
```

## Props

| Prop | Type | Description |
| --- | --- | --- |
| `name` | `string` | The clip’s name, shown on the left. |
| `peaks` | `number[]` | The loudness along the sound, each value from 0 to 1. |
| `played` | `number` default `0` | How much has played, from 0 to 1. |
| `volume` | `number` default `1` | The volume, from 0 to 1. A quieter sound is drawn thinner. |
| `pressed` | `boolean` | Shows it as selected: it fills with colour and the waveform turns white. |

---

From the liquidglass docs: https://ignaciocabeza.github.io/liquidglass/components/sound/
