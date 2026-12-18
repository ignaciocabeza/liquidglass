// An on/off switch. At rest its knob is a solid pill; while you press or drag it, it lifts into glass
// (as Apple's do) and you can slide it across. The track is painted on the glass's ground, so the
// glass knob bends it. It is a real button with role="switch": click, Space and Enter toggle it.
//
// Markup (the Astro and React components write it):
//   <button type="button" role="switch" aria-checked="false" class="lg-switch" data-lg="switch">
//     <span class="lg-switch-track" data-glass-paint></span>
//     <span class="lg-switch-glass" data-glass="" data-glass-still data-glass-magnify data-glass-hidden="keep"></span>
//     <span class="lg-switch-knob"></span>
//   </button>
// Fires lg-change { checked } (bubbling). With data-lg-controlled the page sets the state itself
// (setSwitch), as React does.

const clamp = (v: number, lo: number, hi: number): number => Math.min(hi, Math.max(lo, v));
const isOn = (el: HTMLElement): boolean => el.getAttribute('aria-checked') === 'true';

/** Sets a switch on or off: its state, its knob and its painted track's colour. */
export function setSwitch(el: HTMLElement, on: boolean): void {
  el.setAttribute('aria-checked', String(on));
  el.style.setProperty('--lg-on', on ? '1' : '0');
  const track = el.querySelector<HTMLElement>('.lg-switch-track');
  if (!track) return;
  const css = getComputedStyle(el);
  const colour = css.getPropertyValue(on ? '--lg-accent' : '--lg-switch-off').trim();
  if (colour && track.getAttribute('data-glass-color') !== colour) track.setAttribute('data-glass-color', colour);
}

/** Wires a .lg-switch. Returns a function that unwires it. */
export function switchControl(el: HTMLElement): () => void {
  const glass = el.querySelector<HTMLElement>('.lg-switch-glass');
  const knob = el.querySelector<HTMLElement>('.lg-switch-knob');
  let drag: { x0: number; from: number; moved: boolean } | null = null;
  let skipClick = false;
  let timer = 0;
  const lift = (): void => {
    clearTimeout(timer);
    el.setAttribute('data-active', '');
    glass?.removeAttribute('data-glass-hidden');
  };
  const settle = (wait: number): void => {
    clearTimeout(timer);
    timer = window.setTimeout(() => {
      el.removeAttribute('data-active');
      glass?.setAttribute('data-glass-hidden', 'keep');
    }, wait);
  };
  const choose = (on: boolean): void => {
    if (on !== isOn(el)) {
      const go = el.dispatchEvent(new CustomEvent('lg-change', { bubbles: true, cancelable: true, detail: { checked: on } }));
      if (go && !el.hasAttribute('data-lg-controlled')) {
        setSwitch(el, on);
        return;
      }
      if (go) {
        // The page sets the state (React renders it a moment later): show the choice now, then
        // follow whatever the state turned out to be.
        el.style.setProperty('--lg-on', on ? '1' : '0');
        requestAnimationFrame(() => requestAnimationFrame(() => setSwitch(el, isOn(el))));
        return;
      }
    }
    // Unchanged, or the page decides: the knob goes back to the state as it stands.
    setSwitch(el, isOn(el));
  };
  /** How far the knob travels from off to on, in pixels. */
  const travel = (): number => {
    const inset = Number.parseFloat(getComputedStyle(el).getPropertyValue('--lg-switch-inset')) || 3;
    return Math.max(1, el.clientWidth - (knob?.offsetWidth ?? 0) - 2 * inset);
  };

  const down = (e: PointerEvent): void => {
    if (e.button || el.hasAttribute('disabled')) return;
    lift();
    drag = { x0: e.clientX, from: isOn(el) ? 1 : 0, moved: false };
    el.setPointerCapture(e.pointerId);
  };
  const move = (e: PointerEvent): void => {
    if (!drag) return;
    const dx = e.clientX - drag.x0;
    if (Math.abs(dx) > 3) drag.moved = true;
    if (!drag.moved) return;
    el.setAttribute('data-dragging', '');
    el.style.setProperty('--lg-on', clamp(drag.from + dx / travel(), 0, 1).toFixed(3));
  };
  const up = (): void => {
    if (!drag) return;
    if (drag.moved) {
      skipClick = true;
      choose(Number.parseFloat(el.style.getPropertyValue('--lg-on') || '0') > 0.5);
    }
    el.removeAttribute('data-dragging');
    drag = null;
    settle(160);
  };
  const click = (e: MouseEvent): void => {
    if (skipClick) {
      skipClick = false;
      e.preventDefault();
      return;
    }
    choose(!isOn(el));
    // From the keyboard, the knob turns to glass for a moment too.
    if (e.detail === 0) {
      lift();
      settle(450);
    }
  };
  el.addEventListener('pointerdown', down);
  el.addEventListener('pointermove', move);
  el.addEventListener('pointerup', up);
  el.addEventListener('pointercancel', up);
  el.addEventListener('click', click);
  setSwitch(el, isOn(el));
  return () => {
    clearTimeout(timer);
    el.removeEventListener('pointerdown', down);
    el.removeEventListener('pointermove', move);
    el.removeEventListener('pointerup', up);
    el.removeEventListener('pointercancel', up);
    el.removeEventListener('click', click);
  };
}
