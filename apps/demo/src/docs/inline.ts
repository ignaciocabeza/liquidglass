// Docs text marks code with backticks (`href`, `lg-change`). These turn it into <code> for the page.

const esc = (s: string): string => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** The text as HTML: escaped, with `code` in <code>. For Astro's set:html. */
export const inlineHtml = (text: string): string => esc(text).replace(/`([^`]+)`/g, '<code>$1</code>');

/** The text split into plain parts and code parts, for React. */
export const inlineParts = (text: string): { code: boolean; text: string }[] =>
  text.split(/(`[^`]+`)/).filter(Boolean).map((part) => (part.startsWith('`') && part.endsWith('`') ? { code: true, text: part.slice(1, -1) } : { code: false, text: part }));
