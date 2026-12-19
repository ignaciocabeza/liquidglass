# CommandMenu

A dialog with a search field for finding pages and actions. Typing filters the list and puts name matches first, and the arrow keys and Enter choose a result. This site’s search is a CommandMenu.

```
import { Button, CommandMenu } from '@ignaciocabeza/liquidglass/react';
```

## Code

React:

```tsx
import { Button, CommandMenu } from '@ignaciocabeza/liquidglass/react';

const [open, setOpen] = useState(false);

<Button onClick={() => setOpen(true)}>Search</Button>
<CommandMenu
  open={open}
  onOpenChange={setOpen}
  shortcut
  placeholder="Search commands"
  onSelect={(value) => run(value)}
  items={[
    { label: 'New video', hint: 'Action', value: 'new', keywords: 'create start' },
    { label: 'Open recent', hint: 'Action', value: 'recent', keywords: 'last files' },
    { label: 'Export', hint: '⌘E', value: 'export', keywords: 'save download' },
    { label: 'Settings', hint: 'Page', value: 'settings', keywords: 'preferences options' },
    { label: 'Help', hint: 'Page', value: 'help', keywords: 'support docs' },
    { label: 'Dark theme', hint: 'Theme', value: 'dark', keywords: 'night theme', searchOnly: true },
  ]}
/>
```

Astro:

```astro
---
import { PlainButton, CommandMenu } from '@ignaciocabeza/liquidglass/astro';
---
<PlainButton data-lg-command="commands">Search</PlainButton>
<CommandMenu
  id="commands"
  shortcut
  placeholder="Search commands"
  items={[
    { label: 'New video', hint: 'Action', value: 'new', keywords: 'create start' },
    { label: 'Open recent', hint: 'Action', value: 'recent', keywords: 'last files' },
    { label: 'Export', hint: '⌘E', value: 'export', keywords: 'save download' },
    { label: 'Settings', hint: 'Page', value: 'settings', keywords: 'preferences options' },
    { label: 'Help', hint: 'Page', value: 'help', keywords: 'support docs' },
    { label: 'Dark theme', hint: 'Theme', value: 'dark', keywords: 'night theme', searchOnly: true },
  ]}
/>
<script>document.getElementById('commands').addEventListener('lg-select', (e) => run(e.detail.value));</script>
```

## Props

| Prop | Type | Description |
| --- | --- | --- |
| `items` | `{ label, hint?, keywords?, href?, value?, searchOnly? }[]` | What it can find. Choosing an item with `href` opens that link. Choosing an item with `value` reports the value to you. Items with `searchOnly` show only once something is typed. |
| `open / onOpenChange` | `boolean / (open) => void` | Whether it is open, and a function that runs when it opens or closes. React only. In Astro, any element with `data-lg-command="<id>"` opens it. |
| `onSelect` | `(value, item) => void` | Runs when an item is chosen. React only. |
| `shortcut` | `boolean` default `false` | Lets ⌘K, Ctrl+K and / open and close it. |
| `placeholder / label / empty` | `string` | The search field’s placeholder, its accessible name, and the text shown when nothing matches. |
| `id` | `string` | Astro only. The id that `data-lg-command` points to. |

## Events

| Event | Detail | When |
| --- | --- | --- |
| `lg-select` | `{ value, href }` | An item was chosen. Cancel the event to stay on the page instead of following `href`. |

Custom DOM events from the Astro components and plain HTML. They bubble, so you can listen on the element or on the document; in React, use the matching on… props.

---

From the liquidglass docs: https://ignaciocabeza.github.io/liquidglass/components/command-menu/
