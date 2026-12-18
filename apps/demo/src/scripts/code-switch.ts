// Code with tabs (package manager, framework): the tabs show the matching
// [data-for] pieces and the choice is remembered (the framework is shared with
// the playgrounds' Use tab).
for (const box of document.querySelectorAll<HTMLElement>('.code-switch')) {
  const key = box.dataset.pick ?? '';
  const show = (value: string): void => {
    for (const piece of box.querySelectorAll<HTMLElement>('[data-for]')) piece.hidden = piece.dataset.for !== value;
  };
  box.addEventListener('lg-change', (e) => {
    const value = (e as CustomEvent<{ value: string }>).detail.value;
    show(value);
    try {
      localStorage.setItem(key, value);
    } catch {
      // Private mode: the choice lasts for this page.
    }
  });
  let saved: string | null = null;
  try {
    saved = localStorage.getItem(key);
  } catch {
    // Private mode: start from the default.
  }
  // Choosing the saved tab moves its glass and shows its code.
  const tab = saved ? box.querySelector<HTMLElement>(`.lg-segmented [data-value="${CSS.escape(saved)}"]`) : null;
  if (tab && tab.getAttribute('aria-checked') !== 'true') tab.click();
}
