// The icons from the video editor: 24×24, round caps, drawn with currentColor.

export interface IconDef {
  /** SVG markup inside a 24×24 viewBox. */
  body: string;
  /** Filled shapes instead of strokes. */
  solid?: boolean;
  /** Stroke width; default 2. */
  stroke?: number;
}

const SPEAKER = '<path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z"/>';
const FILM = '<path d="M4 5h16v14H4zM8 5v14M16 5v14M4 9.7h4M4 14.3h4M16 9.7h4M16 14.3h4"/>';
const NOTE = '<path d="M9 18V6l10-2v12"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="16.5" cy="16" r="2.5"/>';
const PICTURE = '<rect x="3" y="4" width="18" height="16" rx="3"/><path d="M4 17l5-5 4 4 3-3 4 4"/>';

export const ICONS = {
  add: { body: '<path d="M12 5v14M5 12h14"/>', stroke: 2.4 },
  cut: { body: '<circle cx="6" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><path d="M8.5 7.8L20 17M8.5 16.2L20 7"/>' },
  sound: { body: `${SPEAKER}<path d="M16 9a4.2 4.2 0 0 1 0 6M18.6 6.2a8.2 8.2 0 0 1 0 11.6"/>` },
  silent: { body: `${SPEAKER}<path d="M16 9.5l5 5M21 9.5l-5 5"/>` },
  volume: { body: `${SPEAKER}<path d="M16 9a4.2 4.2 0 0 1 0 6"/>` },
  earlier: { body: '<path d="M19 12H5M11 6l-6 6 6 6"/>' },
  later: { body: '<path d="M5 12h14M13 6l6 6-6 6"/>' },
  trash: { body: '<path d="M4 7h16M9 7V4h6v3M6.5 7l1 13h9l1-13"/>' },
  play: { body: '<path d="M7 4l13 8-13 8z"/>', solid: true },
  pause: { body: '<path d="M6 4h4v16H6zM14 4h4v16h-4z"/>', solid: true },
  undo: { body: '<path d="M8 5L4 9l4 4"/><path d="M4 9h10a6 6 0 0 1 0 12h-3"/>' },
  film: { body: FILM, stroke: 1.8 },
  text: { body: '<path d="M5 7V5h14v2M12 5v14M9 19h6"/>' },
  picture: { body: PICTURE },
  music: { body: NOTE },
  tick: { body: '<path d="M5 12.5l4.5 4.5L19 7.5"/>', stroke: 2.4 },
  down: { body: '<path d="M6 9l6 6 6-6"/>' },
  resize: { body: '<path d="M9 5H5v4M5 5l14 14M15 19h4v-4"/>' },
  plate: { body: '<rect x="3" y="5" width="18" height="14" rx="4"/><path d="M8 15l4-7 4 7M9.5 12.8h5"/>' },
  more: { body: '<path d="M5 12h.01M12 12h.01M19 12h.01"/>', stroke: 3.2 },
  home: { body: '<path d="M3.5 11.5L12 4l8.5 7.5M6 9.8V20h12V9.8"/>', stroke: 1.9 },
  mirror: { body: '<path d="M12 3v18" stroke-dasharray="2 2.6"/><path d="M9 7L3.5 17H9zM15 7l5.5 10H15z"/>', stroke: 1.8 },
  shapes: { body: '<circle cx="8" cy="8" r="4.5"/><rect x="12" y="12" width="9" height="9" rx="2.5"/>', stroke: 1.8 },
  layer: {
    body: '<rect x="8" y="3" width="12" height="12" rx="3"/><path d="M16 18.5a2.5 2.5 0 0 1-2.5 2.5h-7A2.5 2.5 0 0 1 4 18.5v-7A2.5 2.5 0 0 1 6.5 9"/>',
    stroke: 1.8,
  },
  move: { body: '<path d="M12 3v18M3 12h18M9 6l3-3 3 3M9 18l3 3 3-3M6 9l-3 3 3 3M18 9l3 3-3 3"/>', stroke: 1.9 },
  zoom: { body: '<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5M11 8.5v5M8.5 11h5"/>' },
  record: { body: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4" fill="currentColor" stroke="none"/>' },
  camera: { body: '<rect x="3" y="7" width="12.5" height="10" rx="2.5"/><path d="M15.5 10.8l5-2.8v8l-5-2.8z"/>' },
  mic: { body: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21"/>' },
  overlay: { body: '<rect x="3" y="5" width="18" height="14" rx="3"/><rect x="11.5" y="11" width="7" height="5.5" rx="1.5" fill="currentColor"/>' },
  heart: { body: '<path d="M12 20s-7.5-4.6-7.5-10A4.3 4.3 0 0 1 12 7.4 4.3 4.3 0 0 1 19.5 10c0 5.4-7.5 10-7.5 10z"/>' },
  next: { body: '<path d="M5 5l10 7-10 7zM18 5v14"/>', solid: false },
  prev: { body: '<path d="M19 5L9 12l10 7zM6 5v14"/>', solid: false },
  shuffle: { body: '<path d="M4 7h3.5c4 0 5 10 9 10H20M17 14l3 3-3 3M4 17h3.5c1.4 0 2.4-1.2 3.3-2.8M13.2 9.8C14.1 8.2 15.1 7 16.5 7H20M17 4l3 3-3 3"/>' },
  repeat: { body: '<path d="M5 11V9a3 3 0 0 1 3-3h11M16 3l3 3-3 3M19 13v2a3 3 0 0 1-3 3H5M8 21l-3-3 3-3"/>' },
  sun: { body: '<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4"/>' },
  moon: { body: '<path d="M19.5 14.5A8 8 0 0 1 9.5 4.5a8 8 0 1 0 10 10z"/>' },
  wifi: { body: '<path d="M3 9a13 13 0 0 1 18 0M6 12.5a8.5 8.5 0 0 1 12 0M9 16a4 4 0 0 1 6 0"/><circle cx="12" cy="19" r="1" fill="currentColor"/>' },
  bell: { body: '<path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15zM10 20.5a2 2 0 0 0 4 0"/>' },
  search: { body: '<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/>' },
  share: { body: '<path d="M12 15V3.5M7.5 8L12 3.5 16.5 8M5 12.5V19a1.5 1.5 0 0 0 1.5 1.5h11A1.5 1.5 0 0 0 19 19v-6.5"/>' },
  crop: { body: '<path d="M6 2.5V17a1 1 0 0 0 1 1h14.5M2.5 6H17a1 1 0 0 1 1 1v14.5"/>' },
  sliders: { body: '<path d="M4 7h10M18 7h2M4 17h4M12 17h8"/><circle cx="16" cy="7" r="2"/><circle cx="10" cy="17" r="2"/>' },
} satisfies Record<string, IconDef>;

export type IconName = keyof typeof ICONS;

/** An icon as an SVG string, for templates that take HTML (Astro's set:html, innerHTML). `attrs` is raw HTML: escape any value in it. */
export function iconSvg(name: IconName, size = 22, attrs = ''): string {
  const def: IconDef = ICONS[name];
  size = Number(size) || 22;
  const paint = def.solid
    ? 'fill="currentColor"'
    : `fill="none" stroke="currentColor" stroke-width="${def.stroke ?? 2}" stroke-linecap="round" stroke-linejoin="round"`;
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" ${paint} aria-hidden="true" focusable="false" ${attrs}>${def.body}</svg>`;
}
