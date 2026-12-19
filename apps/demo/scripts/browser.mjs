// What the scripts that drive the built demo share: a server for dist/, and Playwright's bundled
// headless shell (never the branded Chrome, which copies itself on every launch).
import { createServer } from 'node:http';
import { readFile, readdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { join, extname, resolve, sep } from 'node:path';
import { homedir } from 'node:os';

const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.json': 'application/json' };

/**
 * The newest headless shell Playwright has downloaded on a Mac, or undefined elsewhere (Linux, CI): then
 * Playwright launches the one it installed itself (npx playwright-core install chromium-headless-shell).
 */
export async function headlessShell() {
  const cache = join(homedir(), 'Library/Caches/ms-playwright');
  if (!existsSync(cache)) return undefined;
  const dirs = (await readdir(cache)).filter((d) => d.startsWith('chromium_headless_shell-')).sort().reverse();
  for (const d of dirs) {
    for (const sub of ['chrome-headless-shell-mac-arm64', 'chrome-mac/headless_shell']) {
      const p = join(cache, d, sub, sub.endsWith('arm64') ? 'chrome-headless-shell' : '');
      if (existsSync(p)) return p;
    }
  }
  return undefined;
}

/** WebGL in the headless shell: SwiftShader, so the glass draws without a GPU. */
export const SHELL_ARGS = ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'];

/** Serves a folder on a free local port, under `base` (a site built for /repo/). Resolves to { port, close }. */
export async function serve(dir, base = '/') {
  const root = resolve(dir);
  const prefix = base.replace(/\/?$/, '/');
  const server = createServer(async (req, res) => {
    let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    if (prefix !== '/' && p.startsWith(prefix)) p = `/${p.slice(prefix.length)}`;
    if (p.endsWith('/')) p += 'index.html';
    // Only files inside the folder: a decoded "..%2F" must not reach the rest of the disk.
    const file = resolve(root, `.${p}`);
    if (!file.startsWith(root + sep)) {
      res.writeHead(404);
      res.end('not found');
      return;
    }
    try {
      const body = await readFile(file);
      res.writeHead(200, { 'content-type': TYPES[extname(p)] ?? 'application/octet-stream' });
      res.end(body);
    } catch {
      res.writeHead(404);
      res.end('not found');
    }
  });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  return { port: server.address().port, close: () => server.close() };
}
