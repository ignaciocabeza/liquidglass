// What the components do when used, for pages without a UI framework (Astro,
// plain HTML). The React components keep their own state and call the same
// helpers, so both look and move the same. Everything is delegated from one
// listener per root, so content added later works too.
//
//   data-lg="toggle"      flips aria-pressed                          → lg-change {pressed}
//   data-lg="confirm"     two taps: asks, then confirms                → lg-confirm
//   data-lg="expand"      a group that opens: [data-lg-trigger] toggles, [data-lg-item] shows when open,
//                         [data-lg-closed] shows when closed, [data-lg-close] closes → lg-toggle {open}
//   data-lg="segmented"   one of several; the glass thumb slides there → lg-change {value}
//   data-lg="slider"      a range input with a glass knob             → input / change
//   data-lg="progress"    a button that fills while work runs (drive it with setProgress)
//   data-lg="dropzone"    floods blue while files are held over it    → lg-files {files}
//   data-lg-radio         one of its siblings: sets aria-checked here, clears it there → lg-change {value}
//   data-lg-dialog="id"   opens <dialog id> as a modal; [data-lg-dialog-close] closes it
//   data-lg-dismiss       hides its closest .lg-notice

import { closeDialog, openDialog } from './dialog.ts';
import { placeMenu } from './place.ts';

export type State = string;

/** Shows the children whose data-lg-when matches `state`, and hides the rest. */
export function setState(el: HTMLElement, state: State): void {
  el.dataset.state = state;
  for (const child of el.querySelectorAll<HTMLElement>('[data-lg-when]')) {
    const on = child.dataset.lgWhen?.split(/\s+/).includes(state) ?? false;
    child.toggleAttribute('data-on', on);
  }
}

const emit = (el: Element, name: string, detail: unknown): boolean =>
  el.dispatchEvent(new CustomEvent(name, { detail, bubbles: true, cancelable: true }));

// ---------- confirm: the delete that asks first ----------

const timers = new WeakMap<HTMLElement, ReturnType<typeof setTimeout>>();
/** Puts a confirm button back to its first state. */
export function calmConfirm(el: HTMLElement): void {
  clearTimeout(timers.get(el));
  setState(el, 'calm');
  el.removeAttribute('data-glass-fill');
  const label = el.dataset.lgLabel;
  if (label === undefined) return;
  // An empty record means the button had no aria-label: its text names it again.
  if (label) el.setAttribute('aria-label', label);
  else el.removeAttribute('aria-label');
  delete el.dataset.lgLabel;
}
function confirmClick(el: HTMLElement): void {
  if (el.dataset.state === 'sure') {
    calmConfirm(el);
    emit(el, 'lg-confirm', null);
    return;
  }
  if (el.dataset.lgLabel === undefined) el.dataset.lgLabel = el.getAttribute('aria-label') ?? '';
  setState(el, 'sure');
  el.setAttribute('data-glass-fill', '1');
  el.setAttribute('aria-label', el.dataset.lgAsk ?? 'Press again to confirm');
  clearTimeout(timers.get(el));
  timers.set(
    el,
    setTimeout(() => calmConfirm(el), Number(el.dataset.lgWait ?? 3500)),
  );
}

// ---------- expand: menus that flow out of a button ----------

/** Opens or closes an expanding group: items appear, the trigger may give way. */
export function setOpen(group: HTMLElement, open: boolean): void {
  group.toggleAttribute('data-open', open);
  for (const el of group.querySelectorAll<HTMLElement>('[data-lg-item]')) {
    if (el.closest('[data-lg="expand"]') !== group) continue;
    el.toggleAttribute('data-glass-hidden', !open);
    el.toggleAttribute('inert', !open);
  }
  for (const el of group.querySelectorAll<HTMLElement>('[data-lg-closed]')) {
    if (el.closest('[data-lg="expand"]') !== group) continue;
    el.toggleAttribute('data-glass-hidden', open);
    el.toggleAttribute('inert', open);
  }
  for (const t of group.querySelectorAll<HTMLElement>('[data-lg-trigger]')) {
    if (t.closest('[data-lg="expand"]') === group) t.setAttribute('aria-expanded', String(open));
  }
  // A menu opens where there is room for it.
  if (open) for (const m of group.querySelectorAll<HTMLElement>(':scope > .lg-panel, :scope > .lg-list')) placeMenu(m);
}
function toggleOpen(group: HTMLElement, open: boolean, focus = true): void {
  if (group.hasAttribute('data-open') === open) return;
  setOpen(group, open);
  emit(group, 'lg-toggle', { open });
  if (!focus) return;
  const target = open
    ? group.querySelector<HTMLElement>('[data-lg-item] button:not([disabled]), button[data-lg-item], [data-lg-item] a, [data-lg-close]')
    : group.querySelector<HTMLElement>('[data-lg-trigger]:not([data-glass-hidden])');
  target?.focus({ preventScroll: true });
}

