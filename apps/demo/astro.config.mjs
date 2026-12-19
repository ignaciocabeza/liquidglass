import { fileURLToPath } from 'node:url';
import react from '@astrojs/react';
import { defineConfig } from 'astro/config';

// The dev server reads the library from its source, not its build: a change shows at once, and
// rebuilding the library (which empties dist/ first) can never break a running dev server. A build
// of the site still uses the library's dist/, as anyone installing it would.
const dev = process.argv.includes('dev');
const lib = (path) => fileURLToPath(new URL(`../../packages/liquidglass/src/${path}`, import.meta.url));
const fromSource = [
  { find: /^@ignaciocabeza\/liquidglass$/, replacement: lib('index.ts') },
  { find: /^@ignaciocabeza\/liquidglass\/react$/, replacement: lib('react/index.ts') },
  { find: /^@ignaciocabeza\/liquidglass\/auto$/, replacement: lib('auto.ts') },
  { find: /^@ignaciocabeza\/liquidglass\/styles\.css$/, replacement: lib('styles/liquidglass.css') },
];

// Served from the site root by default. For GitHub Pages under /<repo>/, build with BASE=/<repo>/.
export default defineConfig({
  site: process.env.SITE ?? 'https://ignaciocabeza.github.io',
  base: process.env.BASE ?? '/',
  integrations: [react()],
  vite: dev ? { resolve: { alias: fromSource } } : {},
});
