// What the scripts that drive the built demo share: a server for dist/, and Playwright's bundled
// headless shell (never the branded Chrome, which copies itself on every launch).
import { createServer } from 'node:http';
import { readFile, readdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { join, extname, resolve, sep } from 'node:path';
import { homedir } from 'node:os';

const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.json': 'application/json' };

/** The newest headless shell Playwright has downloaded. */
export async function headlessShell() {
  const cache = join(homedir(), 'Library/Caches/ms-playwright');
  const dirs = (await readdir(cache)).filter((d) => d.startsWith('chromium_headless_shell-')).sort().reverse();
  for (const d of dirs) {
    for (const sub of ['chrome-headless-shell-mac-arm64', 'chrome-mac/headless_shell']) {
      const p = join(cache, d, sub, sub.endsWith('arm64') ? 'chrome-headless-shell' : '');
      if (existsSync(p)) return p;
    }
  }
  throw new Error('No Playwright headless shell found (npx playwright install chromium-headless-shell)');
}

/** WebGL in the headless shell: SwiftShader, so the glass draws without a GPU. */
export const SHELL_ARGS = ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'];

/** Serves a folder on a free local port. Resolves to { port, close }. */
export async function serve(dir) {
  const root = resolve(dir);
  const server = createServer(async (req, res) => {
    let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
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
