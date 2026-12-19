// A navigation bar of liquid glass. The current page sits on a filled drop;
// a second drop flows out of it to the link you point at and melts back when
// you leave. A menu is a card of glass of its own: it pours out of its trigger
// like a drop and wobbles into place under it, and drains back when it closes.
//
// Markup (the Astro and React components write it):
//   <nav class="lg-nav">
//     <div class="lg-nav-glass lg-surface" data-glass-surface>
//       <div class="lg-nav-row" data-glass-group="glass">
//         <span class="lg-nav-thumb" data-glass="glass" data-glass-fill="off" data-glass-hidden="keep"></span>
//         <a class="lg-nav-link" href="/" aria-current="page" data-glass="glass" data-glass-fill="1" data-glass-anchor>Home</a>
//         <button class="lg-nav-link lg-nav-trigger" aria-expanded="false" aria-controls="m1">Examples</button>
//       </div>
//     </div>
//     <div class="lg-nav-card lg-surface" data-glass-surface id="m1" hidden>
//       <div class="lg-nav-items" data-glass-group="glass">
//         <span class="lg-nav-thumb" data-glass="glass" data-glass-fill="off" data-glass-hidden="keep"></span>
//         <a class="lg-nav-item" href="/a">A</a>
//       </div>
//     </div>
//   </nav>
// An item can be a choice instead of a link: <button class="lg-nav-item" data-value="x">; choosing it
// fires lg-change { value } (Select is a nav with one such menu).
// A trigger whose menu holds the current page carries data-current and a filled drop;
// any other trigger has no drop of its own: the bar's pointing drop sits on it while its menu is open.
import { placeThumb } from './behaviors.ts';

/**
 * How the current item is marked: fill (a drop filled with the accent colour), glass (a plain glass
 * drop, the text in the accent colour), text (no drop: accent text and a small bar) or check (no drop:
 * a tick before a menu item, as in a Select).
 */
export type Marker = 'fill' | 'glass' | 'text' | 'check';

/** The attributes that mark an item as current, for `marker`. `anchor`: other drops melt into it. */
export function markerAttrs(marker: Marker | undefined, on: boolean, anchor = true): Record<string, string> {
  if (!on || marker === 'text' || marker === 'check') return {};
  const attrs: Record<string, string> = { 'data-glass': 'glass' };
  if (marker !== 'glass') attrs['data-glass-fill'] = '1';
  if (anchor) attrs['data-glass-anchor'] = '';
  return attrs;
}
import { drain, pour, settle } from './pour.ts';

const BAR = '.lg-nav-row > .lg-nav-link';
const EDGE = 8;

const cardOf = (trigger: Element): HTMLElement | null => document.getElementById(trigger.getAttribute('aria-controls') ?? '');
const isOpen = (trigger: Element): boolean => trigger.getAttribute('aria-expanded') === 'true';
/** Has a drop of its own showing, so a pointing drop should not cover it. */
const holdsDrop = (el: Element): boolean => el.hasAttribute('data-glass') && !el.hasAttribute('data-glass-hidden');

/** Puts a menu's card under its trigger, kept inside the window. A Select's menu is at least as wide as its bar. */
export function placeNavCard(trigger: HTMLElement, card: HTMLElement): void {
  const nav = card.offsetParent as HTMLElement | null;
  if (!nav) return;
  if (nav.classList.contains('lg-select')) card.style.minWidth = `${nav.querySelector<HTMLElement>('.lg-nav-glass')?.offsetWidth ?? 0}px`;
  const n = nav.getBoundingClientRect();
  const t = trigger.getBoundingClientRect();
  const width = card.offsetWidth;
  const left = Math.min(t.left - n.left, innerWidth - EDGE - n.left - width);
  card.style.left = `${Math.max(EDGE - n.left, left)}px`;
}

