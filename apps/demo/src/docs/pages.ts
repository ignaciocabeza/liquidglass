// Every place in the docs, for the sidebar and the ⌘K menu.
import { DOCS } from './catalog.ts';

export interface Place {
  label: string;
  href: string;
  /** Where it belongs, shown beside it in the ⌘K menu. */
  group: string;
  /** More words it is found by. */
  search: string;
}

export const guides = (base: string): Place[] => [
  { href: base, label: 'Overview', group: 'Guide', search: 'overview introduction install' },
  { href: `${base}start/`, label: 'Getting started', group: 'Guide', search: 'getting started install react astro html attributes events usage' },
  { href: `${base}guidelines/`, label: 'Guidelines', group: 'Guide', search: 'guidelines apple liquid glass best practices do avoid tint clear regular content controls navigation glass on glass corners concentric rest' },
  { href: `${base}theming/`, label: 'Theming and tokens', group: 'Guide', search: 'theming tones colours colors tokens foundations css variables radius height font' },
  { href: `${base}ai/`, label: 'Using with AI agents', group: 'Guide', search: 'ai agents llm llms.txt markdown claude cursor chatgpt copilot agents.md rules' },
  { href: `${base}changelog/`, label: 'Changelog', group: 'Guide', search: 'changelog versions releases what is new added' },
];

export const examples = (base: string): Place[] => [
  { href: `${base}examples/video-editor/`, label: 'Video editor', group: 'Example', search: 'example react video editor clips timeline' },
  { href: `${base}examples/music-player/`, label: 'Music player', group: 'Example', search: 'example astro music player queue volume' },
  { href: `${base}examples/photo-editor/`, label: 'Photo editor', group: 'Example', search: 'example astro photo editor crop lens sticker' },
  { href: `${base}examples/control-center/`, label: 'Control center', group: 'Example', search: 'example react control center settings switches' },
];

export const components = (base: string): Place[] =>
  DOCS.map((d) => ({
    href: `${base}components/${d.slug}/`,
    label: d.name,
    group: d.group,
    search: `${(d.also ?? []).join(' ')} ${d.summary} ${d.props.map((p) => p.name).join(' ')}`.toLowerCase(),
  }));
