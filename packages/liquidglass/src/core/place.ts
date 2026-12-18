// Menus that open where there is room: under their button when it fits, above it
// when it doesn't and there is more room there; nudged in from the side they
// would cross. "Room" is what the glass surface can show: the surface clipped to
// the window, since the glass is only drawn inside its surface.

export type Side = 'top' | 'bottom';

/** Which way a menu `height` tall should open, given the room above and below. */
export function chooseSide(height: number, above: number, below: number): Side {
  if (height <= below) return 'bottom';
  return above > below ? 'top' : 'bottom';
}

const GAP = 10;

/**
 * Places an open menu (`.lg-panel`, `.lg-list`) beside its positioned parent:
 * sets data-placed="top|bottom" and data-placed-x="end" when it would cross
 * the right edge. A menu with data-side="top" or "bottom" stays where it says.
 */
export function placeMenu(menu: HTMLElement): void {
  const anchor = menu.offsetParent as HTMLElement | null;
  if (!anchor) return;
  const a = anchor.getBoundingClientRect();
  const surface = menu.closest<HTMLElement>('.lg-surface')?.getBoundingClientRect();
  const top = Math.max(0, surface?.top ?? 0);
  const bottom = Math.min(window.innerHeight, surface?.bottom ?? window.innerHeight);
  const right = Math.min(window.innerWidth, surface?.right ?? window.innerWidth);
  const left = Math.max(0, surface?.left ?? 0);
  const side = menu.dataset.side;
  const placed = side === 'top' || side === 'bottom' ? side : chooseSide(menu.offsetHeight, a.top - top - GAP, bottom - a.bottom - GAP);
  menu.dataset.placed = placed;
  // Menus line up with the start of their parent by default (.lg-list) or the end (.lg-panel).
  const fromEnd = menu.dataset.align !== 'start' && menu.classList.contains('lg-panel');
  const width = menu.offsetWidth;
  if (fromEnd) {
    if (a.right - width < left && a.left + width <= right) menu.dataset.placedX = 'start';
    else delete menu.dataset.placedX;
  } else if (a.left + width > right && a.right - width >= left) menu.dataset.placedX = 'end';
  else delete menu.dataset.placedX;
}
