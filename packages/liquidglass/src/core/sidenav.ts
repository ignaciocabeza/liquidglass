// A side navigation of liquid glass: a scrolling list of links in sections. The
// page you are on sits on a filled drop; a drop slides to the link you point at
// (or move to with the keyboard) and melts away when you leave. Arrow keys move
// down the list, and the current page is scrolled into view.
//
// Markup (the Astro and React components write it):
//   <nav class="lg-sidenav">
//     <div class="lg-scroll lg-surface" data-glass-surface>         (a ScrollArea)
//       <div class="lg-scroll-view">
//         <div class="lg-sidenav-list" data-glass-group="glass">
//           <span class="lg-sidenav-thumb" data-glass="glass" data-glass-fill="off" data-glass-hidden="keep"></span>
//           <div class="lg-sidenav-section"><p class="lg-sidenav-title">Buttons</p>
//             <a class="lg-sidenav-item" href="/button" aria-current="page" data-glass="glass" data-glass-fill="1">Button</a>
//           </div>
//         </div>
//       </div>
//       <div class="lg-scroll-bar">…</div>
//     </div>
//   </nav>
import { placeThumb } from './behaviors.ts';

/**
 * Turns a side navigation into a tab bar (on) or back (off), as Apple's sidebar and tab bar are one
 * element: links marked data-tab stay as tabs, the rest step aside. The glass of the current item
 * springs to its new place by itself; the panel's change of shape is a view transition where the
 * browser has them (not with reduced motion).
 */
export function setCompact(root: HTMLElement, on: boolean, animate = true): void {
  if (root.hasAttribute('data-compact') === on) return;
  const go = (): void => {
    root.toggleAttribute('data-compact', on);
  };
  const start = (document as Document & { startViewTransition?: (fn: () => void) => { finished: Promise<void> } }).startViewTransition;
  if (!animate || !start || matchMedia('(prefers-reduced-motion: reduce)').matches) {
    go();
    return;
  }
  root.style.setProperty('view-transition-name', 'lg-sidenav');
  start
    .call(document, go)
    .finished.catch(() => undefined)
    .finally(() => root.style.removeProperty('view-transition-name'));
}

/** Wires a .lg-sidenav element. Returns a function that unwires it. */
export function sideNav(root: HTMLElement): () => void {
  const list = root.querySelector<HTMLElement>('.lg-sidenav-list');
  if (!list) return () => {};
  const thumb = list.querySelector<HTMLElement>(':scope > .lg-sidenav-thumb');
  const items = (): HTMLElement[] => [...list.querySelectorAll<HTMLElement>('.lg-sidenav-item')].filter((a) => !a.hidden && a.offsetParent);

  /** The pointing drop goes to a link without a drop of its own; otherwise it melts away. */
  const slide = (item: HTMLElement | null): void => {
    if (!thumb) return;
    if (!item || item.hasAttribute('aria-current')) thumb.setAttribute('data-glass-hidden', 'keep');
    else placeThumb(thumb, item);
  };
  const over = (e: PointerEvent): void => slide((e.target as HTMLElement).closest<HTMLElement>('.lg-sidenav-item'));
  const leave = (): void => slide(null);
  const focusIn = (e: FocusEvent): void => slide((e.target as HTMLElement).closest<HTMLElement>('.lg-sidenav-item'));
  const focusOut = (e: FocusEvent): void => {
    if (!list.contains(e.relatedTarget as Node | null)) slide(null);
  };
  const key = (e: KeyboardEvent): void => {
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
    const all = items();
    const at = all.indexOf(document.activeElement as HTMLElement);
    if (at < 0) return;
    e.preventDefault();
    all[Math.max(0, Math.min(all.length - 1, at + (e.key === 'ArrowDown' ? 1 : -1)))]?.focus();
  };

  // The page you are on is brought into view, a third of the way down, unless it is in view already
  // (a page can keep the list's scroll from the last page, so it doesn't jump).
  const current = list.querySelector<HTMLElement>('.lg-sidenav-item[aria-current]');
  const view = list.closest<HTMLElement>('.lg-scroll-view');
  if (current && view && view.scrollHeight > view.clientHeight) {
    const top = current.offsetTop - view.scrollTop;
    if (top < 0 || top + current.offsetHeight > view.clientHeight) view.scrollTop = current.offsetTop - view.clientHeight / 3;
  }

  list.addEventListener('pointerover', over);
  list.addEventListener('pointerleave', leave);
  list.addEventListener('focusin', focusIn);
  list.addEventListener('focusout', focusOut);
  list.addEventListener('keydown', key);
  return () => {
    list.removeEventListener('pointerover', over);
    list.removeEventListener('pointerleave', leave);
    list.removeEventListener('focusin', focusIn);
    list.removeEventListener('focusout', focusOut);
    list.removeEventListener('keydown', key);
  };
}
