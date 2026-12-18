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
  { name: 'kind', type: "'glass' | 'frost' | 'clear'", default: "'glass'", description: 'The kind of glass under it: glass bends and brightens, frost blurs, clear barely tints. glass and frost work anywhere; clear only over photos and video, with bold, bright labels. Don’t mix clear with the others in one place.' },
  { name: 'shape', type: "'pill' | 'round'", default: "'pill'", description: 'A pill as wide as its label, or a circle.' },
  { name: 'size', type: "'sm' | 'md' | 'lg'", default: "'md'", description: '44, 56 or 64 px tall.' },
  { name: 'pale', type: 'boolean', description: 'Milkier glass, to stand out on a busy picture.' },
  { name: 'disabled', type: 'boolean', description: 'Dims the label and ignores presses (aria-disabled).' },
  { name: 'hidden', type: 'boolean', description: 'Hides it: the drop shrinks and fades out, into its group’s anchor if it has one.' },
  { name: 'anchor', type: 'boolean', description: 'Hidden drops of its group shrink into this one.' },
  { name: 'fill', type: 'number | boolean', description: '0 to 1 fills the drop by hand; false never fills, even when pressed. Fill one primary action, not every button.' },
  { name: 'tone', type: "'accent' | 'danger'", default: "'accent'", description: 'The colour it fills with.' },
];