// ---------- segmented ----------

/** Moves a segmented control's glass thumb onto the chosen option. */
export function placeThumb(thumb: HTMLElement, option: HTMLElement | null): void {
  if (!option) {
    thumb.setAttribute('data-glass-hidden', 'keep');
    return;
  }
  thumb.removeAttribute('data-glass-hidden');
  const size = option.dataset.lgThumb?.split(/[\s,]+/).map(Number);
  const w = size?.[0] || option.offsetWidth;
  const h = size?.[1] || option.offsetHeight;
  thumb.style.left = `${option.offsetLeft + (option.offsetWidth - w) / 2}px`;
  thumb.style.top = `${option.offsetTop + (option.offsetHeight - h) / 2}px`;
  thumb.style.width = `${w}px`;
  thumb.style.height = `${h}px`;
}
function choose(group: HTMLElement, option: HTMLElement): void {
  const options = [...group.querySelectorAll<HTMLElement>('[data-value]')];
  for (const o of options) o.setAttribute('aria-checked', String(o === option));
  for (const o of options) o.tabIndex = o === option ? 0 : -1;
  const thumb = group.querySelector<HTMLElement>('.lg-thumb');
  if (thumb) placeThumb(thumb, option);
  emit(group, 'lg-change', { value: option.dataset.value });
}
function initSegmented(group: HTMLElement): void {
  const options = [...group.querySelectorAll<HTMLElement>('[data-value]')];
  const on = options.find((o) => o.getAttribute('aria-checked') === 'true') ?? null;
  for (const o of options) o.tabIndex = o === (on ?? options[0]) ? 0 : -1;
  const thumb = group.querySelector<HTMLElement>('.lg-thumb');
  if (thumb) placeThumb(thumb, on);
}

// ---------- slider ----------

/**
 * A slider's knob turns into glass while it is used, dragged or moved with the
 * keys, and back into a solid knob after (as Apple's do). Returns a function that unwires it.
 */
export function liveKnob(slider: HTMLElement): () => void {
  const input = slider.querySelector<HTMLInputElement>('input[type="range"]');
  const glass = slider.querySelector<HTMLElement>('.lg-slider-glass');
  if (!input || !glass) return () => {};
  let timer = 0;
  const on = (): void => {
    clearTimeout(timer);
    slider.setAttribute('data-active', '');
    glass.removeAttribute('data-glass-hidden');
  };
  const off = (wait = 0): void => {
    clearTimeout(timer);
    timer = window.setTimeout(() => {
      slider.removeAttribute('data-active');
      glass.setAttribute('data-glass-hidden', 'keep');
    }, wait);
  };
  const up = (): void => off(140);
  const down = (): void => {
    on();
    window.addEventListener('pointerup', up, { once: true });
    window.addEventListener('pointercancel', up, { once: true });
  };
  const key = (e: KeyboardEvent): void => {
    if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End', 'PageUp', 'PageDown'].includes(e.key)) return;
    on();
    off(700);
  };
  const blur = (): void => off();
  input.addEventListener('pointerdown', down);
  input.addEventListener('keydown', key);
  input.addEventListener('blur', blur);
  return () => {
    clearTimeout(timer);
    input.removeEventListener('pointerdown', down);
    input.removeEventListener('keydown', key);
    input.removeEventListener('blur', blur);
    window.removeEventListener('pointerup', up);
    window.removeEventListener('pointercancel', up);
  };
}

