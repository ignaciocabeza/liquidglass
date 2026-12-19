// Every component's playground, in every theme, on Photo and on Plain (and with its menu open, when it
// has one): each label in the preview must stand out from what is drawn behind it. The glass changes
// what is behind a label (it bends a photo, it adapts to the ground), so the check measures pixels, not
// styles: it photographs the preview, then again with every label made transparent, and compares each
// label's colour with the pixels under it. A label under 3:1 fails the run.
// Also saves a contact sheet per theme and background to look over by eye.
//
//   pnpm --filter demo build && pnpm --filter demo check:playgrounds [-- --only=slider,select --themes=night]
import { mkdir, readdir, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { chromium } from 'playwright-core';
import { headlessShell, serve, SHELL_ARGS } from './browser.mjs';

const args = Object.fromEntries(process.argv.slice(2).map((a) => a.replace(/^--/, '').split('=')));
const dist = resolve(import.meta.dirname, '../dist');
const out = resolve(args.out ?? join(import.meta.dirname, '../.checks'));
const THEMES = (args.themes ?? 'sky,dusk,mint,night').split(',');
const FAIL = Number(args.min ?? 3);
const WORKERS = Number(args.workers ?? 3);
// How long a preview gets to settle before it is measured (ms).
const WAIT = Number(args.wait ?? 1500);

const all = (await readdir(join(dist, 'components'))).sort();
const only = args.only?.split(',');
const slugs = only ? all.filter((s) => only.includes(s)) : all;

// ---------- in the page ----------

/** Every visible label in the preview (and in an open dialog), with its colour and box in the window. */
function labels() {
  const roots = [...document.querySelectorAll('.pg-frame, dialog[open]')];
  const seen = [];
  // One entry per element that holds text ("Clip 3 · 9.0 s" in spans is still one label).
  const els = new Set();
  for (const root of roots) {
    const walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    for (let n = walk.nextNode(); n; n = walk.nextNode()) if (n.textContent.trim() && n.parentElement) els.add(n.parentElement.closest('li, a, button, label, p, span, div, td, th, output, h1, h2, h3, figcaption') ?? n.parentElement);
  }
  {
    for (const el of els) {
      const text = el.textContent.trim().replace(/\s+/g, ' ');
      const n = el;
      // Glass letters (GlassText) are see-through by design: the glass draws them, not their colour.
      if (!text || el.closest('[hidden], [aria-hidden="true"], script, style, .visually-hidden, [data-glass="text"], .lg-glass-text')) continue;
      const css = getComputedStyle(el);
      if (css.visibility !== 'visible' || css.display === 'none') continue;
      // How see-through it is, its own colour and every element above it.
      let alpha = 1;
      for (let a = el; a; a = a.parentElement) alpha *= Number(getComputedStyle(a).opacity);
      if (alpha < 0.3) continue;
      const range = document.createRange();
      range.selectNodeContents(n);
      const r = range.getBoundingClientRect();
      if (r.width < 4 || r.height < 6 || r.bottom < 0 || r.top > innerHeight) continue;
      // Scrolled out of sight inside a list (cut off by an ancestor that clips): not shown, not checked.
      let clipped = false;
      for (let a = el.parentElement; a && !clipped; a = a.parentElement) {
        const o = getComputedStyle(a);
        if (o.overflowX === 'visible' && o.overflowY === 'visible') continue;
        const c = a.getBoundingClientRect();
        const cy = r.top + r.height / 2;
        const cx = r.left + r.width / 2;
        clipped = cy < c.top || cy > c.bottom || cx < c.left || cx > c.right;
      }
      if (clipped) continue;
      const m = css.color.match(/[\d.]+/g)?.map(Number) ?? [0, 0, 0, 1];
      const big = Number.parseFloat(css.fontSize) >= 24 || (Number.parseFloat(css.fontSize) >= 18.6 && Number(css.fontWeight) >= 700);
      // Faint on purpose: disabled, or melting under a scroll area's soft edge (where more lies past it).
      const view = el.closest('.lg-scroll-view');
      const area = view?.parentElement;
      const vr = view?.getBoundingClientRect();
      const edge = Boolean(vr && ((area?.hasAttribute('data-more-up') && r.top < vr.top + 40) || (area?.hasAttribute('data-more-down') && r.bottom > vr.bottom - 40)));
      const off = edge || Boolean(el.closest('[aria-disabled="true"], :disabled, [data-disabled]'));
      // A bright label on clear glass carries a shadow that sets it off, which the mean behind it misses.
      const shadowed = css.textShadow !== 'none' || /drop-shadow/.test(getComputedStyle(el.closest('.lg-button') ?? el).filter);
      // The ink the glass under it chose, if any (data-lg-ink), to tell a wrong choice from a missing one.
      const ink = el.closest('[data-lg-ink]')?.getAttribute('data-lg-ink') ?? null;
      seen.push({ text: text.slice(0, 40), rgb: m.slice(0, 3), alpha: (m[3] ?? 1) * alpha, box: [r.left, r.top, r.width, r.height], big, off, shadowed, ink });
    }
  }
  return seen;
}

/** The contrast of each label against the mean of the pixels behind it (a PNG of the window, text hidden). */
async function contrasts({ png, items }) {
  const img = await createImageBitmap(await (await fetch(`data:image/png;base64,${png}`)).blob());
  const c = new OffscreenCanvas(img.width, img.height);
  const g = c.getContext('2d');
  g.drawImage(img, 0, 0);
  const lin = (v) => {
    const s = v / 255;
    return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  const lum = ([r, gg, b]) => 0.2126 * lin(r) + 0.7152 * lin(gg) + 0.0722 * lin(b);
  return items.map((it) => {
    const [x, y, w, h] = it.box.map(Math.round);
    const x0 = Math.max(0, x), y0 = Math.max(0, y), x1 = Math.min(img.width, x + w), y1 = Math.min(img.height, y + h);
    if (x1 - x0 < 2 || y1 - y0 < 2) return { ...it, ratio: null };
    const d = g.getImageData(x0, y0, x1 - x0, y1 - y0).data;
    let r = 0, gr = 0, b = 0, n = 0;
    for (let i = 0; i < d.length; i += 4) {
      r += d[i];
      gr += d[i + 1];
      b += d[i + 2];
      n++;
    }
    const bg = [r / n, gr / n, b / n];
    // The label as it shows: its colour laid over that ground at its opacity.
    const fg = it.rgb.map((v, i) => v * it.alpha + bg[i] * (1 - it.alpha));
    const [a, z] = [lum(fg), lum(bg)];
    return { ...it, bg: bg.map(Math.round), ratio: Math.round(((Math.max(a, z) + 0.05) / (Math.min(a, z) + 0.05)) * 100) / 100 };
  });
}

// ---------- one playground in one state ----------

const HIDE = `.pg-frame, .pg-frame *, dialog[open], dialog[open] * { color: transparent !important; -webkit-text-fill-color: transparent !important; text-shadow: none !important; caret-color: transparent !important; }`;

async function measure(page, shot) {
  await page.screenshot({ path: shot.path, clip: shot.clip });
  const items = await page.evaluate(labels);
  const style = await page.addStyleTag({ content: HIDE });
  await page.waitForTimeout(250);
  const png = (await page.screenshot()).toString('base64');
  await style.evaluate((s) => s.remove());
  return page.evaluate(contrasts, { png, items });
}

async function check(browser, port, slug, theme) {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1, reducedMotion: 'reduce' });
  await ctx.addInitScript((t) => localStorage.setItem('lg-docs-theme', t), theme);
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  const results = [];
  try {
    await page.goto(`${origin ?? `http://127.0.0.1:${port}`}/components/${slug}/`, { waitUntil: 'networkidle', timeout: 90000 });
    await page.evaluate(() => document.fonts.ready);
    const bgs = (await page.locator('.pg-toolbar').getByRole('radio', { name: 'Plain' }).count()) ? ['photo', 'plain'] : ['own'];
    for (const bg of bgs) {
      if (bg === 'plain') await page.locator('.pg-toolbar').getByRole('radio', { name: 'Plain' }).click();
      await page.evaluate(() => {
        const h = document.querySelector('#playground');
        scrollTo(0, (h?.getBoundingClientRect().top ?? 0) + scrollY - 60);
      });
      await page.waitForTimeout(WAIT);
      const frame = await page.locator('.pg-preview').boundingBox();
      const clip = { x: frame.x, y: Math.max(0, frame.y), width: frame.width, height: Math.min(frame.height, 900 - Math.max(0, frame.y)) };
      const states = [['rest', null]];
      // A menu or popover that opens: check it open too.
      if (await page.locator('.pg-frame [aria-expanded="false"]').count()) states.push(['open', '.pg-frame [aria-expanded="false"]']);
      for (const [state, opener] of states) {
        if (opener) {
          await page.locator(opener).first().click();
          await page.waitForTimeout(900);
        }
        const file = `${slug}-${theme}-${bg}-${state}.png`;
        const found = await measure(page, { path: join(out, 'shots', file), clip });
        results.push({ slug, theme, bg, state, file, labels: found });
        if (opener) await page.keyboard.press('Escape');
      }
    }
  } catch (e) {
    errors.push(String(e.message ?? e));
  } finally {
    await ctx.close();
  }
  return { results, errors };
}

// ---------- the run ----------

await mkdir(join(out, 'shots'), { recursive: true });
// --url checks a site that is already running (a dev server) instead of the build in dist/.
const site = args.url ? { port: null, close: () => {} } : await serve(dist);
const origin = args.url ?? null;
const browser = await chromium.launch({ executablePath: await headlessShell(), args: SHELL_ARGS });
const jobs = slugs.flatMap((slug) => THEMES.map((theme) => [slug, theme]));
const report = [];
const errors = [];
try {
  let next = 0;
  await Promise.all(
    Array.from({ length: WORKERS }, async () => {
      while (next < jobs.length) {
        const [slug, theme] = jobs[next++];
        const r = await check(browser, site.port, slug, theme);
        report.push(...r.results);
        for (const e of r.errors) errors.push(`${slug} (${theme}): ${e}`);
        process.stdout.write('.');
      }
    }),
  );
} finally {
  await browser.close();
  site.close();
}
process.stdout.write('\n');

// Failures: a label under the minimum (faint on purpose is left out; a shadowed label needs 2.5:1).
const low = (l) => l.ratio !== null && !l.off && l.ratio < (l.shadowed ? Math.min(FAIL, 2.5) : FAIL);
const failures = report.flatMap((r) => r.labels.filter(low).map((l) => ({ ...r, label: l })));
await writeFile(join(out, 'report.json'), JSON.stringify({ min: FAIL, failures: failures.map(({ labels, ...f }) => f), report }, null, 1));

// Contact sheets: one per theme and background, every playground in a grid, failures outlined.
for (const theme of THEMES) {
  for (const bg of ['photo', 'plain', 'own']) {
    const rows = report.filter((r) => r.theme === theme && (r.bg === bg || (bg === 'photo' && r.bg === 'own'))).sort((a, b) => a.slug.localeCompare(b.slug) || a.state.localeCompare(b.state));
    if (!rows.length || bg === 'own') continue;
    const tiles = rows
      .map((r) => {
        const bad = r.labels.filter(low);
        return `<figure class="${bad.length ? 'bad' : ''}"><img src="shots/${r.file}"><figcaption>${r.slug} · ${r.bg} · ${r.state}${bad.length ? ` — ${bad.map((l) => `“${l.text}” ${l.ratio}`).join(', ')}` : ''}</figcaption></figure>`;
      })
      .join('');
    await writeFile(join(out, `sheet-${theme}-${bg}.html`), `<!doctype html><meta charset="utf-8"><style>body{margin:0;padding:16px;font:13px system-ui;background:#222;color:#eee}main{display:grid;grid-template-columns:repeat(5,1fr);gap:10px}figure{margin:0}img{width:100%;display:block;border-radius:6px}figure.bad img{outline:3px solid #f44}figcaption{margin-top:4px}</style><main>${tiles}</main>`);
  }
}

console.log(`${report.length} previews, ${report.reduce((n, r) => n + r.labels.length, 0)} labels checked; contact sheets and report.json in ${out}`);
if (errors.length) console.log(`\nPage errors:\n${errors.join('\n')}`);
if (failures.length) {
  console.log(`\n${failures.length} labels under ${FAIL}:1:`);
  for (const f of failures) console.log(`  ${f.slug.padEnd(16)} ${f.theme.padEnd(6)} ${f.bg.padEnd(6)} ${f.state.padEnd(5)} ${String(f.label.ratio).padStart(5)}  “${f.label.text}” on rgb(${f.label.bg})${f.label.ink ? ` (ink ${f.label.ink})` : ''}`);
  process.exitCode = 1;
}
