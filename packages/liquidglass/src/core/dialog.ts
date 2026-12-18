// Liquid windows: a dialog pours out of the button that opened it (see
// pour.ts) and drains back into it when it closes.
import { drain, pour, settle } from './pour.ts';

const from = new WeakMap<HTMLDialogElement, Element>();
const closing = new WeakSet<HTMLDialogElement>();

/** Opens a dialog as a modal, pouring it out of `source` (default: what has focus). */
export function openDialog(d: HTMLDialogElement, source: Element | null = document.activeElement): void {
  if (d.open && !closing.has(d)) return;
  closing.delete(d);
  settle(d);
  if (source && source !== document.body && !d.contains(source)) from.set(d, source);
  if (!d.open) d.showModal();
  pour(d, from.get(d));
  try {
    d.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 260, pseudoElement: '::backdrop' });
  } catch {
    // Older browsers cannot animate the backdrop; it simply appears.
  }
}

/** Closes a dialog, draining it back into the button that opened it. */
export function closeDialog(d: HTMLDialogElement): Promise<void> {
  if (!d.open || closing.has(d)) return Promise.resolve();
  closing.add(d);
  const source = from.get(d);
  try {
    d.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 300, fill: 'forwards', pseudoElement: '::backdrop' });
  } catch {
    // See openDialog.
  }
  return drain(d, source).then((done) => {
    if (!done || !closing.has(d)) return;
    closing.delete(d);
    d.close();
    settle(d);
    if (source instanceof HTMLElement && source.isConnected) source.focus({ preventScroll: true });
  });
}

/** Escape and a press on the backdrop close the dialog the liquid way. Returns a function that unwires it. */
export function wireDialog(d: HTMLDialogElement, onClose?: () => void): () => void {
  const shut = (): void => {
    if (onClose) onClose();
    else void closeDialog(d);
  };
  const cancel = (e: Event): void => {
    e.preventDefault();
    shut();
  };
  const backdrop = (e: MouseEvent): void => {
    if (e.target !== d) return;
    const r = d.getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) shut();
  };
  d.addEventListener('cancel', cancel);
  d.addEventListener('click', backdrop);
  return () => {
    d.removeEventListener('cancel', cancel);
    d.removeEventListener('click', backdrop);
  };
}