/** Puts the glass knob where the input stands. */
export function syncSlider(slider: HTMLElement): void {
  const input = slider.querySelector<HTMLInputElement>('input[type="range"]');
  if (!input) return;
  const min = Number(input.min || 0);
  const max = Number(input.max || 100);
  const at = max > min ? Math.min(1, Math.max(0, (Number(input.value) - min) / (max - min))) : 0;
  slider.style.setProperty('--lg-value', at.toFixed(4));
  const out = slider.querySelector<HTMLElement>('[data-lg-output]');
  if (out) out.textContent = `${input.value}${out.dataset.lgOutput ?? ''}`;
}

// ---------- progress ----------

/** Drives a progress button: a number from 0 to 1 while busy, 'done' when finished, null to rest. */
export function setProgress(el: HTMLElement, value: number | 'done' | null): void {
  if (value === null) {
    setState(el, 'idle');
    el.removeAttribute('data-glass-fill');
    el.removeAttribute('aria-busy');
    return;
  }
  if (value === 'done') {
    setState(el, 'done');
    el.setAttribute('data-glass-fill', '1');
    el.removeAttribute('aria-busy');
    return;
  }
  const v = Math.max(0.02, Math.min(1, value));
  setState(el, 'busy');
  el.setAttribute('aria-busy', 'true');
  el.setAttribute('data-glass-fill', v.toFixed(3));
  const pct = el.querySelector<HTMLElement>('.lg-percent');
  if (pct) {
    const text = `${Math.round(v * 100)}%`;
    pct.textContent = text;
    pct.dataset.text = text;
  }
}

// ---------- the wiring ----------

const carriesFiles = (e: DragEvent): boolean => e.dataTransfer?.types.includes('Files') ?? false;

let refit: ResizeObserver | null = null;
/** Puts behaviours under `root` in their first state: thumbs, knobs, open menus, labels. */
export function prepare(root: ParentNode = document): void {
  if (!refit && typeof ResizeObserver === 'function') {
    refit = new ResizeObserver((entries) => {
      for (const e of entries) initSegmented(e.target as HTMLElement);
    });
  }
  for (const g of root.querySelectorAll<HTMLElement>('[data-lg="segmented"]')) {
    initSegmented(g);
    refit?.observe(g);
  }
  for (const s of root.querySelectorAll<HTMLElement>('[data-lg="slider"]')) syncSlider(s);
  for (const g of root.querySelectorAll<HTMLElement>('[data-lg="expand"]')) setOpen(g, g.hasAttribute('data-open'));
  for (const b of root.querySelectorAll<HTMLElement>('[data-lg="confirm"]')) if (!b.dataset.state) setState(b, 'calm');
  for (const b of root.querySelectorAll<HTMLElement>('[data-lg="progress"]')) if (!b.dataset.state) setState(b, 'idle');
}

