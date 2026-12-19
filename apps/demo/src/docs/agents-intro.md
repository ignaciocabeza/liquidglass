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