export const DOCS: Doc[] = [
  // ---------- Foundation ----------
  {
    slug: 'surface',
    name: 'Surface',
    group: 'Foundation',
    summary: 'The container that draws the glass. Put glass components inside it.',
    description:
      'A surface puts one canvas behind its children and draws a drop of glass under every glass element inside it. Give it a size; the glass fills it. Pick a ready-made tone or set the colours as CSS custom properties.',
    props: [
      { name: 'tone', type: "'sky' | 'dusk' | 'mint' | 'night'", default: "'sky'", description: 'A ready-made background and accent colour.' },
      { name: 'as', type: 'element', default: "'div'", description: 'The element to render.' },
      { name: 'options', type: '{ maxScale?: number; reducedMotion?: boolean }', description: 'React only. Read when it mounts.' },
      { name: '--lg-ground-1/2/3, --lg-accent, --lg-danger, --lg-thread, --lg-shadow', type: 'CSS', description: 'The colours the glass uses. Change them at any time.' },
    ],
  },
  {
    slug: 'group',
    name: 'Group',
    group: 'Foundation',
    summary: 'Merges the drops of its children into one shape.',
    description:
      'Glass inside a group is drawn as one shape: drops that come near each other merge, and merge a little more for a moment after the layout changes. Mark one drop as the anchor: hidden drops shrink into it and grow back out of it when shown.',
    props: [
      { name: 'merge', type: 'number', default: '10', description: 'How close two drops must be to merge, in pixels.' },
      { name: 'runny', type: 'number', default: '30', description: 'How much further they merge for a moment after a change, in pixels.' },
      { name: 'flood', type: 'number | boolean', description: 'The whole group fills with the accent colour, as one shape.' },
      { name: 'kind', type: "'glass' | 'frost' | 'clear' | 'thread'", description: 'One kind of glass for the whole group.' },
      { name: 'direction', type: "'row' | 'column'", default: "'row'", description: 'How the drops line up.' },
    ],
  },
  {
    slug: 'icon',
    name: 'Icon',
    group: 'Foundation',
    summary: 'The icon set: 24×24 line icons in the text colour.',
    description: 'Icons are decorative: give the button around them an accessible name. In plain HTML, iconSvg(name) returns the SVG as a string.',
    props: [
      { name: 'name', type: 'IconName', description: 'One of the names below.' },
      { name: 'size', type: 'number', default: '22', description: 'Width and height in px.' },
    ],
  },

  // ---------- Buttons ----------
  {
    slug: 'button',
    name: 'Button',
    group: 'Buttons',
    summary: 'A button on a glass drop. Reacts to the pointer and to presses.',
    description: 'A <button> (or a link, with href) with a drop of glass under it. The label sits on the glass, and the glass follows the button with a spring animation wherever the layout puts it.',
    props: [...dropProps, { name: 'href', type: 'string', description: 'Renders a link instead of a button.' }],
  },
  {
    slug: 'toggle',
    name: 'Toggle',
    group: 'Buttons',
    summary: 'A button with an on and an off state. Fills with colour when on.',
    description: 'Pressed, the drop fills with the accent colour from the bottom, with a ripple, and the label turns white once the colour reaches it. It sets aria-pressed.',
    props: [
      { name: 'pressed / defaultPressed', type: 'boolean', description: 'On or off (controlled or not). Astro: pressed.' },
      { name: 'onPressedChange', type: '(pressed: boolean) => void', description: 'React. Astro fires lg-change { pressed }.' },
      { name: 'onContent', type: 'ReactNode', description: 'What it shows while on. Astro: slot="on".' },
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
    summary: 'A two-step button for destructive actions. Turns red to confirm.',
    description: 'The first press asks for confirmation: the drop widens, fills with the danger colour and shows the confirm label. The second press confirms. It resets after a few seconds, on Escape, or when you press elsewhere.',
    props: [
      { name: 'onConfirm', type: '() => void', description: 'React: runs on the second press. Astro fires lg-confirm.' },
      { name: 'confirmLabel', type: 'ReactNode / string', default: "'Delete?'", description: 'What it says while it waits.' },
      { name: 'confirmAria', type: 'string', default: "'Press again to confirm'", description: 'Its accessible name while it waits.' },
      { name: 'wait', type: 'number', default: '3500', description: 'How long it waits for the second press, in ms.' },
    ],
    events: [
      { name: 'lg-confirm', when: 'The second press: do what it asked about.' },
    ],
  },
  {
    slug: 'progress-button',
    name: 'ProgressButton',
    group: 'Buttons',
    summary: 'A button that shows progress while work runs, then a done state.',
    description: 'At rest it shows its label. While busy it becomes round and fills with colour; the number turns white where the colour has reached it. When done it shows a tick.',
    props: [
      { name: 'progress', type: "null | number | 'done'", description: 'React. null at rest, 0 to 1 while working, done when finished.' },
      { name: 'doneLabel', type: 'ReactNode / string', default: '✓ Saved', description: 'What it says when done.' },
      ...dropProps.slice(0, 3),
    ],
  },

  // ---------- Menus ----------
  {
    slug: 'expand',
    name: 'Expand',
    group: 'Menus',
    summary: 'A button that expands into a row of buttons.',
    description: 'A button that opens into a row of buttons: their glass grows out of the trigger. With replace, the trigger is replaced by its items (Edit clip turning into Cut, Mute, Delete, Done).',
    props: [
      { name: 'trigger', type: 'ReactNode', description: 'What the trigger shows. Astro: slot="trigger".' },
      { name: 'triggerLabel', type: 'string', description: 'The trigger’s accessible name.' },
      { name: 'triggerShape', type: "'round' | 'pill'", default: "'round'", description: 'The trigger’s shape.' },
      { name: 'replace', type: 'boolean', description: 'The trigger is replaced by the items while open.' },
      { name: 'autoClose', type: 'boolean', default: 'true unless replace', description: 'Picking an item, Escape or a press elsewhere closes it.' },
      { name: 'open / defaultOpen / onOpenChange', type: 'boolean', description: 'React. Astro fires lg-toggle { open }.' },
      { name: 'item / close (Astro)', type: 'boolean', description: 'On Button: shows only while open / closes it.' },
    ],
    events: [
      { name: 'lg-toggle', detail: `{ open }`, when: 'It opened or closed.' },
    ],
  },
  {
    slug: 'popover',
    name: 'Popover',
    group: 'Menus',
    summary: 'A round button that opens a menu above or below it, where it fits.',
    description: 'The menu panel grows out of the button as one piece of glass. It opens below the button when it fits and above it when it does not, and shifts sideways to stay on screen.',
    props: [
      { name: 'label', type: 'string', default: "'Menu'", description: 'The button’s accessible name.' },
      { name: 'trigger', type: 'ReactNode', default: 'three dots', description: 'What the button shows. Astro: slot="trigger".' },
      { name: 'side', type: "'auto' | 'top' | 'bottom'", default: "'auto'", description: 'Where the panel opens.' },
      { name: 'align', type: "'start' | 'end'", default: "'end'", description: 'Which edge of the button the panel lines up with.' },
      { name: 'kind', type: "'frost' | 'glass'", default: "'frost'", description: 'The glass of the button and panel.' },
      { name: 'open / defaultOpen / onOpenChange', type: 'boolean', description: 'React control of the panel.' },
    ],
    also: ['MenuItem'],
  },
  {
    slug: 'toolbar',
    name: 'Toolbar',
    group: 'Menus',
    summary: 'A bar of small tools with an optional menu.',
    description: 'A bar of small tools, like the text toolbar of an editor: a tool fills with colour when it is on. An optional menu (a font menu, for example) grows out of the bar. It opens below the bar when it fits, above it when it does not.',
    props: [
      { name: 'menu', type: 'ReactNode', description: 'The menu. Astro: slot="menu".' },
      { name: 'menuOpen', type: 'boolean', description: 'Shows the menu.' },
      { name: 'menuSide', type: "'auto' | 'top' | 'bottom'", default: "'auto'", description: 'Where the menu opens.' },
      { name: 'Tool pressed / checked / wide / expanded', type: 'boolean', description: 'A tool that is on; a chosen menu row; room for a label; its menu is open.' },
      { name: 'Tool toggle / radio / menuTrigger (Astro)', type: 'boolean', description: 'Flips on click; one of several (lg-change { value }); opens the menu.' },
    ],
    also: ['Tool'],
  },
  {
    slug: 'nav',
    name: 'Nav',
    group: 'Menus',
    summary: 'A navigation bar that marks the current page and opens menus.',
    description: 'The current page sits on a filled drop, and a second drop moves from it to the link you point at, then goes back. An item with links is a menu: a glass card that grows out of its trigger, settles under it with a small bounce, and shrinks back into it when it closes. This site’s header is one.',
    props: [
      { name: 'marker', type: "'fill' | 'glass' | 'text'", default: "'fill'", description: 'How the current item is marked: a filled drop, a plain glass drop with accent text, or accent text with a small bar.' },
      { name: 'items', type: '({ label, href, current? } | { label, items })[]', description: 'Links, and menus of links. `current` marks the page you are on; a menu holding it is filled too.' },
      { name: 'label', type: 'string', description: 'The accessible name of the navigation.' },
      { name: 'tone', type: "'sky' | 'dusk' | 'mint' | 'night'", description: 'The background colours behind the glass. Default: a pale blue-grey; or set --lg-ground-1/2/3 on .lg-nav-glass.' },
      { name: '--lg-nav-h', type: 'CSS length', default: '48px', description: 'The height of the bar.' },
    ],
    events: [
      { name: 'lg-toggle', detail: `{ open, trigger, menu }`, when: 'A menu opened or closed.' },
      { name: 'lg-change', detail: `{ value }`, when: 'An item with a value (not a link) was chosen.' },
    ],
  },
  {
    slug: 'side-nav',
    name: 'SideNav',
    group: 'Menus',
    summary: 'Sidebar navigation in sections that marks the current page.',
    description: 'Links in sections, in a list that scrolls with a glass scrollbar. The page you are on sits on a filled drop and starts in view; a drop slides to the link you hover or focus. This site’s sidebar is one.',
    props: [
      { name: 'compact', type: 'boolean', default: 'false', description: 'Show it as a tab bar: only the links marked tab, in a row. The change morphs; from plain JavaScript call setCompact(nav, on).' },
      { name: 'sections[].items[].icon / tab', type: 'IconName / boolean', description: 'An icon before the label (over it in the tab bar); tab keeps the link in the compact tab bar.' },
      { name: 'edge', type: "boolean | 'soft' | 'hard' | 'dim'", default: 'true', description: 'Content melts as it reaches an edge with more past it. soft blurs and fades; hard is one even band, for pinned headers; dim darkens, which a dark ground gets by itself; false turns it off. --lg-scroll-edge: 0px turns it off everywhere.' },
      { name: 'marker', type: "'fill' | 'glass' | 'text'", default: "'fill'", description: 'How the current item is marked: a filled drop, a plain glass drop with accent text, or accent text with a small bar.' },
      { name: 'sections', type: '{ title?, items: { label, href, current? }[] }[]', description: 'The links, in sections with an optional heading. `current` marks the page you are on.' },
      { name: 'label', type: 'string', description: 'The accessible name of the navigation.' },
      { name: 'ground', type: 'string', description: 'A flat background colour for the list (your page’s), so only the drops show as glass.' },
      { name: 'tone', type: "'sky' | 'dusk' | 'mint' | 'night'", description: 'Or ready-made background colours for the glass.' },
    ],
  },
  {
    slug: 'segmented',
    name: 'Segmented',
    group: 'Menus',
    summary: 'A control for choosing one of several options. Also works as tabs.',
    description: 'A radio group. The glass slides to the chosen option and can change shape to match it (wide, square, tall). Arrow keys change the choice. On a light surface it also works as tabs.',
    props: [
      { name: 'options', type: '{ value, label, thumb?: [w, h], ariaLabel? }[]', description: 'The choices; thumb is the size of the glass under it when chosen.' },
      { name: 'value / defaultValue / onValueChange', type: 'string', description: 'React. Astro: value, and fires lg-change { value }.' },
      { name: 'tray', type: 'boolean', default: 'true', description: 'A light background behind the options.' },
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
    summary: 'A range input with a glass track and knob.',
    description: 'A real <input type="range"> on top, so keys, forms and screen readers work. The knob follows the value with a spring animation and merges with the track where they touch.',
    props: [
      { name: 'label', type: 'string', description: 'The input’s accessible name.' },
      { name: 'value / defaultValue / onValueChange', type: 'number', description: 'React. Astro: value, and the input’s own input event.' },
      { name: 'min / max / step', type: 'number', default: '0 / 100 / 1', description: 'As on any range input.' },
      { name: 'icon', type: 'IconName', description: 'An icon on the knob.' },
      { name: 'valueText', type: '(v) => string', description: 'React. How the value reads aloud.' },
      { name: '--lg-knob', type: 'CSS', default: '46px', description: 'The knob’s size.' },
    ],
  },
  {
    slug: 'switch',
    name: 'Switch',
    group: 'Inputs',
    summary: 'An on/off switch whose knob lifts into glass.',
    description: 'At rest the knob is a solid pill. Press or drag it and it lifts into glass that bends the track under it, then settles back. It is a real button with role="switch", so clicks, Space, Enter and screen readers work.',
    props: [
      { name: 'checked / defaultChecked / onCheckedChange', type: 'boolean', description: 'React. Astro: checked, and the lg-change event.' },
      { name: 'label', type: 'string', description: 'Its accessible name, when no visible label names it.' },
      { name: 'disabled', type: 'boolean', description: 'As on any button.' },
      { name: '--lg-switch-off', type: 'CSS', default: 'grey', description: 'The track’s colour when off. On, it takes --lg-accent.' },
    ],
    events: [
      { name: 'lg-change', detail: `{ checked }`, when: 'It was switched, by click, key or drag. Cancelable.' },
    ],
  },
  {
    slug: 'select',
    name: 'Select',
    group: 'Inputs',
    summary: 'A dropdown for choosing one option.',
    description: 'A pill that shows the chosen option. Its card of options grows out of it and shrinks back into it when you choose; the chosen option sits on a filled drop. It is a Nav with one menu, so it works anywhere on the page.',
    props: [
      { name: 'marker', type: "'fill' | 'glass' | 'text'", default: "'fill'", description: 'How the current item is marked: a filled drop, a plain glass drop with accent text, or accent text with a small bar.' },
      { name: 'options', type: '{ value, label }[]', description: 'The choices.' },
      { name: 'value', type: 'string', description: 'The chosen value. Default: the first.' },
      { name: 'onValueChange', type: '(value: string) => void', description: 'React: a choice was made.' },
      { name: 'label', type: 'string', description: 'Its accessible name.' },
      { name: 'tone', type: "'sky' | 'dusk' | 'mint' | 'night'", description: 'The background colours behind the glass. Default: a pale blue-grey.' },
    ],
    events: [
      { name: 'lg-change', detail: `{ value }`, when: 'An option was chosen.' },
    ],
  },
  {
    slug: 'dropzone',
    name: 'DropZone',
    group: 'Inputs',
    summary: 'A file drop area that fills with colour while files are dragged over it.',
    description: 'Press it to choose files, or drop them on it. While files are dragged over it, the whole area fills with colour.',
    props: [
      { name: 'onFiles', type: '(files: File[]) => void', description: 'React. Astro fires lg-files { files }.' },
      { name: 'accept / multiple', type: 'string / boolean', default: "— / true", description: 'As on a file input.' },
      { name: 'label / hint / overLabel', type: 'ReactNode / string', description: 'The words, the small words, and the words while files are held over it.' },
    ],
    events: [
      { name: 'lg-files', detail: `{ files }`, when: 'Files were chosen or dropped on it.' },
    ],
  },
  {
    slug: 'scroll-area',
    name: 'ScrollArea',
    group: 'Inputs',
    summary: 'A scroll container with a glass scrollbar.',
    description: 'The content scrolls as usual (wheel, touch, keys, screen readers). The native scrollbar is hidden and replaced by a slim tinted thumb with a glass rim, which grows a little when hovered or dragged. Press the track to scroll by a page. Set ground to your page’s background colour to blend it into a plain page.',
    props: [
      { name: 'edge', type: "boolean | 'soft' | 'hard' | 'dim'", default: 'true', description: 'Content melts as it reaches an edge with more past it. soft blurs and fades; hard is one even band, for pinned headers; dim darkens, which a dark ground gets by itself; false turns it off. --lg-scroll-edge: 0px turns it off everywhere.' },
      { name: 'ground', type: 'string', description: 'A flat background colour for the content, so only the scrollbar shows as glass.' },
      { name: 'tone', type: "'sky' | 'dusk' | 'mint' | 'night'", description: 'Or ready-made background colours for the glass.' },
      { name: 'label', type: 'string', description: 'The scrolling region’s accessible name.' },
      { name: '--lg-thread', type: 'CSS', default: '#93aabd', description: 'The colour of the thumb.' },
      { name: '--lg-bar-room / --lg-thumb / --lg-thumb-hover', type: 'CSS', default: '21px / 5px / 9px', description: 'The scrollbar’s gutter, and the thumb’s width at rest and when reached for. The thumb is centred in the gutter.' },
    ],
  },

  // ---------- Timeline ----------
  {
    slug: 'timeline',
    name: 'Timeline',
    group: 'Timeline',
    summary: 'A video timeline with clips, a playhead and trim handles.',
    description: 'Clips are painted under the glass, and the playhead is a lens that magnifies them as it passes. Drag along the strip to seek. The clip under the playhead shows handles at its ends; drag them, or use the arrow keys, to trim it.',
    props: [
      { name: 'clips', type: '{ id, length, max?, min?, color?, thumb?, label? }[]', description: 'Seconds each clip plays; how far it can be trimmed; a colour or a picture.' },
      { name: 'time', type: 'number', description: 'Seconds, where the playhead stands.' },
      { name: 'onSeek / onTrim', type: 'functions', description: 'React. Astro fires lg-seek { time } and lg-trim { index, length, edge }.' },
      { name: 'trim', type: 'boolean', default: 'true', description: 'Shows the grips.' },
    ],
    events: [
      { name: 'lg-seek', detail: `{ time }`, when: 'The playhead was moved.' },
      { name: 'lg-trim', detail: `{ index, length, edge }`, when: 'A clip’s edge was dragged.' },
    ],
  },
  {
    slug: 'thread',
    name: 'Thread',
    group: 'Timeline',
    summary: 'A timeline line for an object, such as a title or a sticker.',
    description: 'A thin coloured line shows where an item (a title, a sticker) appears on the timeline. It grows into a glass pill with the item’s name when hovered, when the item is on screen at the current time (active), or when selected (pressed).',
    props: [
      { name: 'label', type: 'string', description: 'Its name, shown when it grows into a pill.' },
      { name: 'icon', type: 'IconName', description: 'An icon before the name.' },
      { name: 'active', type: 'boolean', description: 'Swollen, as when it shows on screen now.' },
      { name: 'pressed', type: 'boolean', description: 'Chosen: fills with colour and shows its handles. Astro: toggle flips it.' },
    ],
  },
  {
    slug: 'sound',
    name: 'Sound',
    group: 'Timeline',
    summary: 'An audio clip on the timeline, shown as a waveform.',
    description: 'The waveform is an SVG in the label colour, so it turns white when the pill fills with colour (pressed). Quieter parts are drawn thinner. Use samplePeaks() for placeholder data, or pass your own loudness values.',
    props: [
      { name: 'name', type: 'string', description: 'Shown on the left.' },
      { name: 'peaks', type: 'number[]', description: 'Loudness along the sound, 0 to 1 each.' },
      { name: 'played', type: 'number', default: '0', description: '0 to 1: how much has played.' },
      { name: 'volume', type: 'number', default: '1', description: '0 to 1: a quieter sound draws thinner.' },
      { name: 'pressed', type: 'boolean', description: 'Selected: the pill fills with colour and the waveform turns white.' },
    ],
  },
  {
    slug: 'take',
    name: 'Take',
    group: 'Timeline',
    summary: 'A recording indicator that reacts to the sound level.',
    description: 'Shows the camera image, mirrored, in a circle, or a microphone icon when recording sound only. The white ring grows with the input level, and a countdown shows in large digits in the middle.',
    props: [
      { name: 'stream', type: 'MediaStream', description: 'React. A camera stream to show. Astro: set the video’s srcObject and mode="camera".' },
      { name: 'level', type: 'number', description: '0 to 1, how loud the input is now. CSS: --lg-level.' },
      { name: 'count', type: 'ReactNode', description: 'A countdown before recording.' },
      { name: 'size', type: 'number', default: '180', description: 'Its diameter in px.' },
    ],
  },

  // ---------- On pictures ----------
  {
    slug: 'media',
    name: 'Media',
    group: 'On pictures',
    summary: 'An image, video or canvas drawn under the glass, so the glass refracts it.',
    description: 'Marks an <img>, <video> or <canvas> as part of the background: the surface paints it under the glass, and every drop over it bends it. Size and position changes animate with a spring. For a canvas you draw on every frame, pass live.',
    props: [
      { name: 'as', type: "'img' | 'video' | 'canvas'", default: "'img'", description: 'The element.' },
      { name: 'shadow', type: 'boolean', default: 'true', description: 'A soft shadow under it.' },
      { name: 'spring', type: 'boolean', default: 'true', description: 'Springs to a new size or place.' },
      { name: 'live', type: 'boolean', description: 'For a canvas: sends it to the GPU again every frame (a playing video does so by itself), at full sharpness.' },
    ],
    also: ['Tray'],
  },
  {
    slug: 'pane',
    name: 'Pane',
    group: 'On pictures',
    summary: 'A selection frame for an object on a picture: select, move and resize.',
    description: 'Press it to select it, drag it to move it, and drag its corner handle to resize it. Arrow keys move it; Escape deselects it.',
    props: [
      { name: 'x / y', type: 'number', description: 'Its top left corner in the nearest positioned parent.' },
      { name: 'scale', type: 'number', default: '1', description: 'Size of what is inside; the corner drop changes it.' },
      { name: 'selected', type: 'boolean', description: 'Shows the glass.' },
      { name: 'fontSize', type: 'number', default: '30', description: 'The content’s font size at scale 1.' },
      { name: 'shape', type: `'rounded' | 'circle' | 'square'`, default: `'rounded'`, description: 'The shape of its glass, to follow what it frames.' },
      { name: 'width / height', type: 'number', description: 'A set size at scale 1, for an empty pane over something your app draws.' },
      { name: 'bounds', type: 'element | selector | () => area', description: 'Where it can be dragged (Astro: a selector). Default: its positioned parent.' },
      { name: 'onMove / onResize / onSelect', type: 'functions', description: 'React. Astro fires lg-move, lg-resize, lg-select.' },
    ],
    events: [
      { name: 'lg-select', detail: `{ selected }`, when: 'It was selected or deselected.' },
      { name: 'lg-move', detail: `{ x, y }`, when: 'It was dragged.' },
      { name: 'lg-resize', detail: `{ scale }`, when: 'Its corner drop was pulled.' },
    ],
  },
  {
    slug: 'lens',
    name: 'Lens',
    group: 'On pictures',
    summary: 'A round magnifier over a picture.',
    description: 'A round glass lens that magnifies the background and the pictures painted on it. Place it by its centre; it moves to a new place with a spring animation.',
    props: [
      { name: 'x / y', type: 'number', description: 'Its centre, in px from the surface’s top left.' },
      { name: 'size', type: 'number', default: '96', description: 'Its diameter.' },
    ],
  },
  {
    slug: 'glass-text',
    name: 'GlassText',
    group: 'On pictures',
    summary: 'Text made of glass, like the lock-screen clock.',
    description: 'One line of text whose letters are glass: they bend and light the picture behind them. The text itself stays in the page for screen readers; without WebGL it shows as frosted text. Put it on a Surface over a picture.',
    props: [
      { name: 'children', type: 'string', description: 'The text, one line.' },
      { name: 'font-size / font-weight', type: 'CSS', default: '— / 800', description: 'Its size and weight. Big, bold letters show the glass best.' },
    ],
  },
  {
    slug: 'plate',
    name: 'Plate',
    group: 'On pictures',
    summary: 'A glass background for text on a picture, to keep it readable.',
    description: 'A CSS glass plate for text on pictures and video: blue with white text, or pale with dark text. It needs no surface.',
    props: [{ name: 'tone', type: "'blue' | 'pale'", default: "'blue'", description: 'Blue glass with white text, or pale glass with dark text.' }],
  },

  // ---------- Windows and messages ----------
  {
    slug: 'dialog',
    name: 'Dialog',
    group: 'Windows and messages',
    summary: 'A modal dialog that opens from the button that triggered it.',
    description: 'A native <dialog> as a modal. It grows out of the button that opened it (width, height and position each animate with their own spring) and shrinks back into that button when it closes. Focus stays inside; Escape, the backdrop and the × close it. It needs no surface.',
    props: [
      { name: 'open / onClose', type: 'boolean / () => void', description: 'React. Astro: any element with data-lg-dialog="<id>" opens it.' },
      { name: 'title', type: 'ReactNode / string', description: 'Its heading.' },
      { name: 'closeLabel', type: 'string', default: "'Close'", description: 'The ×’s accessible name.' },
      { name: 'openDialog(el, from?) / closeDialog(el)', type: 'from @ignaciocabeza/liquidglass', description: 'Open or close any .lg-dialog from a script, with the same animation; it grows out of `from` (default: the focused element).' },
    ],
  },
  {
    slug: 'command-menu',
    name: 'CommandMenu',
    group: 'Windows and messages',
    summary: 'A ⌘K command menu with search.',
    description: 'A dialog with a search field over your pages and actions. It grows out of what opened it. Typing filters and sorts the matches (name matches first); the arrow keys move the selection; Enter chooses. This site’s search is one.',
    props: [
      { name: 'items', type: '{ label, hint?, keywords?, href?, value?, searchOnly? }[]', description: 'What it finds. An item with href is followed; one with value is reported. searchOnly items show once something is typed.' },
      { name: 'open / onOpenChange', type: 'boolean / (open) => void', description: 'React. Astro: any element with data-lg-command="<id>" opens it.' },
      { name: 'onSelect', type: '(value, item) => void', description: 'React: an item was chosen.' },
      { name: 'shortcut', type: 'boolean', default: 'false', description: '⌘K, Ctrl+K and "/" open and close it.' },
      { name: 'placeholder / label / empty', type: 'string', description: 'The field’s hint, its accessible name, and what it says when nothing matches.' },
      { name: 'id', type: 'string', description: 'Astro: what data-lg-command points to.' },
    ],
    events: [
      { name: 'lg-select', detail: `{ value, href }`, when: 'An item was chosen. Cancel it to stay on the page instead of following href.' },
    ],
  },
  {
    slug: 'notice',
    name: 'Notice',
    group: 'Windows and messages',
    summary: 'A message bar for status and errors.',
    description: 'A frosted banner for a status message, a success, or an alert with tone="danger". A small badge before the text shows which. The × hides it.',
    props: [
      { name: 'tone', type: "'info' | 'success' | 'danger'", default: "'info'", description: 'A status (blue i), a success (green ✓) or an alert (red !).' },
      { name: 'onDismiss', type: '() => void', description: 'React: shows the ×. Astro: dismissible (default true), fires lg-dismiss.' },
    ],
    events: [
      { name: 'lg-dismiss', when: 'Its × was pressed.' },
    ],
  },
  {
    slug: 'tag',
    name: 'Tag',
    group: 'Windows and messages',
    summary: 'A small label for a value such as a duration or a speed.',
    description: 'Frosted labels for the timeline and hints. They need no surface.',
    props: [
      { name: 'round', type: 'boolean', description: 'A circle, for an icon.' },
      { name: 'tone', type: "'accent'", description: 'Solid accent colour.' },
    ],
  },
  {
    slug: 'plain-button',
    name: 'PlainButton',
    group: 'Windows and messages',
    summary: 'Plain buttons and inputs for forms and dialogs, without glass.',
    description: 'For dialogs and forms: buttons and text fields that match the glass without needing a surface. Fields use the lg-input class.',
    props: [
      { name: 'tone', type: "'accent'", description: 'The main action.' },
      { name: 'dialog', type: 'string', description: 'Astro: opens the <dialog> with this id.' },
    ],
  },
];

export const bySlug = new Map(DOCS.map((d) => [d.slug, d]));
