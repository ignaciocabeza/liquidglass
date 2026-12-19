# Toolbar + Tool

A bar of small tools, like the text toolbar of an editor. A tool fills with colour when it is on. The bar can have a menu, such as a font menu, which opens below it when there is room and above it when there is not.

```
import { Toolbar, Tool, Icon } from '@ignaciocabeza/liquidglass/react';
```

## Code

React:

```tsx
import { Toolbar, Tool, Icon } from '@ignaciocabeza/liquidglass/react';

<Toolbar
  label="Text style"
  menuOpen={open}
  menu={fonts.map((f) => (
    <Tool key={f} checked={f === font} onClick={() => setFont(f)}>{f}</Tool>
  ))}
>
  <Tool wide expanded={open} onClick={() => setOpen(!open)}>{font} <Icon name="down" size={16} /></Tool>
  <Tool pressed={bold} aria-label="Bold" onClick={() => setBold(!bold)}><b>B</b></Tool>
  <Tool pressed={italic} aria-label="Italic" onClick={() => setItalic(!italic)}><i>I</i></Tool>
</Toolbar>
```

Astro:

```astro
---
import { Toolbar, Tool, Icon } from '@ignaciocabeza/liquidglass/astro';
---
<Toolbar label="Text style" menuOpen>
  <Tool wide menuTrigger>Rounded <Icon name="down" size={16} /></Tool>
  <Tool toggle pressed aria-label="Bold"><b>B</b></Tool>
  <Tool toggle aria-label="Italic"><i>I</i></Tool>
  <Fragment slot="menu">
    <Tool radio checked value="rounded">Rounded</Tool>
    <Tool radio value="clean">Clean</Tool>
    <Tool radio value="classic">Classic</Tool>
    <Tool radio value="poster">Poster</Tool>
    <Tool radio value="handwritten">Handwritten</Tool>
  </Fragment>
</Toolbar>
```

## Props

| Prop | Type | Description |
| --- | --- | --- |
| `size` | `'xs' \| 'sm' \| 'md' \| 'lg'` default `'sm'` | The height of the bar: 36, 44, 56 or 64 px. The tools are 8 px shorter. |
| `menu` | `ReactNode` | The menu’s content. In Astro, use `slot="menu"`. |
| `menuOpen` | `boolean` | Shows the menu. |
| `menuSide` | `'auto' \| 'top' \| 'bottom'` default `'auto'` | Where the menu opens. `auto` opens it below when there is room, and above when there is not. |
| `Tool pressed / checked / wide / expanded` | `boolean` | Props of each Tool. `pressed` shows the tool as on. `checked` marks the chosen row in a menu. `wide` makes room for a label and an arrow. `expanded` says that its menu is open. |
| `Tool toggle / radio / menuTrigger (Astro)` | `boolean` | Astro only. `toggle` switches the tool on and off when you click it. `radio` makes it one choice of several, and fires `lg-change` with `{ value }`. `menuTrigger` makes it open and close the menu. |

---

From the liquidglass docs: https://ignaciocabeza.github.io/liquidglass/components/toolbar/