/** Wires every behaviour under `root`. Returns a function that unwires them. */
export function enhance(root: HTMLElement | Document = document): () => void {
  const scope = root instanceof Document ? root.documentElement : root;
  prepare(scope);

  const click = (e: Event): void => {
    const t = e.target as HTMLElement;
    const dialog = t.closest<HTMLElement>('[data-lg-dialog]');
    if (dialog) {
      const d = document.getElementById(dialog.dataset.lgDialog ?? '');
      if (d instanceof HTMLDialogElement) openDialog(d, dialog);
    }
    const shut = t.closest<HTMLElement>('[data-lg-dialog-close]')?.closest('dialog');
    if (shut) void closeDialog(shut);
    const dismiss = t.closest<HTMLElement>('[data-lg-dismiss]');
    if (dismiss) {
      const notice = dismiss.closest<HTMLElement>('.lg-notice');
      if (notice) {
        notice.hidden = true;
        emit(notice, 'lg-dismiss', null);
      }
    }

    const radio = t.closest<HTMLElement>('[data-lg-radio]');
    if (radio && radio.getAttribute('aria-disabled') !== 'true') {
      for (const r of radio.parentElement?.querySelectorAll<HTMLElement>(':scope > [data-lg-radio]') ?? []) {
        r.setAttribute('aria-checked', String(r === radio));
      }
      emit(radio, 'lg-change', { value: radio.dataset.value });
    }
    const el = t.closest<HTMLElement>('[data-lg]');
    if (!el || el.getAttribute('aria-disabled') === 'true') {
      closeOutside(t);
      return;
    }
    switch (el.dataset.lg) {
      case 'toggle': {
        const pressed = el.getAttribute('aria-pressed') !== 'true';
        el.setAttribute('aria-pressed', String(pressed));
        emit(el, 'lg-change', { pressed });
        break;
      }
      case 'confirm':
        confirmClick(el);
        break;
      case 'segmented': {
        const option = t.closest<HTMLElement>('[data-value]');
        if (option && option.getAttribute('aria-checked') !== 'true') choose(el, option);
        break;
      }
      case 'expand': {
        if (t.closest('[data-lg-trigger]')) toggleOpen(el, !el.hasAttribute('data-open'));
        else if (t.closest('[data-lg-close]')) toggleOpen(el, false);
        else if (el.hasAttribute('data-lg-autoclose') && t.closest('[data-lg-item] button, [data-lg-item] a, button[data-lg-item]')) {
          toggleOpen(el, false);
        }
        break;
      }
      case 'dropzone': {
        const input = el.querySelector<HTMLInputElement>('input[type="file"]');
        if (input && t !== input && !t.closest('label')) input.click();
        break;
      }
    }
    closeOutside(t);
  };
  /** An open menu closes when something else is pressed, if it asks to. */
  const closeOutside = (t: HTMLElement): void => {
    for (const g of scope.querySelectorAll<HTMLElement>('[data-lg="expand"][data-open][data-lg-autoclose]')) {
      if (!g.contains(t)) toggleOpen(g, false, false);
    }
  };
  const key = (e: KeyboardEvent): void => {
    const t = e.target as HTMLElement;
    if (e.key === 'Escape') {
      const open = t.closest<HTMLElement>('[data-lg="expand"][data-open]');
      if (open) {
        toggleOpen(open, false);
        e.preventDefault();
      }
      const sure = t.closest<HTMLElement>('[data-lg="confirm"][data-state="sure"]');
      if (sure) calmConfirm(sure);
    }
    const group = t.closest<HTMLElement>('[data-lg="segmented"]');
    if (group && ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key)) {
      const options = [...group.querySelectorAll<HTMLElement>('[data-value]')];
      const at = options.indexOf(t.closest('[data-value]') as HTMLElement);
      const step = e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 1;
      const next = options[(at + step + options.length) % options.length];
      if (next) {
        choose(group, next);
        next.focus();
        e.preventDefault();
      }
    }
  };
  const input = (e: Event): void => {
    const slider = (e.target as HTMLElement).closest<HTMLElement>('[data-lg="slider"]');
    if (slider) syncSlider(slider);
  };
  const files = (e: Event): void => {
    const input = e.target as HTMLInputElement;
    const zone = input.closest<HTMLElement>('[data-lg="dropzone"]');
    if (zone && input.type === 'file' && input.files?.length) emit(zone, 'lg-files', { files: [...input.files] });
  };
  const over = (e: DragEvent): void => {
    const zone = (e.target as HTMLElement).closest<HTMLElement>('[data-lg="dropzone"]');
    if (!zone || !carriesFiles(e)) return;
    e.preventDefault();
    zone.setAttribute('data-glass-flood', '1');
    zone.setAttribute('data-over', '');
  };
  const leave = (e: DragEvent): void => {
    const zone = (e.target as HTMLElement).closest<HTMLElement>('[data-lg="dropzone"]');
    if (!zone || zone.contains(e.relatedTarget as Node | null)) return;
    zone.removeAttribute('data-glass-flood');
    zone.removeAttribute('data-over');
  };
  const drop = (e: DragEvent): void => {
    const zone = (e.target as HTMLElement).closest<HTMLElement>('[data-lg="dropzone"]');
    if (!zone || !carriesFiles(e)) return;
    e.preventDefault();
    zone.removeAttribute('data-glass-flood');
    zone.removeAttribute('data-over');
    emit(zone, 'lg-files', { files: [...(e.dataTransfer?.files ?? [])] });
  };
  scope.addEventListener('click', click);
  scope.addEventListener('keydown', key);
  scope.addEventListener('input', input);
  scope.addEventListener('change', files);
  scope.addEventListener('dragover', over);
  scope.addEventListener('dragleave', leave);
  scope.addEventListener('drop', drop);
  return () => {
    scope.removeEventListener('click', click);
    scope.removeEventListener('keydown', key);
    scope.removeEventListener('input', input);
    scope.removeEventListener('change', files);
    scope.removeEventListener('dragover', over);
    scope.removeEventListener('dragleave', leave);
    scope.removeEventListener('drop', drop);
  };
}
