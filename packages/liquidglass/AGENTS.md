# liquidglass: notes for AI agents

`@ignaciocabeza/liquidglass` is a set of UI components inspired by Apple's Liquid Glass, for React, Astro and plain HTML. The glass is drawn with WebGL under the elements you write; without WebGL every component shows a plain frosted look.

These docs ship with the package, so they match the version installed here. The same pages are on the website, also as Markdown (see "Using with AI agents").

## Rules

- Put every glass component inside a `Surface`, and give the `Surface` a size. The glass is drawn on the surface, so a component outside one has no glass.
- Import from `@ignaciocabeza/liquidglass/react` in React and from `@ignaciocabeza/liquidglass/astro` in Astro. Import `@ignaciocabeza/liquidglass/styles.css` once. In plain HTML, use the `data-glass` attributes and load `@ignaciocabeza/liquidglass/auto`.
- Use glass for controls that sit over content: buttons, bars, menus. Put text and tables on a plain or frosted panel, not on glass.
- Use `kind="clear"` only over photos and video, with bold, bright labels. Don't mix clear with glass or frost in one place.
- Fill one primary action with colour, not every button.
- Use one size per bar. Controls share one scale: `xs` 36px, `sm` 44px, `md` 56px, `lg` 64px. Use `sm` in forms and toolbars, `md` for main controls, `xs` only for small tools over a preview.
- For a frosted panel over a page photo, set `material` on the `Surface` (`thin`, `regular` or `thick`) and the photo in the CSS custom property `--lg-backdrop`.
- Give icon-only buttons an `aria-label`. Icons are decorative.
- Find an icon by what it means with `findIcons('delete')` (from `@ignaciocabeza/liquidglass`), or read `docs/icons.md`.

## Docs in this package

- [Getting started](docs/start.md): Install liquidglass and use it with React, Astro or plain HTML.
- [Guidelines](docs/guidelines.md): Apple's advice on Liquid Glass, as live do and avoid pairs.
- [Theming and tokens](docs/theming.md): Tones, colours and the tokens behind the liquid glass look.
- [Using with AI agents](docs/ai.md): Where AI agents find the liquidglass docs, and rules to give them.
- [Icons](docs/icons.md): every icon by name, group and meaning.
- [CHANGELOG.md](CHANGELOG.md): what changed in each version.

### Foundation

- [Surface](docs/components/surface.md): The container that draws the glass for the components inside it.
- [Group](docs/components/group.md): Joins the glass of its children into one shape.
- [Icon](docs/components/icon.md): A set of 24×24 line icons in the text colour.

### Buttons

- [Button](docs/components/button.md): A button with a glass background, for actions over content.
- [Toggle](docs/components/toggle.md): A button that stays on or off, and fills with colour when it is on.
- [ConfirmButton](docs/components/confirm-button.md): A two-step button for destructive actions, such as delete.
- [ProgressButton](docs/components/progress-button.md): A button that shows progress while a task runs, then shows that it is done.

### Menus

- [Expand](docs/components/expand.md): A button that opens into a row of buttons.
- [Popover](docs/components/popover.md): A round button that opens a menu above or below it.
- [Toolbar](docs/components/toolbar.md): A bar of small tools, with an optional menu.
- [Nav](docs/components/nav.md): A navigation bar that marks the current page and can open menus.
- [SideNav](docs/components/side-nav.md): A sidebar of links in sections that marks the current page.
- [Segmented](docs/components/segmented.md): A control for choosing one of a few options, which also works as tabs.

### Inputs

- [Slider](docs/components/slider.md): A control for choosing a value in a range.
- [Switch](docs/components/switch.md): An on/off switch for a setting.
- [Select](docs/components/select.md): A dropdown for choosing one option from a list.
- [DropZone](docs/components/dropzone.md): An area for adding files, by choosing them or dropping them on it.
- [ScrollArea](docs/components/scroll-area.md): A scrolling area with a glass scrollbar.

### Timeline

- [Timeline](docs/components/timeline.md): A video timeline with clips, a playhead and trim handles.
- [Thread](docs/components/thread.md): A line on the timeline for an item, such as a title or a sticker.
- [Sound](docs/components/sound.md): An audio clip on the timeline, shown as a waveform.
- [Take](docs/components/take.md): A recording indicator that shows the sound level.

### On pictures

- [Media](docs/components/media.md): An image, video or canvas that the glass over it bends.
- [Pane](docs/components/pane.md): A frame for selecting, moving and resizing an object on a picture.
- [Lens](docs/components/lens.md): A round magnifier over a picture.
- [GlassText](docs/components/glass-text.md): Text made of glass, like the lock-screen clock.
- [Plate](docs/components/plate.md): A glass background that keeps text on a picture readable.

### Windows and messages

- [Dialog](docs/components/dialog.md): A modal window for a short task or a question.
- [CommandMenu](docs/components/command-menu.md): A ⌘K menu for searching pages and actions.
- [Notice](docs/components/notice.md): A message bar for status and errors.
- [Tag](docs/components/tag.md): A small label for a value, such as a duration or a speed.
- [PlainButton](docs/components/plain-button.md): Plain buttons and text fields for forms and dialogs, without glass.
