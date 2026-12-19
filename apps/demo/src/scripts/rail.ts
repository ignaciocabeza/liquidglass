// "On this page": the rail beside the docs panel lists the page's h2 headings
// and marks the one being read as the panel scrolls.
const rail = document.querySelector<HTMLElement>('.rail');
const list = rail?.querySelector('.rail-list');
const scroller = document.querySelector<HTMLElement>('.page-scroll');
const slug = (s: string): string =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

if (rail && list && scroller) {
  const heads = [...scroller.querySelectorAll<HTMLHeadingElement>('h2')].filter((h) => h.textContent?.trim());
  // One heading is no table of contents.
  if (heads.length > 1) {
    const links = heads.map((h) => {
      h.id ||= slug(h.textContent ?? '');
      const li = document.createElement('li');
      const a = document.createElement('a');
      a.href = `#${h.id}`;
      a.textContent = h.textContent;
      li.append(a);
      list.append(li);
      return a;
    });
    // The current heading is the last one above a line a third of the way down the panel (or the
    // window, where the page scrolls as a whole on a phone).
    const mark = (): void => {
      const inPanel = scroller.scrollHeight > scroller.clientHeight;
      const top = inPanel ? scroller.getBoundingClientRect().top : 0;
      const line = top + (inPanel ? scroller.clientHeight : innerHeight) / 3;
      let at = 0;
      heads.forEach((h, i) => {
        if (h.getBoundingClientRect().top <= line) at = i;
      });
      // At the very end the last section is current, however short it is.
      if (inPanel && scroller.scrollTop + scroller.clientHeight >= scroller.scrollHeight - 4) at = heads.length - 1;
      links.forEach((a, i) => (i === at ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')));
    };
    let frame = 0;
    const soon = (): void => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(mark);
    };
    scroller.addEventListener('scroll', soon, { passive: true });
    addEventListener('scroll', soon, { passive: true });
    addEventListener('resize', soon);
    mark();
  }
}
