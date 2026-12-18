// Reads the package's CHANGELOG.md (Keep a Changelog format) so the docs page and npm show the same thing.
import { DOCS } from './catalog.ts';

export interface Release {
  version: string;
  /** The release date, or null while it is unreleased. */
  date: string | null;
  intro: string[];
  sections: { title: string; items: string[] }[];
}

const escape = (s: string): string => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const slugOf = new Map(DOCS.flatMap((d) => [[d.name, d.slug], ...(d.also ?? []).map((a): [string, string] => [a, d.slug])]));

/** Inline markdown: code (linked to its page when it is a component), bold and links. */
function inline(text: string, base: string): string {
  return escape(text)
    .replace(/`([^`]+)`/g, (_, code: string) => {
      const slug = slugOf.get(code);
      return slug ? `<a class="change-name" href="${base}components/${slug}/">${code}</a>` : `<code>${code}</code>`;
    })
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2">$1</a>');
}

export function releases(md: string, base: string): Release[] {
  const out: Release[] = [];
  let release: Release | null = null;
  let section: Release['sections'][number] | null = null;
  for (const line of md.split('\n')) {
    const version = line.match(/^## \[?([^\]\s]+)\]?(?: - (.+))?$/);
    if (version) {
      const date = version[2]?.trim() ?? null;
      release = { version: version[1] as string, date: date && !/unreleased/i.test(date) ? date : null, intro: [], sections: [] };
      section = null;
      out.push(release);
      continue;
    }
    if (!release) continue;
    const heading = line.match(/^### (.+)$/);
    if (heading) {
      section = { title: heading[1] as string, items: [] };
      release.sections.push(section);
    } else if (line.startsWith('- ') && section) section.items.push(inline(line.slice(2), base));
    else if (line.startsWith('  ') && section?.items.length) section.items[section.items.length - 1] += ` ${inline(line.trim(), base)}`;
    else if (line.trim() && !section) release.intro.push(inline(line.trim(), base));
  }
  return out;
}
