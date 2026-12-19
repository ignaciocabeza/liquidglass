// A docs page as Markdown, for people pasting it into an AI chat (the Copy as Markdown button) and for
// AI agents (the .md files, llms.txt and the docs shipped in the package, written by scripts/agent-docs.mjs
// with this same function). It reads the page as it is rendered, so the Markdown always matches it.

/** What is left out: interactive demos, controls, navigation, and anything marked data-md-skip. */
const SKIP = '[data-md-skip], [hidden]:not([data-for]), [aria-hidden="true"], script, style, svg, canvas, button, input, select, nav, .stage, .pg-card, .pg-toolbar, .crumbs, .page-copy, .code-tabs, .visually-hidden';

const clean = (s: string): string => s.replace(/\s+/g, ' ');

/** Inline content: text with `code`, **strong**, *em* and [links](absolute urls). */
function inline(node: Node): string {
  let out = '';
  for (const n of node.childNodes) {
    if (n.nodeType === Node.TEXT_NODE) {
      out += clean(n.textContent ?? '');
      continue;
    }
    if (!(n instanceof HTMLElement) || n.matches(SKIP)) continue;
    const tag = n.tagName.toLowerCase();
    const text = inline(n);
    let piece: string;
    if (tag === 'code' || tag === 'kbd') piece = `\`${n.textContent?.trim() ?? ''}\``;
    else if (tag === 'strong' || tag === 'b') piece = text.trim() ? `**${text.trim()}**` : '';
    else if (tag === 'em' || tag === 'i') piece = text.trim() ? `*${text.trim()}*` : '';
    else if (tag === 'a') {
      const href = (n as HTMLAnchorElement).href;
      piece = href && !href.startsWith('javascript:') ? `[${text.trim()}](${href})` : text;
    } else if (tag === 'br') piece = '\n';
    else piece = text;
    // Parts laid out apart on the page (a default under a type, the cells of a token row) stay apart.
    const apart = !['inline', 'contents'].includes(getComputedStyle(n).display);
    out += apart ? ` ${piece} ` : piece;
  }
  return out.replace(/ {2,}/g, ' ');
}

function table(t: HTMLTableElement): string {
  const rows = [...t.rows].map((r) => [...r.cells].map((c) => inline(c).trim().replace(/\|/g, '\\|') || ' '));
  if (!rows.length) return '';
  const [head, ...body] = rows;
  return [`| ${head?.join(' | ')} |`, `| ${head?.map(() => '---').join(' | ')} |`, ...body.map((r) => `| ${r.join(' | ')} |`)].join('\n');
}

const fence = (code: string, lang: string): string => `\`\`\`${lang}\n${code.replace(/\n+$/, '')}\n\`\`\``;
const LANG: Record<string, string> = { react: 'tsx', astro: 'astro', html: 'html', npm: 'bash', pnpm: 'bash', yarn: 'bash', bun: 'bash' };
const NAME: Record<string, string> = { react: 'React', astro: 'Astro', html: 'Plain HTML', npm: 'npm', pnpm: 'pnpm', yarn: 'yarn', bun: 'bun' };

/** Block content, as Markdown blocks. */
function blocks(node: Element): string[] {
  const out: string[] = [];
  for (const n of node.children) {
    if (!(n instanceof HTMLElement) || n.matches(SKIP)) continue;
    const tag = n.tagName.toLowerCase();
    // The playground's code, for every framework (the page shows one at a time).
    if (n.dataset.mdReact || n.dataset.mdAstro) {
      if (n.dataset.mdReact) out.push(`React:\n\n${fence(n.dataset.mdReact, 'tsx')}`);
      if (n.dataset.mdAstro) out.push(`Astro:\n\n${fence(n.dataset.mdAstro, 'astro')}`);
      continue;
    }
    // Tabs of code (package managers, frameworks): every tab, each under its name.
    if (n.classList.contains('code-switch')) {
      for (const pane of n.querySelectorAll<HTMLElement>(':scope > [data-for]')) {
        const key = pane.dataset.for ?? '';
        const pre = pane.querySelector('pre');
        if (pre) out.push(`${NAME[key] ?? key}:\n\n${fence(pre.textContent ?? '', LANG[key] ?? '')}`);
        else out.push(inline(pane).trim());
      }
      continue;
    }
    // A figure is a live example: only its caption is text.
    if (tag === 'figure') {
      const caption = n.querySelector('figcaption');
      if (caption) out.push(...blocks(caption).length ? blocks(caption) : [inline(caption).trim()]);
      continue;
    }
    if (/^h[1-4]$/.test(tag)) out.push(`${'#'.repeat(Number(tag[1]))} ${inline(n).trim()}`);
    else if (tag === 'p' || tag === 'figcaption') {
      const t = inline(n).trim();
      if (t) out.push(t);
    } else if (tag === 'pre') out.push(fence(n.textContent ?? '', n.dataset.language ?? n.querySelector('code')?.className.match(/language-(\w+)/)?.[1] ?? ''));
    else if (tag === 'ul' || tag === 'ol') {
      const items = [...n.children].filter((li) => li instanceof HTMLElement && !li.matches(SKIP)).map((li, i) => `${tag === 'ol' ? `${i + 1}.` : '-'} ${inline(li).trim()}`);
      if (items.length) out.push(items.join('\n'));
    } else if (tag === 'table') out.push(table(n as HTMLTableElement));
    else if (tag === 'code') out.push(fence(n.textContent ?? '', ''));
    else out.push(...blocks(n));
  }
  return out.filter(Boolean);
}

/** The page's content as Markdown, with where it comes from at the end. */
export function pageMarkdown(root: Element, url = location.href): string {
  return `${blocks(root).join('\n\n')}\n\n---\n\nFrom the liquidglass docs: ${url}\n`;
}
