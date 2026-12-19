// Every component in the library: its page, its place in the sidebar, what it
// is for, and its props. The playground on each page (preview, controls and
// code) is in ./playground/specs.tsx.

export interface Prop {
  name: string;
  type: string;
  default?: string;
  description: string;
}
export interface DocEvent {
  name: string;
  /** What event.detail holds. */
  detail?: string;
  when: string;
}
export interface Doc {
  slug: string;
  name: string;
  group: string;
  /** One line for the sidebar search and the overview cards. */
  summary: string;
  /** A short paragraph at the top of its page. */
  description: string;
  props: Prop[];
  /** Events the Astro version fires (custom DOM events that bubble). */
  events?: DocEvent[];
  /** Other components on the same page. */
  also?: string[];
}

export const GROUPS = ['Foundation', 'Buttons', 'Menus', 'Inputs', 'Timeline', 'On pictures', 'Windows and messages'] as const;

const dropProps: Prop[] = [
  { name: 'kind', type: "'glass' | 'frost' | 'clear'", default: "'glass'", description: 'The type of glass. `glass` bends and brightens what is behind it, `frost` blurs it, and `clear` barely tints it. Use `glass` and `frost` anywhere. Use `clear` only over photos and video, with bold, bright labels, and don’t mix it with the other kinds in one place.' },
  { name: 'shape', type: "'pill' | 'round'", default: "'pill'", description: 'A pill as wide as its label, or a circle for an icon.' },
  { name: 'size', type: "'xs' | 'sm' | 'md' | 'lg'", default: "'md'", description: 'The height: 36, 44, 56 or 64 px. Every control uses this scale. Use `xs` for small tools over a preview or in a dense panel. On touch screens, `xs` still has a 44 px touch area.' },
  { name: 'pale', type: 'boolean', description: 'Makes the glass milkier, so it stands out on a busy picture.' },
  { name: 'disabled', type: 'boolean', description: 'Dims the label and ignores presses. It sets `aria-disabled`.' },
  { name: 'hidden', type: 'boolean', description: 'Hides it: the glass shrinks and fades out. In a Group with an `anchor`, it shrinks into the anchor.' },
  { name: 'anchor', type: 'boolean', description: 'Hidden items in the same Group shrink into this one, and grow back out of it when shown.' },
  { name: 'fill', type: 'number | boolean', description: 'Fills it with colour by hand, from 0 to 1. `true` fills it completely. `false` means it never fills, even when pressed. Fill one main action, not every button.' },
  { name: 'tone', type: "'accent' | 'danger'", default: "'accent'", description: 'The colour it fills with.' },
];

