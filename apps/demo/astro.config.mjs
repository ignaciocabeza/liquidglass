import react from '@astrojs/react';
import { defineConfig } from 'astro/config';

// Served from the site root by default. For GitHub Pages under /<repo>/, build with BASE=/<repo>/.
export default defineConfig({
  site: process.env.SITE ?? 'https://ignaciocabeza.github.io',
  base: process.env.BASE ?? '/',
  integrations: [react()],
});
