// A command menu (⌘K): a liquid dialog with a search field over a list of places
// and actions. Typing ranks the matches (names first), arrow keys move a drop of
// glass down them, Enter chooses. Choosing fires lg-select ({ value, href }) on
// the dialog; an item with an href is then followed, unless the event was cancelled.
//
// Markup (the Astro and React components write it):
//   <dialog class="lg-dialog lg-root lg-command">
//     <div class="lg-command-field"><input class="lg-command-input" role="combobox"></div>
//     <div class="lg-command-results lg-surface" data-glass-surface>
//       <div class="lg-command-scroll">
//         <span class="lg-command-thumb" data-glass="glass" data-glass-fill="off" data-glass-hidden="keep"></span>
//         <ul class="lg-command-list" role="listbox">
//           <li role="option" data-value="button" data-href="/button" data-keywords="…">…</li>
//         </ul>
//         <p class="lg-command-empty" hidden>Nothing matches.</p>
//       </div>
//     </div>
//   </dialog>
// An item with data-search-only shows only once something is typed (themes, rare actions).
import { placeThumb } from './behaviors.ts';
import { closeDialog, openDialog } from './dialog.ts';

export interface CommandMenu {
  /** Opens it, empty, pouring out of `source` (default: what has focus). */
  open(source?: Element | null): void;
  close(): Promise<void>;
  /** Shows the matches for `query`. */
  search(query: string): void;
  /** Unwires it. */
  destroy(): void;
}
export interface CommandMenuOptions {
  /** ⌘K, Ctrl+K and "/" open and close it. */
  shortcut?: boolean;
}

const menus = new WeakMap<HTMLDialogElement, CommandMenu>();

/** The command menu wired on `dialog`, if any. */
export const commandMenuOf = (dialog: HTMLDialogElement): CommandMenu | undefined => menus.get(dialog);

/** Wires a .lg-command dialog. */
export function commandMenu(dialog: HTMLDialogElement, options: CommandMenuOptions = {}): CommandMenu {
  const had = menus.get(dialog);
  if (had) return had;
  const input = dialog.querySelector<HTMLInputElement>('.lg-command-input');
  const list = dialog.querySelector<HTMLElement>('.lg-command-list');
  const thumb = dialog.querySelector<HTMLElement>('.lg-command-thumb');
  const empty = dialog.querySelector<HTMLElement>('.lg-command-empty');
  const rows = (): HTMLLIElement[] => [...(list?.querySelectorAll<HTMLLIElement>('[role="option"]') ?? [])];
  let order: HTMLLIElement[] = rows();
  let shown: HTMLLIElement[] = [];
  let active: HTMLLIElement | null = null;

  const select = (row: HTMLLIElement | null, scroll = true): void => {
    if (active) active.setAttribute('aria-selected', 'false');
    active = row;
    if (row) {
      row.setAttribute('aria-selected', 'true');
      input?.setAttribute('aria-activedescendant', row.id);
      if (scroll) row.scrollIntoView({ block: 'nearest' });
    } else input?.removeAttribute('aria-activedescendant');
    if (!thumb) return;
    if (row) placeThumb(thumb, row);
    else thumb.setAttribute('data-glass-hidden', 'keep');
  };

  const search = (query: string): void => {
    const q = query.toLowerCase().trim();
    const words = q.split(/\s+/).filter(Boolean);
    const text = (r: HTMLElement): string => `${r.textContent ?? ''} ${r.dataset.keywords ?? ''}`.toLowerCase();
    const name = (r: HTMLElement): string => (r.querySelector('.lg-command-label')?.textContent ?? r.textContent ?? '').toLowerCase();
    const rank = (r: HTMLElement): number => (name(r).startsWith(q) ? 0 : name(r).includes(q) ? 1 : 2);
    shown = order.filter((r) => {
      const hit = words.length ? words.every((w) => text(r).includes(w)) : !r.hasAttribute('data-search-only');
      r.hidden = !hit;
      return hit;
    });
    // Names that start with what you typed come first, then names that hold it, then the rest.
    const placed = words.length ? [...shown].sort((a, b) => rank(a) - rank(b)) : order;
    for (const r of placed) list?.append(r);
    shown = placed.filter((r) => !r.hidden);
    if (empty) empty.hidden = shown.length > 0;
    select(shown[0] ?? null);
  };

  const choose = (row: HTMLLIElement | null): void => {
    if (!row) return;
    const detail = { value: row.dataset.value ?? row.dataset.href ?? '', href: row.dataset.href };
    const go = dialog.dispatchEvent(new CustomEvent('lg-select', { bubbles: true, cancelable: true, detail }));
    if (go && row.dataset.href) location.href = row.dataset.href;
    else void closeDialog(dialog);
  };

  const keys = (e: KeyboardEvent): void => {
    const at = active ? shown.indexOf(active) : -1;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      const step = e.key === 'ArrowDown' ? 1 : -1;
      select(shown[(at + step + shown.length) % shown.length] ?? null);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      choose(active);
    }
  };
  const typed = (): void => search(input?.value ?? '');
  /** The pointer only moves the drop when it really moves, not when rows pass under it. */
  const pointed = (e: PointerEvent): void => {
    const row = (e.target as HTMLElement).closest<HTMLLIElement>('[role="option"]');
    if (row && row !== active && (e.movementX || e.movementY)) select(row, false);
  };
  const clicked = (e: MouseEvent): void => choose((e.target as HTMLElement).closest<HTMLLIElement>('[role="option"]'));
  const shortcut = (e: KeyboardEvent): void => {
    const typing = (e.target as HTMLElement).closest('input, textarea, select, [contenteditable]');
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      if (dialog.open) void closeDialog(dialog);
      else menu.open();
    } else if (e.key === '/' && !typing && !e.metaKey && !e.ctrlKey && !dialog.open) {
      e.preventDefault();
      menu.open();
    }
  };

  const menu: CommandMenu = {
    open(source = document.activeElement) {
      // search() moves rows around, so the DOM no longer holds the authored order: keep the one
      // recorded at wiring, drop rows that went away and add new ones after it.
      const now = rows();
      const kept = new Set(now);
      const known = new Set(order);
      order = [...order.filter((r) => kept.has(r)), ...now.filter((r) => !known.has(r))];
      if (input) input.value = '';
      search('');
      if (!dialog.open) openDialog(dialog, source);
      input?.focus();
      requestAnimationFrame(() => select(active ?? shown[0] ?? null));
    },
    close: () => closeDialog(dialog),
    search(query) {
      if (input) input.value = query;
      search(query);
    },
    destroy() {
      input?.removeEventListener('input', typed);
      input?.removeEventListener('keydown', keys);
      list?.removeEventListener('pointermove', pointed);
      list?.removeEventListener('click', clicked);
      document.removeEventListener('keydown', shortcut);
      menus.delete(dialog);
    },
  };
  input?.addEventListener('input', typed);
  input?.addEventListener('keydown', keys);
  list?.addEventListener('pointermove', pointed);
  list?.addEventListener('click', clicked);
  if (options.shortcut) document.addEventListener('keydown', shortcut);
  menus.set(dialog, menu);
  return menu;
}
