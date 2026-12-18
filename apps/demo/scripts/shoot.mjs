// Screenshots of the built demo, and any errors the pages log. Uses Playwright's
// bundled headless shell (never the branded Chrome) and always shuts it down.
//   node scripts/shoot.mjs [outDir] [path ...]
import { createServer } from 'node:http';
import { readFile, mkdir, readdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { join, extname, resolve, sep } from 'node:path';
import { homedir } from 'node:os';
import { chromium } from 'playwright-core';

const dist = resolve(import.meta.dirname, '../dist');
const out = resolve(process.argv[2] ?? join(import.meta.dirname, '../.shots'));
const paths = process.argv.slice(3).length ? process.argv.slice(3) : ['/'];
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.png': 'image/png', '.json': 'application/json' };

async function shell() {
  const cache = join(homedir(), 'Library/Caches/ms-playwright');
  const dirs = (await readdir(cache)).filter((d) => d.startsWith('chromium_headless_shell-')).sort().reverse();
  for (const d of dirs) {
    for (const sub of ['chrome-headless-shell-mac-arm64', 'chrome-mac/headless_shell']) {
      const p = join(cache, d, sub, sub.endsWith('arm64') ? 'chrome-headless-shell' : '');
      if (existsSync(p)) return p;
    }
  }
  throw new Error('No Playwright headless shell found');
}

const server = createServer(async (req, res) => {
  let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (p.endsWith('/')) p += 'index.html';
  // Only files inside dist: a decoded "..%2F" must not reach the rest of the disk.
  const file = resolve(dist, `.${p}`);
  if (!file.startsWith(dist + sep)) {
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
const port = server.address().port;
await mkdir(out, { recursive: true });

let browser;
try {
  browser = await chromium.launch({ executablePath: await shell(), args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  for (const width of [1280, 390]) {
    const page = await browser.newPage({ viewport: { width, height: width > 600 ? 900 : 844 }, deviceScaleFactor: 1 });
    const errors = [];
    page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') errors.push(`${m.type()}: ${m.text()}`); });
    page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
    for (const p of paths) {
      await page.goto(`http://127.0.0.1:${port}${p}`, { waitUntil: 'networkidle' });
      await page.evaluate(() => document.fonts.ready);
      await page.waitForTimeout(Number(process.env.WAIT ?? 2000));
      const live = await page.evaluate(() => ({ surfaces: document.querySelectorAll('.lg-surface').length, live: document.querySelectorAll('.lg-live').length, noGlass: document.querySelectorAll('.lg-no-glass').length }));
      const name = `${p.replace(/\W+/g, '_') || 'home'}-${width}.png`;
      if (process.env.FULL === '1') {
        const tall = await page.evaluate(() => document.documentElement.scrollHeight);
        const step = page.viewportSize().height;
        for (let y = 0, i = 0; y < tall; y += step, i++) {
          await page.evaluate((top) => window.scrollTo(0, top), y);
          await page.waitForTimeout(700);
          await page.screenshot({ path: join(out, name.replace('.png', `-${String(i).padStart(2, '0')}.png`)) });
        }
      } else await page.screenshot({ path: join(out, name) });
      console.log(`${p} @${width}: ${JSON.stringify(live)} → ${name}`);
    }
    if (errors.length) console.log(errors.join('\n'));
    await page.close();
  }
} finally {
  await browser?.close();
  server.close();
}
