# Take

A circle that shows what is being recorded: the camera image, mirrored, or a microphone when recording sound only. A white ring grows with the input level. A countdown can show in large digits in the middle.

```
import { Take } from '@ignaciocabeza/liquidglass/react';
```

## Code

React:

```tsx
import { Take } from '@ignaciocabeza/liquidglass/react';
import { listenLevel } from '@ignaciocabeza/liquidglass';

const [level, setLevel] = useState(0);
useEffect(() => listenLevel(stream, setLevel), [stream]);

<Take stream={stream} level={level} size={160} />
```

Astro:

```astro
---
import { Take } from '@ignaciocabeza/liquidglass/astro';
---
<Take id="take" level={0.45} size={160} />
```

## Props

| Prop | Type | Description |
| --- | --- | --- |
| `stream` | `MediaStream` | A camera stream to show. React only. In Astro, set the video’s `srcObject` and `mode="camera"`. |
| `level` | `number` | How loud the input is now, from 0 to 1. In CSS, set `--lg-level`. |
| `count` | `ReactNode` | A countdown before recording starts. |
| `size` | `number` default `180` | Its diameter, in px. |

---

From the liquidglass docs: https://ignaciocabeza.github.io/liquidglass/components/take/