/** Opens or closes one of a nav bar's menus; the card pours out of its trigger and drains back. */
export function setNavMenu(trigger: HTMLElement, open: boolean): void {
  const card = cardOf(trigger);
  if (!card) return;
  trigger.setAttribute('aria-expanded', String(open));
  for (const item of card.querySelectorAll<HTMLElement>('.lg-nav-item')) item.toggleAttribute('inert', !open);
  if (open) {
    // The card moves under a resting pointer while it pours: its rows wait for a real move.
    card.removeAttribute('data-armed');
    card.hidden = false;
    placeNavCard(trigger, card);
    // A long menu scrolls: open it with the chosen item in view.
    const current = card.querySelector<HTMLElement>('.lg-nav-item[aria-current]');
    if (current && card.scrollHeight > card.clientHeight) card.scrollTop = Math.max(0, current.offsetTop - card.clientHeight / 2 + current.offsetHeight / 2);
    pour(card, trigger, 22);
    return;
  }
  card.querySelector('.lg-nav-thumb')?.setAttribute('data-glass-hidden', 'keep');
  if (card.hidden) return;
  void drain(card, trigger, 22).then((done) => {
    if (!done || isOpen(trigger)) return;
    card.hidden = true;
    settle(card);
  });
}

/** Wires a .lg-nav element. Returns a function that unwires it. */
export function navBar(root: HTMLElement): () => void {
  const row = root.querySelector<HTMLElement>('.lg-nav-row');
  if (!row) return () => {};
  // A Select's bar is one control: it lights up as a whole (in CSS), so no drop points inside it.
  const barThumb = root.classList.contains('lg-select') ? null : row.querySelector<HTMLElement>(':scope > .lg-nav-thumb');
  const triggers = [...row.querySelectorAll<HTMLElement>('.lg-nav-trigger')];

  /** A pointing drop goes to a link without a drop of its own; otherwise it melts away. */
  const slide = (thumb: HTMLElement | null | undefined, link: HTMLElement | null): void => {
    if (!thumb) return;
    if (!link || holdsDrop(link)) thumb.setAttribute('data-glass-hidden', 'keep');
    else placeThumb(thumb, link);
  };
  /** Where the pointer (or focus) last was, so a menu that closes under it leaves the drop there. */
  let last: HTMLElement | null = null;
  /**
   * Moves the pointing drops to what `t` is on. While a menu is open the bar's
   * drop stays on its trigger. A pointer only counts in a card once the card is armed.
   */
  const point = (t: HTMLElement | null, focus = false): void => {
    last = t;
    const open = triggers.find(isOpen);
    slide(barThumb, open ?? t?.closest<HTMLElement>(BAR) ?? null);
    for (const trigger of triggers) {
      const card = cardOf(trigger);
      if (!card) continue;
      const inside = t && card.contains(t) && (focus || card.hasAttribute('data-armed'));
      slide(card.querySelector<HTMLElement>('.lg-nav-thumb'), inside ? t.closest<HTMLElement>('.lg-nav-item') : null);
    }
  };
  const toggle = (trigger: HTMLElement, open: boolean, focus: boolean): void => {
    if (isOpen(trigger) === open) return;
    if (open) for (const other of triggers) if (other !== trigger && isOpen(other)) setNavMenu(other, false);
    setNavMenu(trigger, open);
    point(last);
    root.dispatchEvent(new CustomEvent('lg-toggle', { bubbles: true, detail: { open, trigger, menu: cardOf(trigger) } }));
    if (!focus) return;
    const card = cardOf(trigger);
    const to = open ? (card?.querySelector<HTMLElement>('.lg-nav-item[aria-current]') ?? card?.querySelector<HTMLElement>('.lg-nav-item')) : trigger;
    to?.focus({ preventScroll: true });
  };
  /**
   * An item with a value (a choice, not a link) was chosen from `among`: it
   * takes the filled drop, and a menu's trigger shows its label, unless the page
   * draws that itself (data-lg-controlled, as React does). Fires lg-change { value }.
   */
  const pick = (item: HTMLElement, among: Iterable<HTMLElement>, trigger?: HTMLElement): void => {
    if (!root.hasAttribute('data-lg-controlled')) {
      for (const other of among) {
        const on = other === item;
        if (on) other.setAttribute('aria-current', 'true');
        else other.removeAttribute('aria-current');
        for (const name of ['data-glass', 'data-glass-fill', 'data-glass-anchor']) other.removeAttribute(name);
        for (const [name, value] of Object.entries(markerAttrs(root.dataset.marker as Marker, on))) other.setAttribute(name, value);
      }
      const label = trigger?.querySelector('.lg-nav-label');
      if (label) label.textContent = item.textContent;
    }
    root.dispatchEvent(new CustomEvent('lg-change', { bubbles: true, detail: { value: item.dataset.value } }));
  };
  const owner = (t: Node | null): HTMLElement | undefined => triggers.find((tr) => tr.contains(t) || cardOf(tr)?.contains(t));

  const over = (e: PointerEvent): void => point(e.target as HTMLElement);
  /** A card is armed by the first real move of the pointer after it has settled. */
  const move = (e: PointerEvent): void => {
    const card = (e.target as HTMLElement).closest<HTMLElement>('.lg-nav-card');
    if (!card || card.hasAttribute('data-armed') || !(e.movementX || e.movementY) || card.getAnimations().length) return;
    card.setAttribute('data-armed', '');
    point(e.target as HTMLElement);
  };
  const leave = (): void => point(null);
  const focusIn = (e: FocusEvent): void => point(e.target as HTMLElement, true);
  const focusOut = (e: FocusEvent): void => {
    if (!root.contains(e.relatedTarget as Node | null)) point(null);
  };
  const click = (e: MouseEvent): void => {
    const t = e.target as HTMLElement;
    const trigger = t.closest<HTMLElement>('.lg-nav-trigger');
    if (trigger) {
      toggle(trigger, !isOpen(trigger), e.detail === 0);
      return;
    }
    const choice = t.closest<HTMLElement>('.lg-nav-row > .lg-nav-link[data-value]');
    if (choice) {
      pick(choice, row.querySelectorAll<HTMLElement>(':scope > .lg-nav-link[data-value]'));
      point(choice);
      return;
    }
    const item = t.closest<HTMLElement>('.lg-nav-item');
    const from = item ? owner(item) : undefined;
    if (!item || !from) return;
    if (item.dataset.value !== undefined) pick(item, cardOf(from)?.querySelectorAll<HTMLElement>('.lg-nav-item') ?? [], from);
    toggle(from, false, e.detail === 0);
  };
  const away = (e: PointerEvent): void => {
    const keep = owner(e.target as Node);
    for (const trigger of triggers) if (trigger !== keep && isOpen(trigger)) toggle(trigger, false, false);
  };
  const key = (e: KeyboardEvent): void => {
    if (e.key !== 'Escape') return;
    const trigger = owner(e.target as Node);
    if (!trigger || !isOpen(trigger)) return;
    toggle(trigger, false, true);
    e.preventDefault();
  };
  const resize = (): void => {
    for (const trigger of triggers) {
      const card = cardOf(trigger);
      if (card && isOpen(trigger)) placeNavCard(trigger, card);
    }
  };

  for (const trigger of triggers) {
    const card = cardOf(trigger);
    if (card) card.hidden = !isOpen(trigger);
    for (const item of card?.querySelectorAll<HTMLElement>('.lg-nav-item') ?? []) item.toggleAttribute('inert', !isOpen(trigger));
  }
  root.addEventListener('pointerover', over);
  root.addEventListener('pointermove', move);
  root.addEventListener('pointerleave', leave);
  root.addEventListener('focusin', focusIn);
  root.addEventListener('focusout', focusOut);
  root.addEventListener('click', click);
  root.addEventListener('keydown', key);
  document.addEventListener('pointerdown', away);
  addEventListener('resize', resize);
  return () => {
    root.removeEventListener('pointerover', over);
    root.removeEventListener('pointermove', move);
    root.removeEventListener('pointerleave', leave);
    root.removeEventListener('focusin', focusIn);
    root.removeEventListener('focusout', focusOut);
    root.removeEventListener('click', click);
    root.removeEventListener('keydown', key);
    document.removeEventListener('pointerdown', away);
    removeEventListener('resize', resize);
  };
}
