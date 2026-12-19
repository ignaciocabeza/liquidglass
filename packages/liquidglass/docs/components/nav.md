# Nav

A navigation bar of links that marks the page you are on. A highlight follows the link you point at, and an item with its own links opens a menu. This site’s header is a Nav.

```
import { Nav } from '@ignaciocabeza/liquidglass/react';
```

## Code

React:

```tsx
import { Nav } from '@ignaciocabeza/liquidglass/react';

<Nav
  label="Main"
  items={[
    { label: 'Home', href: '/home', current: true },
    {
      label: 'Examples',
      items: [
        { label: 'Video editor', href: '/video' },
        { label: 'Music player', href: '/music' },
        { label: 'Photo editor', href: '/photo' },
      ],
    },
    { label: 'Pricing', href: '/pricing' },
    { label: 'Blog', href: '/blog' },
  ]}
/>
```

Astro:

```astro
---
import { Nav } from '@ignaciocabeza/liquidglass/astro';
---
<Nav
  label="Main"
  items={[
    { label: 'Home', href: '/home', current: true },
    {
      label: 'Examples',
      items: [
        { label: 'Video editor', href: '/video' },
        { label: 'Music player', href: '/music' },
        { label: 'Photo editor', href: '/photo' },
      ],
    },
    { label: 'Pricing', href: '/pricing' },
    { label: 'Blog', href: '/blog' },
  ]}
/>
```

## Props

| Prop | Type | Description |
| --- | --- | --- |
| `size` | `'xs' \| 'sm' \| 'md' \| 'lg'` default `'sm'` | The height: 36, 44, 56 or 64 px, the same scale as Button. |
| `marker` | `'fill' \| 'glass' \| 'text' \| 'check'` default `'fill'` | How the current item is marked: filled with colour, on plain glass with accent text, in accent text with a small bar, or (in a menu) with a tick before it. |
| `material` | `'thin' \| 'regular' \| 'thick'` | Blurs and veils what is behind the bar, so it stays visible on a photo. By default the bar is glass only. |
| `items` | `({ label, href, current? } \| { label, items })[]` | The links, and menus of links. `current` marks the page you are on, and a menu that holds it is marked too. |
| `label` | `string` | The navigation’s accessible name. |
| `tone` | `'sky' \| 'dusk' \| 'mint' \| 'night'` | A ready-made set of background colours behind the glass. By default they are a pale blue-grey. You can also set `--lg-ground-1/2/3` on `.lg-nav-glass`. |
| `--lg-nav-h` | `CSS length` default `48px` | The height of the bar. |

## Events

| Event | Detail | When |
| --- | --- | --- |
| `lg-toggle` | `{ open, trigger, menu }` | A menu opened or closed. |
| `lg-change` | `{ value }` | An item with a `value` was chosen. Links don’t fire this event. |

Custom DOM events from the Astro components and plain HTML. They bubble, so you can listen on the element or on the document; in React, use the matching on… props.

---

From the liquidglass docs: https://ignaciocabeza.github.io/liquidglass/components/nav/