export const DOCS: Doc[] = [
  // ---------- Foundation ----------
  {
    slug: 'surface',
    name: 'Surface',
    group: 'Foundation',
    summary: 'The container that draws the glass for the components inside it.',
    description:
      'The container that draws the glass. Put glass components inside it, and give it a size. Pick a ready-made tone, or set the colours as CSS custom properties.',
    props: [
      { name: 'material', type: "'thin' | 'regular' | 'thick'", description: 'Makes it a frosted panel. It blurs the page backdrop set in `--lg-backdrop` and tints it with the tone’s page colour. Use `thin` for bars over media, `regular` for menus and sidebars, and `thick` for panels of text.' },
      { name: 'tone', type: "'sky' | 'dusk' | 'mint' | 'night'", default: "'sky'", description: 'A ready-made set of background and accent colours.' },
      { name: 'as', type: 'element', default: "'div'", description: 'The HTML element to render.' },
      { name: 'options', type: '{ maxScale?: number; reducedMotion?: boolean }', description: 'React only. It is read once, when the Surface mounts. `maxScale` limits how many device pixels per CSS pixel the glass is drawn at, 2 by default. `reducedMotion` makes changes happen at once instead of animating. By default it follows the user’s reduced-motion setting.' },
      { name: '--lg-ground-1/2/3, --lg-accent, --lg-danger, --lg-thread, --lg-shadow', type: 'CSS', description: 'The colours the glass uses. `--lg-ground-1/2/3` are the background colours behind it. You can change them at any time.' },
    ],
  },
  {
    slug: 'group',
    name: 'Group',
    group: 'Foundation',
    summary: 'Joins the glass of its children into one shape.',
    description:
      'A row or column of controls whose glass is drawn as one shape. When two controls come close, their glass merges, and it merges a little more for a moment after the layout changes. Hidden controls shrink into the one marked `anchor`, and grow back out of it when shown.',
    props: [
      { name: 'merge', type: 'number', default: '10', description: 'How close two controls must be for their glass to merge, in pixels.' },
      { name: 'runny', type: 'number', default: '30', description: 'How much further the glass merges for a moment after a change, in pixels.' },
      { name: 'flood', type: 'number | boolean', description: 'Fills the whole group with the accent colour, as one shape. `true` fills it completely, and a number from 0 to 1 fills it part of the way.' },
      { name: 'kind', type: "'glass' | 'frost' | 'clear' | 'thread'", description: 'One type of glass for every control in the group.' },
      { name: 'direction', type: "'row' | 'column'", default: "'row'", description: 'Lines the controls up in a row or in a column.' },
    ],
  },
  {
    slug: 'icon',
    name: 'Icon',
    group: 'Foundation',
    summary: 'A set of 24×24 line icons in the text colour.',
    description: 'A set of line icons that take the text colour. Icons are decorative, so give the button around them an accessible name. In plain HTML, `iconSvg(name)` returns the SVG as a string.',
    props: [
      { name: 'name', type: 'IconName', description: 'The icon’s name, from the list below.' },
      { name: 'size', type: 'number', default: '22', description: 'The width and height, in px.' },
    ],
  },

  // ---------- Buttons ----------
  {
    slug: 'button',
    name: 'Button',
    group: 'Buttons',
    summary: 'A button with a glass background, for actions over content.',
    description: 'A button with a glass background. Use it for actions shown over content, such as photos, video or panels.',
    props: [...dropProps, { name: 'href', type: 'string', description: 'Renders a link instead of a button.' }],
  },
  {
    slug: 'toggle',
    name: 'Toggle',
    group: 'Buttons',
    summary: 'A button that stays on or off, and fills with colour when it is on.',
    description: 'A button that stays on or off. Use it for settings you switch, such as mute or bold. It fills with the accent colour when it is on, and sets `aria-pressed`.',
    props: [
      { name: 'pressed / defaultPressed', type: 'boolean', description: 'Whether it is on. Use `pressed` to control it, or `defaultPressed` to set how it starts. In Astro, use `pressed`.' },
      { name: 'onPressedChange', type: '(pressed: boolean) => void', description: 'Runs with the new state when it is switched. React only. In Astro, listen for the `lg-change` event.' },
      { name: 'onContent', type: 'ReactNode', description: 'What it shows while it is on, in place of its children. In Astro, use `slot="on"`.' },
      ...dropProps.slice(0, 5),
    ],
    events: [
      { name: 'lg-change', detail: `{ pressed }`, when: 'It was switched on or off.' },
    ],
  },
  {
    slug: 'confirm-button',
    name: 'ConfirmButton',
    group: 'Buttons',
    summary: 'A two-step button for destructive actions, such as delete.',
    description: 'A button that asks for confirmation before a destructive action, such as delete. The first press turns it red and shows the confirm label, and the second press confirms. It resets after a few seconds, on Escape, or when you press elsewhere.',
    props: [
      { name: 'onConfirm', type: '() => void', description: 'Runs on the second press. React only. In Astro, listen for the `lg-confirm` event.' },
      { name: 'confirmLabel', type: 'ReactNode / string', default: "'Delete?'", description: 'What it says while it waits for the second press.' },
      { name: 'confirmAria', type: 'string', default: "'Press again to confirm'", description: 'Its accessible name while it waits for the second press.' },
      { name: 'wait', type: 'number', default: '3500', description: 'How long it waits for the second press, in ms.' },
    ],
    events: [
      { name: 'lg-confirm', when: 'It was pressed a second time. Run the action here.' },
    ],
  },
  {
    slug: 'progress-button',
    name: 'ProgressButton',
    group: 'Buttons',
    summary: 'A button that shows progress while a task runs, then shows that it is done.',
    description: 'A button for tasks that take a while, such as Save or Upload. While the task runs, it turns round and fills with colour, with the percentage in the middle. When the task is done, it shows a tick.',
    props: [
      { name: 'progress', type: "null | number | 'done'", description: 'The task’s state: `null` at rest, 0 to 1 while it runs, and `done` when it has finished. React only. In Astro, call `setProgress(el, value)` from `@ignaciocabeza/liquidglass`.' },
      { name: 'doneLabel', type: 'ReactNode / string', default: '✓ Saved', description: 'What it says when the task is done.' },
      ...dropProps.slice(0, 3),
    ],
  },

  // ---------- Menus ----------
  {
    slug: 'expand',
    name: 'Expand',
    group: 'Menus',
    summary: 'A button that opens into a row of buttons.',
    description: 'A button that opens into a row of related buttons, which grow out of it. With `replace`, the buttons take the trigger’s place while it is open. For example, Edit clip can turn into Cut, Mute, Delete and Done.',
    props: [
      { name: 'trigger', type: 'ReactNode', description: 'What the trigger button shows. In Astro, use `slot="trigger"`.' },
      { name: 'triggerLabel', type: 'string', description: 'The trigger’s accessible name.' },
      { name: 'triggerShape', type: "'round' | 'pill'", default: "'round'", description: 'The trigger’s shape: a circle or a pill.' },
      { name: 'replace', type: 'boolean', description: 'Hides the trigger while it is open, so the buttons take its place.' },
      { name: 'autoClose', type: 'boolean', default: 'true unless replace', description: 'Closes it when you pick a button, press Escape or press elsewhere.' },
      { name: 'open / defaultOpen / onOpenChange', type: 'boolean', description: 'Whether it is open, how it starts, and a function that runs when it opens or closes. React only. In Astro, listen for the `lg-toggle` event.' },
      { name: 'item / close (Astro)', type: 'boolean', description: 'Astro only, set on a Button inside it. `item` shows the button only while it is open. `close` makes the button close it.' },
    ],
    events: [
      { name: 'lg-toggle', detail: `{ open }`, when: 'It opened or closed.' },
    ],
  },
  {
    slug: 'popover',
    name: 'Popover',
    group: 'Menus',
    summary: 'A round button that opens a menu above or below it.',
    description: 'A round button that opens a menu of `MenuItem` rows. The menu opens below the button when there is room and above it when there is not, and moves sideways to stay on screen. Picking an item closes the menu.',
    props: [
      { name: 'size', type: "'xs' | 'sm' | 'md' | 'lg'", default: "'md'", description: 'The height of the round button: 36, 44, 56 or 64 px.' },
      { name: 'label', type: 'string', default: "'Menu'", description: 'The button’s accessible name.' },
      { name: 'trigger', type: 'ReactNode', default: 'three dots', description: 'What the button shows. In Astro, use `slot="trigger"`.' },
      { name: 'side', type: "'auto' | 'top' | 'bottom'", default: "'auto'", description: 'Where the menu opens. `auto` opens it below when there is room, and above when there is not.' },
      { name: 'align', type: "'start' | 'end'", default: "'end'", description: 'Which edge of the button the menu lines up with.' },
      { name: 'kind', type: "'frost' | 'glass'", default: "'frost'", description: 'The type of glass for the button and the menu.' },
      { name: 'open / defaultOpen / onOpenChange', type: 'boolean', description: 'Whether the menu is open, how it starts, and a function that runs when it opens or closes. React only.' },
    ],
    also: ['MenuItem'],
  },
  {
    slug: 'toolbar',
    name: 'Toolbar',
    group: 'Menus',
    summary: 'A bar of small tools, with an optional menu.',
    description: 'A bar of small tools, like the text toolbar of an editor. A tool fills with colour when it is on. The bar can have a menu, such as a font menu, which opens below it when there is room and above it when there is not.',
    props: [
      { name: 'size', type: "'xs' | 'sm' | 'md' | 'lg'", default: "'sm'", description: 'The height of the bar: 36, 44, 56 or 64 px. The tools are 8 px shorter.' },
      { name: 'menu', type: 'ReactNode', description: 'The menu’s content. In Astro, use `slot="menu"`.' },
      { name: 'menuOpen', type: 'boolean', description: 'Shows the menu.' },
      { name: 'menuSide', type: "'auto' | 'top' | 'bottom'", default: "'auto'", description: 'Where the menu opens. `auto` opens it below when there is room, and above when there is not.' },
      { name: 'Tool pressed / checked / wide / expanded', type: 'boolean', description: 'Props of each Tool. `pressed` shows the tool as on. `checked` marks the chosen row in a menu. `wide` makes room for a label and an arrow. `expanded` says that its menu is open.' },
      { name: 'Tool toggle / radio / menuTrigger (Astro)', type: 'boolean', description: 'Astro only. `toggle` switches the tool on and off when you click it. `radio` makes it one choice of several, and fires `lg-change` with `{ value }`. `menuTrigger` makes it open and close the menu.' },
    ],
    also: ['Tool'],
  },
  {
    slug: 'nav',
    name: 'Nav',
    group: 'Menus',
    summary: 'A navigation bar that marks the current page and can open menus.',
    description: 'A navigation bar of links that marks the page you are on. A highlight follows the link you point at, and an item with its own links opens a menu. This site’s header is a Nav.',
    props: [
      { name: 'size', type: "'xs' | 'sm' | 'md' | 'lg'", default: "'sm'", description: 'The height: 36, 44, 56 or 64 px, the same scale as Button.' },
      { name: 'marker', type: "'fill' | 'glass' | 'text' | 'check'", default: "'fill'", description: 'How the current item is marked: filled with colour, on plain glass with accent text, in accent text with a small bar, or (in a menu) with a tick before it.' },
      { name: 'material', type: "'thin' | 'regular' | 'thick'", description: 'Blurs and veils what is behind the bar, so it stays visible on a photo. By default the bar is glass only.' },
      { name: 'items', type: '({ label, href, current? } | { label, items })[]', description: 'The links, and menus of links. `current` marks the page you are on, and a menu that holds it is marked too.' },
      { name: 'label', type: 'string', description: 'The navigation’s accessible name.' },
      { name: 'tone', type: "'sky' | 'dusk' | 'mint' | 'night'", description: 'A ready-made set of background colours behind the glass. By default they are a pale blue-grey. You can also set `--lg-ground-1/2/3` on `.lg-nav-glass`.' },
      { name: '--lg-nav-h', type: 'CSS length', default: '48px', description: 'The height of the bar.' },
    ],
    events: [
      { name: 'lg-toggle', detail: `{ open, trigger, menu }`, when: 'A menu opened or closed.' },
      { name: 'lg-change', detail: `{ value }`, when: 'An item with a `value` was chosen. Links don’t fire this event.' },
    ],
  },
  {
    slug: 'side-nav',
    name: 'SideNav',
    group: 'Menus',
    summary: 'A sidebar of links in sections that marks the current page.',
    description: 'A sidebar of links in sections, with a glass scrollbar. It marks the page you are on and starts with it in view, and a highlight moves to the link you hover or focus. This site’s sidebar is a SideNav.',
    props: [
      { name: 'material', type: "'thin' | 'regular' | 'thick'", description: 'Makes the sidebar a frosted panel over the page backdrop, like `material` on Surface.' },
      { name: 'compact', type: 'boolean', default: 'false', description: 'Shows it as a tab bar: one row with only the links marked `tab`. The change is animated. In plain JavaScript, call `setCompact(nav, on)`.' },
      { name: 'sections[].items[].icon / tab', type: 'IconName / boolean', description: '`icon` shows an icon before the label, or above it in the tab bar. `tab` keeps the link in the compact tab bar.' },
      { name: 'edge', type: "boolean | 'soft' | 'hard' | 'dim'", default: 'true', description: 'Fades content where it reaches an edge with more content past it. `soft` blurs and fades it. `hard` is one even band, for pinned headers. `dim` darkens it, and dark backgrounds use `dim` by default. `false` turns it off, and `--lg-scroll-edge: 0px` turns it off everywhere.' },
      { name: 'marker', type: "'fill' | 'glass' | 'text'", default: "'fill'", description: 'How the current item is marked: filled with colour, on plain glass with accent text, or in accent text with a small bar.' },
      { name: 'sections', type: '{ title?, items: { label, href, current? }[] }[]', description: 'The links, in sections with an optional heading. `current` marks the page you are on.' },
      { name: 'label', type: 'string', description: 'The navigation’s accessible name.' },
      { name: 'ground', type: 'string', description: 'A flat background colour for the list, usually your page’s. Only the highlights then show as glass.' },
      { name: 'tone', type: "'sky' | 'dusk' | 'mint' | 'night'", description: 'A ready-made set of background colours for the glass, instead of `ground`.' },
    ],
  },
  {
    slug: 'segmented',
    name: 'Segmented',
    group: 'Menus',
    summary: 'A control for choosing one of a few options, which also works as tabs.',
    description: 'A row of options where exactly one is chosen. It is a radio group, so the arrow keys change the choice. The glass slides to the chosen option and can change shape to fit it.',
    props: [
      { name: 'size', type: "'xs' | 'sm' | 'md' | 'lg'", default: "'md'", description: 'The height: 36, 44, 56 or 64 px, the same scale as Button. Use `sm` in forms and `xs` on toolbars.' },
      { name: 'options', type: '{ value, label, thumb?: [w, h], ariaLabel? }[]', description: 'The choices. `thumb` sets the width and height of the glass under an option when it is chosen. `ariaLabel` names an option that has no text.' },
      { name: 'value / defaultValue / onValueChange', type: 'string', description: 'The chosen value, the starting value, and a function that runs when it changes. React only. In Astro, set `value` and listen for the `lg-change` event.' },
      { name: 'tray', type: 'boolean', default: 'true', description: 'Shows a light background behind the options.' },
      { name: 'label', type: 'string', description: 'The group’s accessible name.' },
    ],
    events: [
      { name: 'lg-change', detail: `{ value }`, when: 'Another option was chosen.' },
    ],
  },

  // ---------- Inputs ----------
  {
    slug: 'slider',
    name: 'Slider',
    group: 'Inputs',
    summary: 'A control for choosing a value in a range.',
    description: 'A control for choosing a value in a range, such as volume or brightness. It is a native range input, so keyboard, forms and screen readers work.',
    props: [
      { name: 'size', type: "'xs' | 'sm' | 'md' | 'lg'", default: "'md'", description: 'The height: 36, 44, 56 or 64 px. The knob grows with it.' },
      { name: 'label', type: 'string', description: 'The input’s accessible name.' },
      { name: 'value / defaultValue / onValueChange', type: 'number', description: 'The value, the starting value, and a function that runs when it changes. React only. In Astro, set `value` and listen for the input’s own `input` event.' },
      { name: 'min / max / step', type: 'number', default: '0 / 100 / 1', description: 'The same as on any range input.' },
      { name: 'icon', type: 'IconName', description: 'An icon on the knob.' },
      { name: 'valueText', type: '(v) => string', description: 'How screen readers read the value aloud, such as `v => v + "%"`. React only.' },
      { name: '--lg-knob', type: 'CSS', default: '46px', description: 'The size of the knob.' },
    ],
  },
  {
    slug: 'switch',
    name: 'Switch',
    group: 'Inputs',
    summary: 'An on/off switch for a setting.',
    description: 'An on/off switch for a setting, such as Wi-Fi or notifications. It is a real button with `role="switch"`, so clicks, Space, Enter and screen readers work. While you press or drag it, its knob turns into glass.',
    props: [
      { name: 'checked / defaultChecked / onCheckedChange', type: 'boolean', description: 'Whether it is on, how it starts, and a function that runs when it changes. React only. In Astro, set `checked` and listen for the `lg-change` event.' },
      { name: 'label', type: 'string', description: 'Its accessible name, for when no visible label names it.' },
      { name: 'disabled', type: 'boolean', description: 'Stops it from being used, as on any button.' },
      { name: '--lg-switch-off', type: 'CSS', default: 'grey', description: 'The colour of the track when it is off. When it is on, the track uses `--lg-accent`.' },
    ],
    events: [
      { name: 'lg-change', detail: `{ checked }`, when: 'It was switched by a click, a key or a drag. Cancel the event to keep it as it was.' },
    ],
  },
  {
    slug: 'select',
    name: 'Select',
    group: 'Inputs',
    summary: 'A dropdown for choosing one option from a list.',
    description: 'A dropdown for choosing one option from a list. It shows the current choice; press it to open the list. For two to four short options, use Segmented instead.',
    props: [
      { name: 'size', type: "'xs' | 'sm' | 'md' | 'lg'", default: "'sm'", description: 'The height: 36, 44, 56 or 64 px, the same scale as Button.' },
      { name: 'marker', type: "'check' | 'fill' | 'glass' | 'text'", default: "'check'", description: 'How the chosen option is marked in the list: a tick before it, filled with colour, on plain glass with accent text, or in accent text with a small bar.' },
      { name: 'material', type: "'thin' | 'regular' | 'thick'", default: "'regular'", description: 'How much the button blurs and veils what is behind it, so it stays visible on a photo.' },
      { name: 'options', type: '{ value, label }[]', description: 'The choices.' },
      { name: 'value', type: 'string', description: 'The chosen value. By default, the first option is chosen.' },
      { name: 'onValueChange', type: '(value: string) => void', description: 'Runs when an option is chosen. React only.' },
      { name: 'label', type: 'string', description: 'Its accessible name.' },
      { name: 'tone', type: "'sky' | 'dusk' | 'mint' | 'night'", description: 'A ready-made set of background colours behind the glass. By default they are a pale blue-grey.' },
    ],
    events: [
      { name: 'lg-change', detail: `{ value }`, when: 'An option was chosen.' },
    ],
  },
  {
    slug: 'dropzone',
    name: 'DropZone',
    group: 'Inputs',
    summary: 'An area for adding files, by choosing them or dropping them on it.',
    description: 'An area for adding files. Press it to choose files, or drag files onto it. While files are dragged over it, the whole area fills with colour.',
    props: [
      { name: 'onFiles', type: '(files: File[]) => void', description: 'Runs with the files when they are chosen or dropped. React only. In Astro, listen for the `lg-files` event.' },
      { name: 'accept / multiple', type: 'string / boolean', default: "— / true", description: 'The same as on a file input.' },
      { name: 'label / hint / overLabel', type: 'ReactNode / string', description: '`label` is the main text. `hint` is the smaller text under it, hidden on touch screens. `overLabel` is the text shown while files are dragged over it.' },
    ],
    events: [
      { name: 'lg-files', detail: `{ files }`, when: 'Files were chosen or dropped on it.' },
    ],
  },
  {
    slug: 'scroll-area',
    name: 'ScrollArea',
    group: 'Inputs',
    summary: 'A scrolling area with a glass scrollbar.',
    description: 'A scrolling area with a slim glass scrollbar in place of the browser’s. The content scrolls as usual with the wheel, touch, keys and screen readers. Press the track to scroll by a page.',
    props: [
      { name: 'material', type: "'thin' | 'regular' | 'thick'", description: 'Makes the area a frosted panel over the page backdrop, like `material` on Surface. Don’t use it with `ground`.' },
      { name: 'edge', type: "boolean | 'soft' | 'hard' | 'dim'", default: 'true', description: 'Fades content where it reaches an edge with more content past it. `soft` blurs and fades it. `hard` is one even band, for pinned headers. `dim` darkens it, and dark backgrounds use `dim` by default. `false` turns it off, and `--lg-scroll-edge: 0px` turns it off everywhere.' },
      { name: 'ground', type: 'string', description: 'A flat background colour for the content, usually your page’s. Only the scrollbar then shows as glass.' },
      { name: 'tone', type: "'sky' | 'dusk' | 'mint' | 'night'", description: 'A ready-made set of background colours for the glass, instead of `ground`.' },
      { name: 'label', type: 'string', description: 'The scrolling region’s accessible name.' },
      { name: 'focusable', type: 'boolean', default: 'true', description: 'Whether the area itself is in the tab order, so keyboard users can reach it and scroll it with the arrow keys. Set it to `false` when the content is mostly links and buttons: Tab reaches each of them and scrolls it into view, so the extra stop isn’t needed. A click or tap never shows the area’s focus ring.' },
      { name: '--lg-thread', type: 'CSS', default: '#93aabd', description: 'The colour of the scrollbar thumb.' },
      { name: '--lg-bar-room / --lg-thumb / --lg-thumb-hover', type: 'CSS', default: '21px / 5px / 9px', description: 'The width of the scrollbar’s gutter, and the width of the thumb at rest and when you point at it or drag it. The thumb sits in the middle of the gutter.' },
    ],
  },

  // ---------- Timeline ----------
  {
    slug: 'timeline',
    name: 'Timeline',
    group: 'Timeline',
    summary: 'A video timeline with clips, a playhead and trim handles.',
    description: 'A video editor’s timeline of clips. Drag along it to move the playhead, which magnifies the clips under it. The clip under the playhead has handles at its ends: drag them, or use the arrow keys, to trim it.',
    props: [
      { name: 'clips', type: '{ id, length, max?, min?, color?, thumb?, label? }[]', description: 'The clips, in order. `length` is how many seconds a clip plays. `min` and `max` limit how far it can be trimmed. `color` or `thumb` fills it with a colour or a picture.' },
      { name: 'time', type: 'number', description: 'Where the playhead is, in seconds.' },
      { name: 'onSeek / onTrim', type: 'functions', description: 'Run when the playhead moves and when a clip is trimmed. React only. In Astro, listen for the `lg-seek` and `lg-trim` events.' },
      { name: 'trim', type: 'boolean', default: 'true', description: 'Shows the trim handles.' },
    ],
    events: [
      { name: 'lg-seek', detail: `{ time }`, when: 'The playhead was moved.' },
      { name: 'lg-trim', detail: `{ index, length, edge }`, when: 'A clip was trimmed. `edge` says which end moved.' },
    ],
  },
  {
    slug: 'thread',
    name: 'Thread',
    group: 'Timeline',
    summary: 'A line on the timeline for an item, such as a title or a sticker.',
    description: 'A thin coloured line that shows when an item, such as a title or a sticker, appears on the timeline. It grows into a glass pill with the item’s name when you hover it, when the item is on screen at the current time, or when it is selected.',
    props: [
      { name: 'label', type: 'string', description: 'Shows the item’s name when the thread grows into a pill.' },
      { name: 'icon', type: 'IconName', description: 'An icon before the name.' },
      { name: 'active', type: 'boolean', description: 'Shows it as a pill. Set it while the item is on screen at the current time.' },
      { name: 'pressed', type: 'boolean', description: 'Shows it as selected: it fills with colour and shows its handles. In Astro, add `toggle` to select it with a click.' },
    ],
  },
  {
    slug: 'sound',
    name: 'Sound',
    group: 'Timeline',
    summary: 'An audio clip on the timeline, shown as a waveform.',
    description: 'An audio clip on the timeline, shown as its waveform. Quieter parts are drawn thinner. Use `samplePeaks()` for placeholder data, or pass your own loudness values.',
    props: [
      { name: 'name', type: 'string', description: 'The clip’s name, shown on the left.' },
      { name: 'peaks', type: 'number[]', description: 'The loudness along the sound, each value from 0 to 1.' },
      { name: 'played', type: 'number', default: '0', description: 'How much has played, from 0 to 1.' },
      { name: 'volume', type: 'number', default: '1', description: 'The volume, from 0 to 1. A quieter sound is drawn thinner.' },
      { name: 'pressed', type: 'boolean', description: 'Shows it as selected: it fills with colour and the waveform turns white.' },
    ],
  },
  {
    slug: 'take',
    name: 'Take',
    group: 'Timeline',
    summary: 'A recording indicator that shows the sound level.',
    description: 'A circle that shows what is being recorded: the camera image, mirrored, or a microphone when recording sound only. A white ring grows with the input level. A countdown can show in large digits in the middle.',
    props: [
      { name: 'stream', type: 'MediaStream', description: 'A camera stream to show. React only. In Astro, set the video’s `srcObject` and `mode="camera"`.' },
      { name: 'level', type: 'number', description: 'How loud the input is now, from 0 to 1. In CSS, set `--lg-level`.' },
      { name: 'count', type: 'ReactNode', description: 'A countdown before recording starts.' },
      { name: 'size', type: 'number', default: '180', description: 'Its diameter, in px.' },
    ],
  },

  // ---------- On pictures ----------
  {
    slug: 'media',
    name: 'Media',
    group: 'On pictures',
    summary: 'An image, video or canvas that the glass over it bends.',
    description: 'An image, video or canvas that the glass over it bends. Put it inside a Surface, under your glass controls. For a canvas you draw on every frame, set `live`.',
    props: [
      { name: 'as', type: "'img' | 'video' | 'canvas'", default: "'img'", description: 'The element to render.' },
      { name: 'shadow', type: 'boolean', default: 'true', description: 'Adds a soft shadow under it.' },
      { name: 'spring', type: 'boolean', default: 'true', description: 'Animates it to a new size or position, instead of jumping.' },
      { name: 'live', type: 'boolean', description: 'For a canvas you draw on every frame. The glass shows each new frame at full sharpness. A playing video does this by itself.' },
    ],
    also: ['Tray'],
  },
  {
    slug: 'pane',
    name: 'Pane',
    group: 'On pictures',
    summary: 'A frame for selecting, moving and resizing an object on a picture.',
    description: 'A frame for an object on a picture, such as a text box or a sticker. Press it to select it, drag it to move it, and drag its corner to resize it. Arrow keys move it and Escape deselects it.',
    props: [
      { name: 'x / y', type: 'number', description: 'Its top left corner, in px, inside the nearest positioned parent.' },
      { name: 'scale', type: 'number', default: '1', description: 'The size of its content. Dragging the corner changes it.' },
      { name: 'selected', type: 'boolean', description: 'Shows it as selected, with its glass frame.' },
      { name: 'fontSize', type: 'number', default: '30', description: 'The font size of its content at scale 1.' },
      { name: 'shape', type: `'rounded' | 'circle' | 'square'`, default: `'rounded'`, description: 'The shape of the frame, to match what it holds.' },
      { name: 'width / height', type: 'number', description: 'A fixed size at scale 1, in px. Use it for an empty pane over something your app draws.' },
      { name: 'bounds', type: 'element | selector | () => area', description: 'The area it can be dragged in. By default, its positioned parent. In Astro, it takes a selector.' },
      { name: 'onMove / onResize / onSelect', type: 'functions', description: 'Run when it is moved, resized, or selected. React only. In Astro, listen for the `lg-move`, `lg-resize` and `lg-select` events.' },
    ],
    events: [
      { name: 'lg-select', detail: `{ selected }`, when: 'It was selected or deselected.' },
      { name: 'lg-move', detail: `{ x, y }`, when: 'It was moved.' },
      { name: 'lg-resize', detail: `{ scale }`, when: 'Its corner was dragged to resize it.' },
    ],
  },
  {
    slug: 'lens',
    name: 'Lens',
    group: 'On pictures',
    summary: 'A round magnifier over a picture.',
    description: 'A round glass lens that magnifies the background and the pictures under it. Place it by its centre. When you move it, it slides to the new place.',
    props: [
      { name: 'x / y', type: 'number', description: 'Its centre, in px from the surface’s top left corner.' },
      { name: 'size', type: 'number', default: '96', description: 'Its diameter, in px.' },
    ],
  },
  {
    slug: 'glass-text',
    name: 'GlassText',
    group: 'On pictures',
    summary: 'Text made of glass, like the lock-screen clock.',
    description: 'One line of text with glass letters that bend the picture behind them. Put it on a Surface over a picture. Screen readers read the text as usual, and without WebGL it shows as frosted text.',
    props: [
      { name: 'children', type: 'string', description: 'The text, on one line.' },
      { name: 'font-size / font-weight', type: 'CSS', default: '— / 800', description: 'Its size and weight. Big, bold letters show the glass best.' },
    ],
  },
  {
    slug: 'plate',
    name: 'Plate',
    group: 'On pictures',
    summary: 'A glass background that keeps text on a picture readable.',
    description: 'A background for text on pictures and video, so the text stays readable. It is blue with white text, or pale with dark text. It is plain CSS and does not need a Surface.',
    props: [{ name: 'tone', type: "'blue' | 'pale'", default: "'blue'", description: 'Blue glass with white text, or pale glass with dark text.' }],
  },

  // ---------- Windows and messages ----------
  {
    slug: 'dialog',
    name: 'Dialog',
    group: 'Windows and messages',
    summary: 'A modal window for a short task or a question.',
    description: 'A modal window for a short task or a question. It opens from the button that pressed it, keeps focus inside, and closes with Escape, the backdrop or the close button. It does not need a Surface.',
    props: [
      { name: 'open / onClose', type: 'boolean / () => void', description: 'Whether it is open, and a function that runs when it closes. React only. In Astro, any element with `data-lg-dialog="<id>"` opens it.' },
      { name: 'title', type: 'ReactNode / string', description: 'Its heading.' },
      { name: 'closeLabel', type: 'string', default: "'Close'", description: 'The accessible name of the close button.' },
      { name: 'openDialog(el, from?) / closeDialog(el)', type: 'from @ignaciocabeza/liquidglass', description: 'Open or close any `.lg-dialog` from a script, with the same animation. It opens from `from`, or from the focused element if you leave it out.' },
    ],
  },
  {
    slug: 'command-menu',
    name: 'CommandMenu',
    group: 'Windows and messages',
    summary: 'A ⌘K menu for searching pages and actions.',
    description: 'A dialog with a search field for finding pages and actions. Typing filters the list and puts name matches first, and the arrow keys and Enter choose a result. This site’s search is a CommandMenu.',
    props: [
      { name: 'items', type: '{ label, hint?, keywords?, href?, value?, searchOnly? }[]', description: 'What it can find. Choosing an item with `href` opens that link. Choosing an item with `value` reports the value to you. Items with `searchOnly` show only once something is typed.' },
      { name: 'open / onOpenChange', type: 'boolean / (open) => void', description: 'Whether it is open, and a function that runs when it opens or closes. React only. In Astro, any element with `data-lg-command="<id>"` opens it.' },
      { name: 'onSelect', type: '(value, item) => void', description: 'Runs when an item is chosen. React only.' },
      { name: 'shortcut', type: 'boolean', default: 'false', description: 'Lets ⌘K, Ctrl+K and / open and close it.' },
      { name: 'placeholder / label / empty', type: 'string', description: 'The search field’s placeholder, its accessible name, and the text shown when nothing matches.' },
      { name: 'id', type: 'string', description: 'Astro only. The id that `data-lg-command` points to.' },
    ],
    events: [
      { name: 'lg-select', detail: `{ value, href }`, when: 'An item was chosen. Cancel the event to stay on the page instead of following `href`.' },
    ],
  },
  {
    slug: 'notice',
    name: 'Notice',
    group: 'Windows and messages',
    summary: 'A message bar for status and errors.',
    description: 'A frosted bar for a status message, a success or an error. A small badge before the text shows which one it is. The × button hides it.',
    props: [
      { name: 'tone', type: "'info' | 'success' | 'danger'", default: "'info'", description: 'The kind of message: a status with a blue i, a success with a green ✓, or an error with a red !.' },
      { name: 'onDismiss', type: '() => void', description: 'Shows the × button, and runs when it is pressed. React only. In Astro, the × shows unless `dismissible` is false, and pressing it fires `lg-dismiss`.' },
    ],
    events: [
      { name: 'lg-dismiss', when: 'The × button was pressed.' },
    ],
  },
  {
    slug: 'tag',
    name: 'Tag',
    group: 'Windows and messages',
    summary: 'A small label for a value, such as a duration or a speed.',
    description: 'A small frosted label for values and hints, such as the length of a clip. It does not need a Surface.',
    props: [
      { name: 'round', type: 'boolean', description: 'Makes it a circle, for an icon.' },
      { name: 'tone', type: "'accent'", description: 'Fills it with the accent colour.' },
    ],
  },
  {
    slug: 'plain-button',
    name: 'PlainButton',
    group: 'Windows and messages',
    summary: 'Plain buttons and text fields for forms and dialogs, without glass.',
    description: 'Buttons and text fields for forms and dialogs, styled to match the glass. They don’t need a Surface. For text fields, use the `lg-input` class.',
    props: [
      { name: 'size', type: "'xs' | 'sm' | 'md' | 'lg'", default: "'sm'", description: 'The height: 36, 44, 56 or 64 px. The `lg-input` class takes the same sizes with `data-size`.' },
      { name: 'tone', type: "'accent'", description: 'Marks it as the main action, in the accent colour.' },
      { name: 'dialog', type: 'string', description: 'Astro only. Opens the `<dialog>` with this id.' },
    ],
  },
];

export const bySlug = new Map(DOCS.map((d) => [d.slug, d]));
