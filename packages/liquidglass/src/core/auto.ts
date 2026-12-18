// Import once on a page without a UI framework (Astro, plain HTML): mounts a
// glass surface on every [data-glass-surface] and wires every data-lg
// behaviour, timeline and pane. Safe to import more than once; runs again after
// Astro view transitions, and lets go of the old page's elements after each swap.
import { enhance, liveKnob, prepare } from './behaviors.ts';
import { commandMenu, commandMenuOf } from './command.ts';
import { wireDialog } from './dialog.ts';
import { navBar } from './nav.ts';
import { pane } from './pane.ts';
import { scrollArea } from './scroll.ts';
import { sideNav } from './sidenav.ts';
import { mountAll } from './surface.ts';
import { switchControl } from './switch.ts';
import { Timeline, type TimelineClip } from './timeline.ts';

const done = new WeakSet<Element>();
let wired = false;
/** How to unwire what start() set up, by element and kind (one element can be a dialog, a command menu and a surface). */
const owned = new Map<Element, Map<string, () => void>>();
const own = (el: Element, kind: string, off: () => void): void => {
  let kinds = owned.get(el);
  if (!kinds) owned.set(el, (kinds = new Map()));
  if (!kinds.has(kind)) kinds.set(kind, off);
};

/** Unwires whatever start() set up on elements that have left the page (after an Astro swap). */
function sweep(): void {
  for (const [el, kinds] of owned) {
    if (el.isConnected) continue;
    owned.delete(el);
    for (const off of kinds.values()) off();
  }
}

export function start(root: ParentNode = document): void {
  if (!wired) {
    enhance(document);
    // Any element with data-lg-command="<id>" opens that command menu, pouring it out of itself.
    document.addEventListener('click', (e) => {
      const opener = (e.target as Element).closest<HTMLElement>('[data-lg-command]');
      const dialog = opener && document.getElementById(opener.dataset.lgCommand ?? '');
      if (dialog instanceof HTMLDialogElement) commandMenuOf(dialog)?.open(opener);
    });
    wired = true;
  } else prepare(root);
  for (const el of root.querySelectorAll<HTMLElement>('[data-lg="timeline"]')) {
    if (done.has(el) || el.closest('[data-glass-surface="manual"]')) continue;
    done.add(el);
    let clips: TimelineClip[] = [];
    try {
      clips = JSON.parse(el.dataset.clips ?? '[]');
    } catch {
      clips = [];
    }
    const t = new Timeline(el, { clips, time: Number(el.dataset.time ?? 0), trim: el.dataset.trim !== 'false' });
    (el as HTMLElement & { lgTimeline?: Timeline }).lgTimeline = t;
    own(el, 'timeline', () => t.destroy());
  }
  for (const el of root.querySelectorAll<HTMLElement>('.lg-pane')) {
    if (done.has(el) || el.closest('[data-glass-surface="manual"]')) continue;
    done.add(el);
    own(el, 'pane', pane(el));
  }
  for (const el of root.querySelectorAll<HTMLDialogElement>('dialog.lg-dialog')) {
    if (done.has(el) || el.hasAttribute('data-lg-manual')) continue;
    done.add(el);
    own(el, 'dialog', wireDialog(el));
  }
  for (const el of root.querySelectorAll<HTMLElement>('[data-lg="slider"]')) {
    if (done.has(el) || el.closest('[data-glass-surface="manual"]')) continue;
    done.add(el);
    own(el, 'slider', liveKnob(el));
  }
  for (const el of root.querySelectorAll<HTMLElement>('[data-lg="switch"]')) {
    if (done.has(el) || el.closest('[data-glass-surface="manual"]')) continue;
    done.add(el);
    own(el, 'switch', switchControl(el));
  }
  for (const el of root.querySelectorAll<HTMLElement>('.lg-sidenav')) {
    if (done.has(el) || el.querySelector('[data-glass-surface="manual"]')) continue;
    done.add(el);
    own(el, 'sidenav', sideNav(el));
  }
  // A command menu is a dialog too (wired above); commandMenu keeps its own record.
  for (const el of root.querySelectorAll<HTMLDialogElement>('dialog.lg-command')) {
    if (el.hasAttribute('data-lg-manual')) continue;
    const menu = commandMenu(el, { shortcut: el.hasAttribute('data-lg-shortcut') });
    own(el, 'command', () => menu.destroy());
  }
  for (const el of root.querySelectorAll<HTMLElement>('.lg-nav')) {
    if (done.has(el) || el.querySelector('[data-glass-surface="manual"]')) continue;
    done.add(el);
    own(el, 'nav', navBar(el));
  }
  for (const el of root.querySelectorAll<HTMLElement>('.lg-scroll')) {
    if (done.has(el) || el.closest('[data-glass-surface="manual"]')) continue;
    done.add(el);
    own(el, 'scroll', scrollArea(el));
  }
  for (const s of mountAll(root)) own(s.host, 'surface', () => s.destroy());
}

if (typeof document !== 'undefined') {
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => start(), { once: true });
  else start();
  // The old page's elements are gone once the swap is done; persisted ones are still connected and kept.
  document.addEventListener('astro:after-swap', sweep);
  document.addEventListener('astro:page-load', () => start());
}
