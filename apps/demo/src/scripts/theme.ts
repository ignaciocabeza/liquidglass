// The theme picker in the header: Sky, Dusk, Mint or Night for the whole page,
// kept in localStorage (the page head applies it before it is drawn).
import { refreshTheme } from '@ignaciocabeza/liquidglass';

const picker = document.querySelector<HTMLElement>('.site-theme');
const root = document.documentElement;

/** Shows `theme` as the choice in the picker (it renders as Sky). */
function show(theme: string): void {
  const items = picker?.querySelectorAll<HTMLElement>('.lg-nav-item') ?? [];
  for (const item of items) {
    const on = item.dataset.value === theme;
    if (on) item.setAttribute('aria-current', 'true');
    else item.removeAttribute('aria-current');
    // The picker uses the glass marker: a plain glass drop, the text in the accent colour.
    item.removeAttribute('data-glass-fill');
    for (const [name, value] of [
      ['data-glass', 'glass'],
      ['data-glass-anchor', ''],
    ] as const) {
      if (on) item.setAttribute(name, value);
      else item.removeAttribute(name);
    }
    if (on) {
      const label = picker?.querySelector('.lg-nav-label');
      if (label) label.textContent = item.textContent;
    }
  }
}

show(root.dataset.theme ?? 'sky');
/** Puts the whole page in `theme` (sky, dusk, mint or night) and remembers it. */
export function setTheme(theme: string): void {
  if (theme === 'sky') delete root.dataset.theme;
  else root.dataset.theme = theme;
  try {
    localStorage.setItem('lg-docs-theme', theme);
  } catch {
    // Private mode: the theme lasts for this page.
  }
  show(theme);
  refreshTheme();
}

picker?.addEventListener('lg-change', (e) => setTheme((e as CustomEvent<{ value: string }>).detail.value));

// The ⌘K menu has the themes too.
document.getElementById('cmdk')?.addEventListener('lg-select', (e) => {
  const { value } = (e as CustomEvent<{ value: string }>).detail;
  if (value.startsWith('theme:')) setTheme(value.slice(6));
});

// The search pill shows the shortcut as this computer writes it.
const key = document.querySelector('.site-search-key');
if (key && !/Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent)) key.textContent = 'Ctrl K';
