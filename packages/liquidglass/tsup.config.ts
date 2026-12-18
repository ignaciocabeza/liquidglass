import { defineConfig } from 'tsup';
import type { Plugin } from 'esbuild';

/** The React build shares the core with the main entry: one renderer, one WebGL context per page. */
const coreIsExternal: Plugin = {
  name: 'core-is-external',
  setup(build) {
    build.onResolve({ filter: /^\.\.\/core\// }, () => ({ path: '@ignaciocabeza/liquidglass', external: true }));
  },
};

const shared = {
  format: ['esm'] as const,
  dts: true,
  sourcemap: true,
  target: 'es2022',
  external: ['react', 'react-dom', 'react/jsx-runtime', '@ignaciocabeza/liquidglass'],
};

export default defineConfig([
  { ...shared, entry: { index: 'src/index.ts', auto: 'src/auto.ts' }, clean: true, splitting: true, treeshake: true },
  // React components are client components (Next.js app router, React Server Components).
  {
    ...shared,
    entry: { react: 'src/react/index.ts' },
    clean: false,
    treeshake: false,
    banner: { js: "'use client';" },
    esbuildPlugins: [coreIsExternal],
  },
]);
