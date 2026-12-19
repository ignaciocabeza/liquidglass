// The docs as Markdown, for AI agents. Loads every guide and component page of the built site and turns
// it into Markdown with the page's own converter (window.lgPageMarkdown, src/docs/markdown.ts), the same
// one the Copy as Markdown button uses. Writes:
//   dist/<page>.md, dist/llms.txt, dist/llms-full.txt          the website (llms.txt is the usual index)
//   packages/liquidglass/docs/**, packages/liquidglass/AGENTS.md  the docs that ship in the npm package
// Run it after building the site: pnpm --filter demo build && pnpm --filter demo agent-docs
import { mkdir, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { chromium } from 'playwright-core';
import { headlessShell, serve } from './browser.mjs';

const here = import.meta.dirname;
const dist = resolve(here, '../dist');
const pkg = resolve(here, '../../../packages/liquidglass');
// The base the site was built with (to serve dist/), and where the docs live on the web (for links).
const BASE = (process.env.BASE ?? '/').replace(/\/?$/, '/');
const DOCS_URL = (process.env.DOCS_URL ?? 'https://ignaciocabeza.github.io/liquidglass/').replace(/\/?$/, '/');
const web = (path) => `${DOCS_URL}${path}`;

const GUIDES = [
  ['start', 'Getting started'],
  ['guidelines', 'Guidelines'],
  ['theming', 'Theming and tokens'],
  ['ai', 'Using with AI agents'],
  ['changelog', 'Changelog'],
];

const write = async (file, text) => {
  await mkdir(dirname(file), { recursive: true });
  await writeFile(file, text);
};

const site = await serve(dist, BASE);
const local = `http://127.0.0.1:${site.port}`;
// Links and the "From the docs" line point at the website, not at this local server.
const toWeb = (md) => md.replaceAll(`${local}${BASE}`, DOCS_URL);
// No WebGL: only the text is read, and drawing the glass on every page would take most of the time.
const browser = await chromium.launch({ executablePath: await headlessShell(), args: ['--disable-3d-apis', '--disable-webgl'] });
const pages = [];
let groups = [];
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  // Only the text matters: pictures, video and fonts are not fetched.
  await page.route('**/*', (route) => (['image', 'media', 'font'].includes(route.request().resourceType()) ? route.abort() : route.continue()));
  const read = async (path) => {
    await page.goto(`${local}${BASE}${path}`, { waitUntil: 'load' });
    await page.waitForFunction(() => typeof window.lgPageMarkdown === 'function' && !document.querySelector('astro-island[ssr]'));
    return page.evaluate(() => ({ md: window.lgPageMarkdown(), title: document.querySelector('h1')?.textContent?.trim() ?? '', summary: document.querySelector('meta[name="description"]')?.getAttribute('content') ?? '' }));
  };
  // The components in the overview's order and groups, with their one-line summaries.
  await page.goto(`${local}${BASE}`, { waitUntil: 'networkidle' });
  groups = await page.evaluate(() =>
    [...document.querySelectorAll('.cards-section')].map((s) => ({
      title: s.querySelector('h3')?.firstChild?.textContent?.trim() ?? '',
      items: [...s.querySelectorAll('a.card-link')].map((a) => ({ slug: a.getAttribute('href')?.match(/components\/([^/]+)\//)?.[1] ?? '', name: a.querySelector('strong')?.textContent ?? '', summary: a.querySelector('span')?.textContent ?? '' })),
    })),
  );
  for (const [slug, title] of GUIDES) pages.push({ kind: 'guide', path: slug, file: `${slug}.md`, ...(await read(`${slug}/`)), title });
  for (const g of groups) for (const c of g.items) pages.push({ kind: 'component', group: g.title, path: `components/${c.slug}`, file: `components/${c.slug}.md`, ...(await read(`components/${c.slug}/`)), title: c.name, summary: c.summary });
  process.stdout.write(`${pages.length} pages read\n`);
} finally {
  await browser.close();
  site.close();
}
for (const p of pages) p.md = toWeb(p.md);

// Every icon, with its group and what it means (the Icon page shows them in an interactive grid).
const { ICONS, ICON_GROUPS } = await import(resolve(pkg, 'dist/index.js'));
const iconRows = Object.entries(ICONS).map(([name, def]) => ({ name, group: def.group ?? '', tags: def.tags ?? [] }));
const iconsMd = [
  '# Icons',
  `${iconRows.length} line icons, 24×24, drawn in the text colour. Use them by name: \`<Icon name="trash" />\`. Find one by what it means with \`findIcons('delete')\` from \`@ignaciocabeza/liquidglass\`.`,
  ...ICON_GROUPS.map((g) => {
    const rows = iconRows.filter((r) => r.group === g);
    return rows.length ? [`## ${g}`, '| Name | Means |', '| --- | --- |', ...rows.map((r) => `| \`${r.name}\` | ${r.tags.join(', ')} |`)].join('\n') : '';
  }).filter(Boolean),
].join('\n\n');

// ---------- the website ----------
for (const p of pages) await write(join(dist, p.file), p.md);
await write(join(dist, 'icons.md'), `${iconsMd}\n`);
const guides = pages.filter((p) => p.kind === 'guide');
const llms = [
  '# liquidglass',
  "> Components inspired by Apple's Liquid Glass, for React, Astro and plain HTML (npm: @ignaciocabeza/liquidglass). Every page is also Markdown: add .md to its address. The npm package ships these docs too, in AGENTS.md and docs/.",
  '## Guides',
  guides.map((p) => `- [${p.title}](${web(p.file)}): ${p.summary}`).join('\n'),
  `- [Icons](${web('icons.md')}): every icon by name, group and meaning.`,
  ...groups.map((g) => [`## ${g.title}`, pages.filter((p) => p.group === g.title).map((p) => `- [${p.title}](${web(p.file)}): ${p.summary}`).join('\n')].join('\n\n')),
].join('\n\n');
await write(join(dist, 'llms.txt'), `${llms}\n`);
await write(join(dist, 'llms-full.txt'), `${['# liquidglass: the full docs', ...pages.map((p) => p.md.trim()), iconsMd].join('\n\n---\n\n')}\n`);

// ---------- the npm package ----------
await rm(join(pkg, 'docs'), { recursive: true, force: true });
const shipped = pages.filter((p) => p.path !== 'changelog'); // CHANGELOG.md ships already
for (const p of shipped) await write(join(pkg, 'docs', p.file), p.md);
await write(join(pkg, 'docs', 'icons.md'), `${iconsMd}\n`);
const intro = await readFile(resolve(here, '../src/docs/agents-intro.md'), 'utf8');
const agents = [
  intro.trim(),
  '## Docs in this package',
  [...shipped.filter((p) => p.kind === 'guide').map((p) => `- [${p.title}](docs/${p.file}): ${p.summary}`), '- [Icons](docs/icons.md): every icon by name, group and meaning.', '- [CHANGELOG.md](CHANGELOG.md): what changed in each version.'].join('\n'),
  ...groups.map((g) => [`### ${g.title}`, shipped.filter((p) => p.group === g.title).map((p) => `- [${p.title}](docs/${p.file}): ${p.summary}`).join('\n')].join('\n\n')),
].join('\n\n');
await write(join(pkg, 'AGENTS.md'), `${agents}\n`);
console.log(`Wrote ${pages.length + 1} pages, llms.txt and llms-full.txt to dist/, and AGENTS.md and ${shipped.length + 1} pages to packages/liquidglass/docs/`);
