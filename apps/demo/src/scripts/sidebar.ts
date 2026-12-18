// The docs sidebar is a SideNav (the library wires its glass). On a phone a
// button folds the list away.
const browse = document.getElementById('side-browse');
const side = browse?.closest('.side') as HTMLElement | null;
browse?.addEventListener('click', () => {
  const open = !side?.classList.contains('is-open');
  side?.classList.toggle('is-open', open);
  browse.setAttribute('aria-expanded', String(open));
});
