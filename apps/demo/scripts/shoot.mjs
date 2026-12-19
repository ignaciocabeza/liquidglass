// Screenshots of the built demo, and any errors the pages log. Uses Playwright's
// bundled headless shell (never the branded Chrome) and always shuts it down.
//   node scripts/shoot.mjs [outDir] [path ...]
import { mkdir } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { chromium } from 'playwright-core';
import { headlessShell, serve, SHELL_ARGS } from './browser.mjs';

const dist = resolve(import.meta.dirname, '../dist');
const out = resolve(process.argv[2] ?? join(import.meta.dirname, '../.shots'));
const paths = process.argv.slice(3).length ? process.argv.slice(3) : ['/'];
const site = await serve(dist);
const port = site.port;
await mkdir(out, { recursive: true });

let browser;
try {
  browser = await chromium.launch({ executablePath: await headlessShell(), args: SHELL_ARGS });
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
  site.close();
}
