# SideNav

A sidebar of links in sections, with a glass scrollbar. It marks the page you are on and starts with it in view, and a highlight moves to the link you hover or focus. This site’s sidebar is a SideNav.

```
import { SideNav } from '@ignaciocabeza/liquidglass/react';
```

## Code

React:

```tsx
import { SideNav } from '@ignaciocabeza/liquidglass/react';

<SideNav
  label="Docs"
  material="regular"
  sections={[
    {
      title: 'Start',
      items: [
        { label: 'Overview', href: '/overview', icon: 'home', tab: true },
        { label: 'Install', href: '/install', icon: 'down', tab: true, current: true },
        { label: 'Theming', href: '/theming', icon: 'sliders', tab: true },
      ],
    },
    {
      title: 'Buttons',
      items: [
        { label: 'Button', href: '/button', icon: 'plate', tab: true },
        { label: 'Toggle', href: '/toggle' },
        { label: 'Confirm', href: '/confirm' },
        { label: 'Progress', href: '/progress' },
      ],
    },
    {
      title: 'Menus',
      items: [
        { label: 'Expand', href: '/expand' },
        { label: 'Popover', href: '/popover' },
        { label: 'Toolbar', href: '/toolbar' },
        { label: 'Nav', href: '/nav' },
      ],
    },
  ]}
/>
```

Astro:

```astro
---
import { SideNav } from '@ignaciocabeza/liquidglass/astro';
---
<SideNav
  label="Docs"
  material="regular"
  sections={[
    {
      title: 'Start',
      items: [
        { label: 'Overview', href: '/overview', icon: 'home', tab: true },
        { label: 'Install', href: '/install', icon: 'down', tab: true, current: true },
        { label: 'Theming', href: '/theming', icon: 'sliders', tab: true },
      ],
    },
    {
      title: 'Buttons',
      items: [
        { label: 'Button', href: '/button', icon: 'plate', tab: true },
        { label: 'Toggle', href: '/toggle' },
        { label: 'Confirm', href: '/confirm' },
        { label: 'Progress', href: '/progress' },
      ],
    },
    {
      title: 'Menus',
      items: [
        { label: 'Expand', href: '/expand' },
        { label: 'Popover', href: '/popover' },
        { label: 'Toolbar', href: '/toolbar' },
        { label: 'Nav', href: '/nav' },
      ],
    },
  ]}
/>
```

## Props

| Prop | Type | Description |
| --- | --- | --- |
| `material` | `'thin' \| 'regular' \| 'thick'` | Makes the sidebar a frosted panel over the page backdrop, like `material` on Surface. |
| `compact` | `boolean` default `false` | Shows it as a tab bar: one row with only the links marked `tab`. The change is animated. In plain JavaScript, call `setCompact(nav, on)`. |
| `sections[].items[].icon / tab` | `IconName / boolean` | `icon` shows an icon before the label, or above it in the tab bar. `tab` keeps the link in the compact tab bar. |
| `edge` | `boolean \| 'soft' \| 'hard' \| 'dim'` default `true` | Fades content where it reaches an edge with more content past it. `soft` blurs and fades it. `hard` is one even band, for pinned headers. `dim` darkens it, and dark backgrounds use `dim` by default. `false` turns it off, and `--lg-scroll-edge: 0px` turns it off everywhere. |
| `marker` | `'fill' \| 'glass' \| 'text'` default `'fill'` | How the current item is marked: filled with colour, on plain glass with accent text, or in accent text with a small bar. |
| `sections` | `{ title?, items: { label, href, current? }[] }[]` | The links, in sections with an optional heading. `current` marks the page you are on. |
| `label` | `string` | The navigation’s accessible name. |
| `ground` | `string` | A flat background colour for the list, usually your page’s. Only the highlights then show as glass. |
| `tone` | `'sky' \| 'dusk' \| 'mint' \| 'night'` | A ready-made set of background colours for the glass, instead of `ground`. |

---

From the liquidglass docs: https://ignaciocabeza.github.io/liquidglass/components/side-nav/
