# liquidglass

A UI library inspired by Apple's Liquid Glass, for React, Astro and plain HTML.

- **The library:** [`packages/liquidglass`](packages/liquidglass), published to npm as
  `@ignaciocabeza/liquidglass`. See its [README](packages/liquidglass/README.md) for the full API.
- **The demo site:** [`apps/demo`](apps/demo), an Astro site with the component showcase and
  four examples:
  - **Video editor** (React): clips, cuts, mute and speed, text on the picture, undo, playback, saving.
  - **Music player** (Astro only): a dusk player with a queue menu, position and volume.
  - **Photo editor** (Astro only): crop shapes the picture animates to, a lens, a sticker, a font menu.
  - **Control center** (React): switches whose glass merges, sliders, a focus timer, live tone changes.

## Layout

```
packages/liquidglass/
  src/core/      the framework-free core: WebGL renderer and shaders, Surface, springs,
                 behaviours (data-lg), Timeline and pane controllers, icons; *.test.ts
  src/react/     liquidglass/react
  src/astro/     @ignaciocabeza/liquidglass/astro (shipped as .astro source, as Astro libraries are)
  src/styles/    liquidglass/styles.css
apps/demo/       the showcase and examples (Astro + @astrojs/react)
```

## Commands

Node 20 or later (24 in `.nvmrc`), pnpm (`corepack enable`).

| Command | Description |
| --- | --- |
| `pnpm install` | Installs everything. |
| `pnpm dev` | Builds the library, then serves the demo at http://localhost:4321. |
| `pnpm build` | Builds the library (`packages/liquidglass/dist`) and the demo (`apps/demo/dist`). |
| `pnpm test` | Unit tests for the library (Vitest). |
| `pnpm typecheck` | TypeScript for the library, `astro check` for the demo. |
| `pnpm pack:lib` | Writes the npm tarball to the repository root, to try it in another project. |
| `pnpm --filter demo shots [outDir] [path…]` | Screenshots of the built demo at desktop and phone widths, using Playwright's headless shell. |

## Publishing

### Library

1. Set `version` in `packages/liquidglass/package.json` and add a `CHANGELOG.md` entry.
2. `repository`, `homepage` and `bugs` point at `github.com/ignaciocabeza/liquidglass` and its Pages site; change them if the code lives elsewhere.
3. Publish from your machine with `make publish`. On a clean, pushed `main`, it checks that the
   version is new and dated in the changelog, logs you in to npm if needed, runs the build, tests,
   typecheck and `publint`, lists the package contents, asks before publishing, then publishes and
   pushes the tag `v<version>`. `make pack` does everything up to the upload.
4. Or let GitHub publish without any npm token: on npmjs.com, open the package's Settings →
   Trusted publishing, add GitHub Actions with this repository, the workflow `release.yml` and the
   environment `npm`, and allow `npm publish`. Then pushing a tag `v<version>` publishes it through
   `.github/workflows/release.yml`, with provenance. That workflow skips versions already on npm,
   so the tag `make publish` pushes doesn't publish twice. Add required reviewers to the `npm`
   environment on GitHub to approve each release.

`prepublishOnly` runs the typecheck, the tests and the build, so a broken package can't be published.

### Demo site

`apps/demo/dist` is a static site: host it anywhere. `.github/workflows/pages.yml` deploys it to
GitHub Pages on every push to `main` (enable Pages with "GitHub Actions" as the source). For
another sub-path, build with `BASE=/path/ pnpm build`.

## Credits

Fonts in the demo (M PLUS Rounded 1c, DM Sans, Lora, Anton, Caveat) are under the SIL Open Font
License; their licences are next to them in `apps/demo/src/fonts`. The album covers are drawn for
the demo. The photos are free under the [Unsplash License](https://unsplash.com/license), and
the Getting started page of the demo credits them:

- `beach.jpg`: [Seashore during golden hour](https://unsplash.com/photos/seashore-during-golden-hour-KMn4VEeEPR8) by [Sean Oulashin](https://unsplash.com/@oulashin)
- `hills.jpg`: [Green hills with forest under a cloudy sky](https://unsplash.com/photos/green-hills-with-forest-under-cloudy-sky-during-daytime--SO3JtE3gZo) by [Claudio Testa](https://unsplash.com/@claudiotesta)
- `dusk.jpg`: [Hills and mountains at sunset](https://unsplash.com/photos/hills-and-mountains-at-sunset-with-orange-sky-XUGJ1pIIaIo) by [Philipp Hubert](https://unsplash.com/@philipphubert)
- `night.jpg`: [Snow mountain under stars](https://unsplash.com/photos/snow-mountain-under-stars-phIFdC6lA4E) by [Benjamin Voros](https://unsplash.com/@vorosbenisop)
