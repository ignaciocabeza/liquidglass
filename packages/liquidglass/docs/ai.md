# Using with AI agents

The docs come in Markdown too, for AI agents and chat assistants. They have the same content as these pages.

## In your project

The package includes its docs. After you install it, an agent working in your project can read them from `node_modules`. They always match the version you installed.

- `node_modules/@ignaciocabeza/liquidglass/AGENTS.md` has the rules for using the library and a list of every page.
- `node_modules/@ignaciocabeza/liquidglass/docs/` has the guides and one page per component, with its props, events and code for React and Astro.

## On the web

- [`llms.txt`](https://ignaciocabeza.github.io/llms.txt) lists every page with a one-line summary.
- [`llms-full.txt`](https://ignaciocabeza.github.io/llms-full.txt) has all the docs in one file.
- Each page is also a Markdown file: add `.md` to its address, for example [`components/button.md`](https://ignaciocabeza.github.io/components/button.md).
- The Copy as Markdown button at the top of a page copies it, ready to paste into a chat.

## Rules for your agent

Add these lines to your project's `CLAUDE.md`, `AGENTS.md` or Cursor rules, so the agent uses the library the way it is meant to be used.

```md
## liquidglass (@ignaciocabeza/liquidglass)

- Read node_modules/@ignaciocabeza/liquidglass/AGENTS.md before writing UI with it.
- Put every glass component inside a Surface. Give the Surface a size.
- Use clear glass only over photos and video. Don't mix it with glass or frost in one place.
- Fill one primary action, not every button.
- Use one size per bar: sm (44px) in forms and toolbars, md (56px) for main controls.
- React: import from @ignaciocabeza/liquidglass/react. Astro: @ignaciocabeza/liquidglass/astro.
  Plain HTML: data-glass attributes and @ignaciocabeza/liquidglass/auto.
```

---

From the liquidglass docs: https://ignaciocabeza.github.io/liquidglass/ai/
