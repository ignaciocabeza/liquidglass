// A scroll area with a liquid glass scrollbar. The content scrolls natively
// (wheel, touch, keys, screen readers); the native bar is hidden and a thumb
// of glass rides beside it: a slim tinted thumb with a glass rim that grows a
// little when pointed at or dragged.
//
// Markup (the Astro and React components write it):
//   <div class="lg-scroll lg-surface" data-glass-surface>
//     <div class="lg-scroll-view" tabindex="0">…content…</div>   (no tabindex: left out of the tab order)
//     <div class="lg-scroll-bar" aria-hidden="true"><span class="lg-scroll-thumb" data-glass="thread"></span></div>
//   </div>
//
// Content melts as it reaches an edge with more beyond it (blurred and faded, like Apple's
// soft scroll edge): data-more-up / data-more-down say which edges have more. data-edge="off"
// on the area, or --lg-scroll-edge: 0px anywhere above it, turns that off. data-edge="hard" is a
// uniform band (for pinned headers); data-edge="dim" darkens instead, which is also what happens by
// itself over a dark ground (data-dark).
import { parseColor } from './color.ts';

const MIN = 32;

/** Wires a .lg-scroll element. Returns a function that unwires it. */
export function scrollArea(root: HTMLElement): () => void {
  const view = root.querySelector<HTMLElement>(':scope > .lg-scroll-view');
  const bar = root.querySelector<HTMLElement>(':scope > .lg-scroll-bar');
  const thumb = bar?.querySelector<HTMLElement>('.lg-scroll-thumb');
  if (!view || !bar || !thumb) return () => {};
  let frame = 0;
  /** Over a dark ground the edge dims instead of blurring, as Apple's does. */
  const shade = (): void => {
    const css = getComputedStyle(root);
    const [r, g, b] = parseColor(css.getPropertyValue('--lg-scroll-ground') || css.getPropertyValue('--lg-ground-2'), [1, 1, 1]);
    root.toggleAttribute('data-dark', 0.3 * r + 0.55 * g + 0.15 * b < 0.35);
  };
  /** Keeps the bar on the straight part of the edge, clear of the area's rounded corners. */
  const inset = (): void => {
    const css = getComputedStyle(root);
    const top = Number.parseFloat(css.borderTopRightRadius) || 0;
    const bottom = Number.parseFloat(css.borderBottomRightRadius) || 0;
    root.style.setProperty('--lg-scroll-top', `${Math.max(8, top)}px`);
    root.style.setProperty('--lg-scroll-bottom', `${Math.max(8, bottom)}px`);
  };
  const sync = (): void => {
    frame = 0;
    inset();
    shade();
    const { scrollHeight: total, clientHeight: shown, scrollTop: at } = view;
    const room = bar.clientHeight;
    const scrolls = total > shown + 1;
    root.toggleAttribute('data-scrollable', scrolls);
    root.toggleAttribute('data-more-up', scrolls && at > 1);
    root.toggleAttribute('data-more-down', scrolls && at < total - shown - 1);
    thumb.toggleAttribute('data-glass-hidden', !scrolls);
    if (!scrolls) return;
    const h = Math.max(MIN, (room * shown) / total);
    const y = ((room - h) * at) / Math.max(1, total - shown);
    thumb.style.height = `${h.toFixed(1)}px`;
    thumb.style.top = `${y.toFixed(1)}px`;
  };
  const later = (): void => {
    if (!frame) frame = requestAnimationFrame(sync);
  };

  let held: { y0: number; top0: number } | null = null;
  const down = (e: PointerEvent): void => {
    if (e.button) return;
    e.preventDefault();
    const { scrollHeight: total, clientHeight: shown } = view;
    if (e.target === thumb) {
      held = { y0: e.clientY, top0: view.scrollTop };
      bar.setPointerCapture(e.pointerId);
      root.toggleAttribute('data-dragging', true);
      thumb.setAttribute('data-glass-dragging', '');
      return;
    }
    // A press on the track pages towards it.
    const r = thumb.getBoundingClientRect();
    const way = e.clientY < r.top ? -1 : 1;
    view.scrollBy({ top: way * shown * 0.9, behavior: 'smooth' });
    void total;
  };
  const move = (e: PointerEvent): void => {
    if (!held) return;
    const { scrollHeight: total, clientHeight: shown } = view;
    const room = bar.clientHeight - thumb.offsetHeight;
    view.scrollTop = held.top0 + ((e.clientY - held.y0) * (total - shown)) / Math.max(1, room);
  };
  // A view focused by a click or a tap shows no focus ring, even when keys then scroll it (browsers
  // count a key press as keyboard use); one reached with Tab does. The last input before the focus decides.
  let pointer = false;
  const pressed = (): void => {
    pointer = true;
  };
  const typed = (): void => {
    pointer = false;
  };
  const focused = (): void => {
    view.toggleAttribute('data-pointer-focus', pointer);
  };
  const blurred = (): void => view.removeAttribute('data-pointer-focus');
  const up = (): void => {
    held = null;
    root.removeAttribute('data-dragging');
    thumb.removeAttribute('data-glass-dragging');
  };

  view.addEventListener('scroll', later, { passive: true });
  document.addEventListener('pointerdown', pressed, true);
  document.addEventListener('keydown', typed, true);
  view.addEventListener('focus', focused);
  view.addEventListener('blur', blurred);
  bar.addEventListener('pointerdown', down);
  bar.addEventListener('pointermove', move);
  bar.addEventListener('pointerup', up);
  bar.addEventListener('pointercancel', up);
  const ro = new ResizeObserver(later);
  ro.observe(view);
  ro.observe(bar);
  for (const child of view.children) ro.observe(child);
  const mo = new MutationObserver(() => {
    for (const child of view.children) ro.observe(child);
    later();
  });
  mo.observe(view, { childList: true, subtree: true });
  sync();
  return () => {
    cancelAnimationFrame(frame);
    view.removeEventListener('scroll', later);
    document.removeEventListener('pointerdown', pressed, true);
    document.removeEventListener('keydown', typed, true);
    view.removeEventListener('focus', focused);
    view.removeEventListener('blur', blurred);
    bar.removeEventListener('pointerdown', down);
    bar.removeEventListener('pointermove', move);
    bar.removeEventListener('pointerup', up);
    bar.removeEventListener('pointercancel', up);
    ro.disconnect();
    mo.disconnect();
  };
}
