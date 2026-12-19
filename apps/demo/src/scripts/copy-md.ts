// The page as Markdown: the Copy as Markdown button, and window.lgPageMarkdown() for the script that
// writes the .md files, llms.txt and the package's docs (scripts/agent-docs.mjs).
import { pageMarkdown } from '../docs/markdown.ts';

const root = document.querySelector('.page-scroll');
const markdown = (): string => (root ? pageMarkdown(root, location.origin + location.pathname) : '');
(window as unknown as { lgPageMarkdown: () => string }).lgPageMarkdown = markdown;

const button = document.querySelector<HTMLElement>('[data-copy-md]');
const icons = button?.querySelectorAll<HTMLElement>('[data-copy-icon]') ?? [];
const NAME = 'Copy this page as Markdown';
let timer = 0;
/** The copy icon, or (for a moment after copying) a tick, and the button's name to match. */
const show = (done: boolean): void => {
  for (const icon of icons) icon.hidden = (icon.dataset.copyIcon === 'done') !== done;
  button?.setAttribute('aria-label', done ? 'Copied' : NAME);
  button?.setAttribute('title', done ? 'Copied' : NAME);
};
button?.addEventListener('click', () => {
  navigator.clipboard?.writeText(markdown()).catch(() => undefined);
  show(true);
  clearTimeout(timer);
  timer = window.setTimeout(() => show(false), 2000);
});
