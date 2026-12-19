// The icon set: 24×24, line style, round caps and joins, drawn with currentColor.
// Each icon has a group and plain-English tags, so `findIcons` can find it by what it means.

/** The groups icons are sorted into, in the order a page should show them. */
export const ICON_GROUPS = [
  'Actions',
  'Navigation',
  'Status',
  'Media',
  'Editing',
  'Text',
  'Files',
  'People and messages',
  'Time and place',
  'Devices',
  'Commerce',
  'Weather and light',
] as const;

export type IconGroup = (typeof ICON_GROUPS)[number];

export interface IconDef {
  /** SVG markup inside a 24×24 viewBox. */
  body: string;
  /** Filled shapes instead of strokes. */
  solid?: boolean;
  /** Stroke width; default 2. */
  stroke?: number;
  /** Where the icon sits in `ICON_GROUPS`. */
  group?: IconGroup;
  /** Lowercase words people search for: other names for it, and what it is used for. */
  tags?: readonly string[];
}

const SPEAKER = '<path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z"/>';
const FILM = '<path d="M4 5h16v14H4zM8 5v14M16 5v14M4 9.7h4M4 14.3h4M16 9.7h4M16 14.3h4"/>';
const NOTE = '<path d="M9 18V6l10-2v12"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="16.5" cy="16" r="2.5"/>';
const PICTURE = '<rect x="3" y="4" width="18" height="16" rx="3"/><path d="M4 17l5-5 4 4 3-3 4 4"/>';
const RING = '<circle cx="12" cy="12" r="8.5"/>';
/** A filled dot, for the point of an `i`, `?` or `!`. */
const dot = (x: number, y: number, r = 1.2): string => `<circle cx="${x}" cy="${y}" r="${r}" fill="currentColor" stroke="none"/>`;
const EYE = '<path d="M2.5 12c2-4 5.5-6.5 9.5-6.5s7.5 2.5 9.5 6.5c-2 4-5.5 6.5-9.5 6.5S4.5 16 2.5 12z"/>';
const FILE = '<path d="M13.5 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8.5zM13.5 3v5.5H19"/>';
const BATTERY = '<rect x="2.5" y="7" width="16.5" height="10" rx="3"/><path d="M21.5 10.5v3"/>';
const LOCK = '<rect x="4.5" y="10.5" width="15" height="10" rx="2.5"/><path d="M12 14.5v2"/>';

export const ICONS = {
  // The first icons, from the video editor.
  add: { body: '<path d="M12 5v14M5 12h14"/>', stroke: 2.4, group: 'Actions', tags: ['plus', 'new', 'create', 'insert', 'more'] },
  cut: {
    body: '<circle cx="6" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><path d="M8.5 7.8L20 17M8.5 16.2L20 7"/>',
    group: 'Editing',
    tags: ['scissors', 'split', 'trim', 'clip'],
  },
  sound: {
    body: `${SPEAKER}<path d="M16 9a4.2 4.2 0 0 1 0 6M18.6 6.2a8.2 8.2 0 0 1 0 11.6"/>`,
    group: 'Media',
    tags: ['audio', 'speaker', 'volume up', 'loud', 'unmute'],
  },
  silent: {
    body: `${SPEAKER}<path d="M16 9.5l5 5M21 9.5l-5 5"/>`,
    group: 'Media',
    tags: ['mute', 'muted', 'no sound', 'quiet', 'speaker off'],
  },
  volume: { body: `${SPEAKER}<path d="M16 9a4.2 4.2 0 0 1 0 6"/>`, group: 'Media', tags: ['audio', 'speaker', 'level', 'volume down', 'soft'] },
  earlier: { body: '<path d="M19 12H5M11 6l-6 6 6 6"/>', group: 'Navigation', tags: ['arrow left', 'back', 'previous', 'before'] },
  later: { body: '<path d="M5 12h14M13 6l6 6-6 6"/>', group: 'Navigation', tags: ['arrow right', 'forward', 'continue', 'after'] },
  trash: {
    body: '<path d="M4 7h16M9 7V4h6v3M6.5 7l1 13h9l1-13"/>',
    group: 'Actions',
    tags: ['delete', 'remove', 'bin', 'discard', 'garbage'],
  },
  play: { body: '<path d="M7 4l13 8-13 8z"/>', solid: true, group: 'Media', tags: ['start', 'run', 'resume', 'video'] },
  pause: { body: '<path d="M6 4h4v16H6zM14 4h4v16h-4z"/>', solid: true, group: 'Media', tags: ['stop', 'hold', 'wait', 'break'] },
  undo: { body: '<path d="M8 5L4 9l4 4"/><path d="M4 9h10a6 6 0 0 1 0 12h-3"/>', group: 'Actions', tags: ['back', 'revert', 'reverse', 'history'] },
  film: { body: FILM, stroke: 1.8, group: 'Media', tags: ['movie', 'video', 'clip', 'cinema', 'reel'] },
  text: { body: '<path d="M5 7V5h14v2M12 5v14M9 19h6"/>', group: 'Text', tags: ['type', 'font', 'title', 'letter', 'typography'] },
  picture: { body: PICTURE, group: 'Media', tags: ['image', 'photo', 'gallery', 'landscape'] },
  music: { body: NOTE, group: 'Media', tags: ['song', 'note', 'audio', 'track', 'melody'] },
  tick: { body: '<path d="M5 12.5l4.5 4.5L19 7.5"/>', stroke: 2.4, group: 'Actions', tags: ['check', 'done', 'ok', 'confirm', 'yes', 'selected'] },
  down: { body: '<path d="M6 9l6 6 6-6"/>', group: 'Navigation', tags: ['chevron', 'open', 'expand', 'dropdown', 'caret'] },
  resize: { body: '<path d="M9 5H5v4M5 5l14 14M15 19h4v-4"/>', group: 'Editing', tags: ['scale', 'stretch', 'size', 'diagonal'] },
  plate: {
    body: '<rect x="3" y="5" width="18" height="14" rx="4"/><path d="M8 15l4-7 4 7M9.5 12.8h5"/>',
    group: 'Editing',
    tags: ['label', 'caption', 'text box', 'badge'],
  },
  more: { body: '<path d="M5 12h.01M12 12h.01M19 12h.01"/>', stroke: 3.2, group: 'Actions', tags: ['dots', 'ellipsis', 'options', 'menu', 'overflow'] },
  home: { body: '<path d="M3.5 11.5L12 4l8.5 7.5M6 9.8V20h12V9.8"/>', stroke: 1.9, group: 'Navigation', tags: ['house', 'start', 'main', 'dashboard'] },
  mirror: {
    body: '<path d="M12 3v18" stroke-dasharray="2 2.6"/><path d="M9 7L3.5 17H9zM15 7l5.5 10H15z"/>',
    stroke: 1.8,
    group: 'Editing',
    tags: ['flip', 'reflect', 'symmetry', 'horizontal'],
  },
  shapes: {
    body: '<circle cx="8" cy="8" r="4.5"/><rect x="12" y="12" width="9" height="9" rx="2.5"/>',
    stroke: 1.8,
    group: 'Editing',
    tags: ['circle', 'square', 'sticker', 'geometry', 'objects'],
  },
  layer: {
    body: '<rect x="8" y="3" width="12" height="12" rx="3"/><path d="M16 18.5a2.5 2.5 0 0 1-2.5 2.5h-7A2.5 2.5 0 0 1 4 18.5v-7A2.5 2.5 0 0 1 6.5 9"/>',
    stroke: 1.8,
    group: 'Editing',
    tags: ['layers', 'stack', 'arrange', 'order', 'depth'],
  },
  move: {
    body: '<path d="M12 3v18M3 12h18M9 6l3-3 3 3M9 18l3 3 3-3M6 9l-3 3 3 3M18 9l3 3-3 3"/>',
    stroke: 1.9,
    group: 'Editing',
    tags: ['drag', 'pan', 'position', 'arrows', 'reorder'],
  },
  zoom: { body: '<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5M11 8.5v5M8.5 11h5"/>', group: 'Editing', tags: ['magnify', 'zoom in', 'enlarge', 'bigger'] },
  record: {
    body: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4" fill="currentColor" stroke="none"/>',
    group: 'Media',
    tags: ['rec', 'capture', 'live', 'dot'],
  },
  camera: {
    body: '<rect x="3" y="7" width="12.5" height="10" rx="2.5"/><path d="M15.5 10.8l5-2.8v8l-5-2.8z"/>',
    group: 'Media',
    tags: ['video', 'video call', 'webcam', 'film', 'meeting'],
  },
  mic: {
    body: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21"/>',
    group: 'Media',
    tags: ['microphone', 'voice', 'record', 'speak', 'dictate'],
  },
  overlay: {
    body: '<rect x="3" y="5" width="18" height="14" rx="3"/><rect x="11.5" y="11" width="7" height="5.5" rx="1.5" fill="currentColor"/>',
    group: 'Editing',
    tags: ['picture in picture', 'pip', 'inset', 'window'],
  },
  heart: {
    body: '<path d="M12 20s-7.5-4.6-7.5-10A4.3 4.3 0 0 1 12 7.4 4.3 4.3 0 0 1 19.5 10c0 5.4-7.5 10-7.5 10z"/>',
    group: 'Actions',
    tags: ['like', 'love', 'favorite', 'favourite', 'save'],
  },
  next: { body: '<path d="M5 5l10 7-10 7zM18 5v14"/>', solid: false, group: 'Media', tags: ['skip', 'next track', 'forward', 'end'] },
  prev: { body: '<path d="M19 5L9 12l10 7zM6 5v14"/>', solid: false, group: 'Media', tags: ['previous', 'skip back', 'back', 'start'] },
  shuffle: {
    body: '<path d="M4 7h3.5c4 0 5 10 9 10H20M17 14l3 3-3 3M4 17h3.5c1.4 0 2.4-1.2 3.3-2.8M13.2 9.8C14.1 8.2 15.1 7 16.5 7H20M17 4l3 3-3 3"/>',
    group: 'Media',
    tags: ['random', 'mix', 'crossing arrows'],
  },
  repeat: {
    body: '<path d="M5 11V9a3 3 0 0 1 3-3h11M16 3l3 3-3 3M19 13v2a3 3 0 0 1-3 3H5M8 21l-3-3 3-3"/>',
    group: 'Media',
    tags: ['loop', 'again', 'cycle', 'replay'],
  },
  sun: {
    body: '<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4"/>',
    group: 'Weather and light',
    tags: ['light mode', 'day', 'brightness', 'sunny', 'theme'],
  },
  moon: {
    body: '<path d="M19.5 14.5A8 8 0 0 1 9.5 4.5a8 8 0 1 0 10 10z"/>',
    group: 'Weather and light',
    tags: ['dark mode', 'night', 'sleep', 'focus', 'theme'],
  },
  wifi: {
    body: '<path d="M3 9a13 13 0 0 1 18 0M6 12.5a8.5 8.5 0 0 1 12 0M9 16a4 4 0 0 1 6 0"/><circle cx="12" cy="19" r="1" fill="currentColor"/>',
    group: 'Devices',
    tags: ['wireless', 'internet', 'network', 'signal', 'online'],
  },
  bell: {
    body: '<path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15zM10 20.5a2 2 0 0 0 4 0"/>',
    group: 'Status',
    tags: ['notification', 'alert', 'alarm', 'reminder', 'ring'],
  },
  search: { body: '<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/>', group: 'Actions', tags: ['find', 'magnifier', 'look up', 'query', 'lookup'] },
  share: {
    body: '<path d="M12 15V3.5M7.5 8L12 3.5 16.5 8M5 12.5V19a1.5 1.5 0 0 0 1.5 1.5h11A1.5 1.5 0 0 0 19 19v-6.5"/>',
    group: 'Actions',
    tags: ['export', 'send', 'post', 'publish'],
  },
  crop: { body: '<path d="M6 2.5V17a1 1 0 0 0 1 1h14.5M2.5 6H17a1 1 0 0 1 1 1v14.5"/>', group: 'Editing', tags: ['trim', 'frame', 'cut out', 'aspect'] },
  sliders: {
    body: '<path d="M4 7h10M18 7h2M4 17h4M12 17h8"/><circle cx="16" cy="7" r="2"/><circle cx="10" cy="17" r="2"/>',
    group: 'Editing',
    tags: ['adjust', 'controls', 'settings', 'tune', 'filters'],
  },

  // Navigation
  close: { body: '<path d="M6 6l12 12M18 6L6 18"/>', stroke: 2.2, group: 'Navigation', tags: ['x', 'dismiss', 'cancel', 'exit', 'remove', 'hide'] },
  up: { body: '<path d="M6 15l6-6 6 6"/>', group: 'Navigation', tags: ['chevron', 'collapse', 'caret', 'top'] },
  left: { body: '<path d="M15 6l-6 6 6 6"/>', group: 'Navigation', tags: ['chevron', 'back', 'previous', 'caret'] },
  right: { body: '<path d="M9 6l6 6-6 6"/>', group: 'Navigation', tags: ['chevron', 'next', 'forward', 'caret', 'open'] },
  'arrow-up': { body: '<path d="M12 19V5M6 11l6-6 6 6"/>', group: 'Navigation', tags: ['up', 'top', 'raise', 'ascending', 'scroll up'] },
  'arrow-down': { body: '<path d="M12 5v14M6 13l6 6 6-6"/>', group: 'Navigation', tags: ['down', 'bottom', 'lower', 'descending', 'scroll down'] },
  menu: { body: '<path d="M4 6.5h16M4 12h16M4 17.5h16"/>', group: 'Navigation', tags: ['hamburger', 'lines', 'navigation', 'drawer', 'bars'] },
  external: {
    body: '<path d="M18.5 13.5V18a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V7.5a2 2 0 0 1 2-2h4.5M14 4h6v6M20 4l-8.5 8.5"/>',
    group: 'Navigation',
    tags: ['open', 'new tab', 'new window', 'outside', 'link out'],
  },
  expand: { body: '<path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5"/>', group: 'Navigation', tags: ['fullscreen', 'maximize', 'enlarge', 'grow'] },
  collapse: { body: '<path d="M9 4v5H4M15 4v5h5M20 15h-5v5M4 15h5v5"/>', group: 'Navigation', tags: ['exit fullscreen', 'minimize', 'shrink', 'smaller'] },
  sidebar: { body: '<rect x="3" y="4.5" width="18" height="15" rx="3"/><path d="M9.5 4.5v15"/>', group: 'Navigation', tags: ['panel', 'drawer', 'side menu', 'layout'] },
  grid: {
    body: '<rect x="4" y="4" width="6.5" height="6.5" rx="1.8"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.8"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.8"/><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.8"/>',
    stroke: 1.9,
    group: 'Navigation',
    tags: ['tiles', 'apps', 'gallery view', 'layout', 'squares'],
  },
  list: {
    body: `<path d="M9 6.5h11M9 12h11M9 17.5h11"/>${dot(4.8, 6.5, 1.3)}${dot(4.8, 12, 1.3)}${dot(4.8, 17.5, 1.3)}`,
    group: 'Navigation',
    tags: ['bullets', 'rows', 'list view', 'items', 'unordered'],
  },

  // Actions
  edit: {
    body: '<path d="M4 20h4L18.8 9.2a2.83 2.83 0 0 0-4-4L4 16z"/><path d="M13.5 6.5l4 4"/>',
    group: 'Actions',
    tags: ['pencil', 'write', 'change', 'modify', 'rename'],
  },
  copy: {
    body: '<rect x="8.5" y="8.5" width="12" height="12" rx="2.5"/><path d="M15.5 5.5A2.5 2.5 0 0 0 13 3.5H6A2.5 2.5 0 0 0 3.5 6v7A2.5 2.5 0 0 0 5.5 15.5"/>',
    group: 'Actions',
    tags: ['duplicate', 'clone', 'clipboard', 'paste'],
  },
  download: { body: '<path d="M12 4v11M7 10.5l5 5 5-5M5 20h14"/>', group: 'Actions', tags: ['save', 'get', 'import', 'arrow down', 'fetch'] },
  upload: { body: '<path d="M12 16V4.5M7 9l5-5 5 5M5 20h14"/>', group: 'Actions', tags: ['send', 'put', 'arrow up', 'attach', 'add file'] },
  save: {
    body: '<path d="M6 4h10l4 4v10a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z"/><path d="M8 4v4h7V4M7.5 20v-5.5h9V20"/>',
    stroke: 1.9,
    group: 'Actions',
    tags: ['floppy', 'disk', 'store', 'keep'],
  },
  settings: {
    body: '<path d="M10.21 5.34L10.59 3.11A9 9 0 0 1 13.41 3.11L13.79 5.34A6.9 6.9 0 0 1 15.45 6.02L17.29 4.72A9 9 0 0 1 19.28 6.71L17.98 8.55A6.9 6.9 0 0 1 18.66 10.21L20.89 10.59A9 9 0 0 1 20.89 13.41L18.66 13.79A6.9 6.9 0 0 1 17.98 15.45L19.28 17.29A9 9 0 0 1 17.29 19.28L15.45 17.98A6.9 6.9 0 0 1 13.79 18.66L13.41 20.89A9 9 0 0 1 10.59 20.89L10.21 18.66A6.9 6.9 0 0 1 8.55 17.98L6.71 19.28A9 9 0 0 1 4.72 17.29L6.02 15.45A6.9 6.9 0 0 1 5.34 13.79L3.11 13.41A9 9 0 0 1 3.11 10.59L5.34 10.21A6.9 6.9 0 0 1 6.02 8.55L4.72 6.71A9 9 0 0 1 6.71 4.72L8.55 6.02A6.9 6.9 0 0 1 10.21 5.34z"/><circle cx="12" cy="12" r="3"/>',
    stroke: 1.8,
    group: 'Actions',
    tags: ['gear', 'preferences', 'options', 'configure', 'cog', 'setup'],
  },
  filter: { body: '<path d="M4 5h16l-6 7.5V19l-4 2v-8.5z"/>', group: 'Actions', tags: ['funnel', 'narrow', 'refine', 'sift'] },
  sort: { body: '<path d="M8 4v16M4 8l4-4 4 4M16 20V4M12 16l4 4 4-4"/>', group: 'Actions', tags: ['order', 'arrange', 'ascending', 'descending', 'swap'] },
  refresh: {
    body: '<path d="M19.5 13a7.5 7.5 0 1 1-7.5-7.5"/><path d="M10 2.5l3 3-3 3"/>',
    group: 'Actions',
    tags: ['reload', 'sync', 'update', 'retry', 'again'],
  },
  link: {
    body: '<path d="M10 8H7a4 4 0 0 0 0 8h3M14 8h3a4 4 0 0 1 0 8h-3M8.5 12h7"/>',
    group: 'Actions',
    tags: ['chain', 'url', 'hyperlink', 'connect', 'attach'],
  },
  unlink: {
    body: '<path d="M9.5 8H7a4 4 0 0 0 0 8h2.5M14.5 8H17a4 4 0 0 1 0 8h-2.5M12 3.5V6M12 18v2.5"/>',
    group: 'Actions',
    tags: ['broken link', 'disconnect', 'detach', 'remove link'],
  },
  lock: { body: `${LOCK}<path d="M8 10.5V8a4 4 0 0 1 8 0v2.5"/>`, group: 'Actions', tags: ['locked', 'secure', 'private', 'password', 'padlock'] },
  unlock: { body: `${LOCK}<path d="M8 10.5V8a4 4 0 0 1 7.75-1.4"/>`, group: 'Actions', tags: ['unlocked', 'open', 'public', 'padlock'] },
  eye: { body: `${EYE}<circle cx="12" cy="12" r="3"/>`, group: 'Actions', tags: ['view', 'show', 'visible', 'preview', 'watch', 'see'] },
  'eye-off': {
    body: `${EYE}<circle cx="12" cy="12" r="3"/><path d="M4 4l16 16"/>`,
    group: 'Actions',
    tags: ['hide', 'hidden', 'invisible', 'private', 'unseen'],
  },
  star: {
    body: '<path d="M12 3.7L14.41 9.58L20.75 10.06L15.9 14.17L17.41 20.34L12 17L6.59 20.34L8.1 14.17L3.25 10.06L9.59 9.58z"/>',
    group: 'Actions',
    tags: ['favorite', 'favourite', 'rating', 'important', 'featured'],
  },
  bookmark: {
    body: '<path d="M6.5 5a2 2 0 0 1 2-2h7a2 2 0 0 1 2 2v16L12 17l-5.5 4z"/>',
    group: 'Actions',
    tags: ['save', 'read later', 'saved', 'ribbon', 'keep'],
  },
  flag: { body: '<path d="M5 21V4.5M5 4.5h12.5l-2.5 4 2.5 4H5"/>', group: 'Actions', tags: ['report', 'mark', 'milestone', 'goal'] },
  pin: { body: '<path d="M8.5 3.5h7M10 3.5v6l-3.5 4h11l-3.5-4v-6M12 13.5V21"/>', group: 'Actions', tags: ['pushpin', 'stick', 'keep on top', 'attach', 'fix'] },
  attach: {
    body: '<path d="M19.5 11.5l-7.4 7.4a4.8 4.8 0 0 1-6.8-6.8l7.6-7.6a3.2 3.2 0 0 1 4.5 4.5l-7.5 7.5a1.6 1.6 0 0 1-2.3-2.3l6.9-6.9"/>',
    group: 'Actions',
    tags: ['paperclip', 'attachment', 'clip', 'file', 'add file'],
  },
  print: {
    body: '<path d="M7 9V3.5h10V9M7 17H5.5a2 2 0 0 1-2-2v-4a2 2 0 0 1 2-2h13a2 2 0 0 1 2 2v4a2 2 0 0 1-2 2H17"/><rect x="7" y="13.5" width="10" height="7" rx="1"/>',
    group: 'Actions',
    tags: ['printer', 'paper', 'output', 'hard copy'],
  },
  minus: { body: '<path d="M5 12h14"/>', stroke: 2.4, group: 'Actions', tags: ['subtract', 'remove', 'less', 'dash', 'reduce'] },
  'plus-circle': { body: `${RING}<path d="M12 8v8M8 12h8"/>`, group: 'Actions', tags: ['add', 'new', 'create', 'insert', 'plus'] },
  'minus-circle': { body: `${RING}<path d="M8 12h8"/>`, group: 'Actions', tags: ['remove', 'subtract', 'less', 'minus'] },
  redo: { body: '<path d="M16 5l4 4-4 4"/><path d="M20 9H10a6 6 0 0 0 0 12h3"/>', group: 'Actions', tags: ['again', 'forward', 'repeat', 'history'] },

  // Status
  info: { body: `${RING}<path d="M12 11v5.5"/>${dot(12, 7.8)}`, group: 'Status', tags: ['information', 'about', 'details', 'hint', 'note'] },
  help: {
    body: `${RING}<path d="M9.6 9.6a2.5 2.5 0 1 1 3.4 2.3c-.6.3-1 .9-1 1.6v.6"/>${dot(12, 17)}`,
    group: 'Status',
    tags: ['question', 'support', 'faq', 'unknown', 'ask'],
  },
  warning: {
    body: `<path d="M10.27 4.5a2 2 0 0 1 3.46 0l7.07 12.5a2 2 0 0 1-1.73 3H4.93a2 2 0 0 1-1.73-3z"/><path d="M12 9.5v4"/>${dot(12, 16.6)}`,
    group: 'Status',
    tags: ['alert', 'caution', 'danger', 'attention', 'triangle'],
  },
  error: {
    body: `<path d="M8.56 3.69h6.88l4.87 4.87v6.88l-4.87 4.87H8.56l-4.87-4.87V8.56z"/><path d="M12 7.8v5"/>${dot(12, 16.2)}`,
    group: 'Status',
    tags: ['problem', 'failed', 'stop', 'danger', 'exclamation'],
  },
  'check-circle': { body: `${RING}<path d="M8 12.3l2.7 2.7L16 9.6"/>`, group: 'Status', tags: ['success', 'done', 'complete', 'ok', 'verified', 'passed'] },
  'x-circle': { body: `${RING}<path d="M9 9l6 6M15 9l-6 6"/>`, group: 'Status', tags: ['failed', 'cancel', 'error', 'wrong', 'clear'] },
  loading: { body: '<path d="M12 3.5a8.5 8.5 0 1 0 8.5 8.5"/>', stroke: 2.2, group: 'Status', tags: ['spinner', 'busy', 'progress', 'wait', 'pending'] },

  // Media
  rewind: { body: '<path d="M11 6.5L4 12l7 5.5zM20 6.5L13 12l7 5.5z"/>', group: 'Media', tags: ['back', 'fast backward', 'skip back', 'reverse'] },
  forward: { body: '<path d="M4 6.5l7 5.5-7 5.5zM13 6.5l7 5.5-7 5.5z"/>', group: 'Media', tags: ['fast forward', 'skip ahead', 'ahead', 'faster'] },
  speed: {
    body: '<path d="M5 17.5a8.5 8.5 0 1 1 14 0"/><path d="M12 14l3.5-4.5"/><circle cx="12" cy="14" r="1.2" fill="currentColor"/>',
    group: 'Media',
    tags: ['gauge', 'playback rate', 'fast', 'performance', 'dashboard'],
  },
  captions: {
    body: '<rect x="3" y="5" width="18" height="14" rx="3"/><path d="M10.6 10.2a2.4 2.4 0 1 0 0 3.6M17 10.2a2.4 2.4 0 1 0 0 3.6"/>',
    stroke: 1.9,
    group: 'Media',
    tags: ['subtitles', 'cc', 'closed captions', 'transcript'],
  },
  playlist: { body: '<path d="M4 6h13M4 11h13M4 16h7M15 14v6l5-3z"/>', group: 'Media', tags: ['queue', 'tracks', 'list', 'up next'] },
  headphones: {
    body: '<path d="M3.5 16v-3.5a8.5 8.5 0 0 1 17 0V16"/><rect x="3.5" y="13.5" width="4.5" height="7" rx="1.8"/><rect x="16" y="13.5" width="4.5" height="7" rx="1.8"/>',
    group: 'Media',
    tags: ['audio', 'listen', 'headset', 'music', 'podcast'],
  },
  cast: {
    body: `<path d="M3.5 8V7a2 2 0 0 1 2-2h13a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H14"/><path d="M3.5 11.5a8 8 0 0 1 8 8M3.5 15.5a4 4 0 0 1 4 4"/>${dot(4, 19.3)}`,
    group: 'Media',
    tags: ['airplay', 'stream', 'tv', 'mirror screen', 'chromecast'],
  },

  // Editing
  rotate: {
    body: '<rect x="3.5" y="10" width="10.5" height="10.5" rx="2.2"/><path d="M10 4h3a5.5 5.5 0 0 1 5.5 5.5V13M15.5 10.5l3 3 3-3"/>',
    group: 'Editing',
    tags: ['turn', 'spin', 'orientation', 'clockwise'],
  },
  brush: {
    body: '<path d="M19.5 4.5c-1.2 0-7 5.2-8.8 7.3l1.5 1.5c2.1-1.8 7.3-7.6 7.3-8.8z"/><path d="M9 13.5c-2.2 0-3.5 1.5-3.5 3.3 0 1.4-.7 2.4-2 2.7 1 .8 2.4 1.2 3.8 1.2 2.5 0 4.2-1.7 4.2-3.8 0-1.6-1-3.4-2.5-3.4z"/>',
    group: 'Editing',
    tags: ['paint', 'draw', 'art', 'stroke', 'color'],
  },
  pen: {
    body: '<path d="M12 20.5L6 11.5 9 3.5h6l3 8z"/><path d="M12 20.5v-7"/><circle cx="12" cy="11.8" r="1.6"/>',
    stroke: 1.9,
    group: 'Editing',
    tags: ['nib', 'vector', 'draw', 'path', 'sign'],
  },
  eraser: {
    body: '<path d="M8.5 20H20M4.6 14.6l9.8-9.8a2 2 0 0 1 2.8 0l2.4 2.4a2 2 0 0 1 0 2.8L11 18.6a3.5 3.5 0 0 1-2.5 1.4H7.6L4.6 17a1.7 1.7 0 0 1 0-2.4zM9 10l5.4 5.4"/>',
    group: 'Editing',
    tags: ['erase', 'rubber', 'clear', 'remove'],
  },
  palette: {
    body: `<path d="M12 3.5a8.5 8.5 0 0 0 0 17c1.3 0 2-.8 2-1.8 0-.5-.2-.9-.5-1.3-.3-.3-.5-.8-.5-1.2 0-1 .8-1.7 1.8-1.7H17a3.5 3.5 0 0 0 3.5-3.5c0-4.1-3.8-7.5-8.5-7.5z"/>${dot(7.6, 12)}${dot(9.3, 8)}${dot(13.8, 7.3)}${dot(17, 10)}`,
    group: 'Editing',
    tags: ['colors', 'colours', 'paint', 'theme', 'art'],
  },
  wand: {
    body: '<path d="M4.5 19.5l11-11M14 7l3 3M18.5 3v3M17 4.5h3M20 11v2.5M18.75 12.25h2.5M9.5 3.5v2.5M8.25 4.75h2.5"/>',
    group: 'Editing',
    tags: ['magic', 'auto', 'enhance', 'effects', 'fix'],
  },
  sparkles: {
    body: '<path d="M10 6Q11.05 12.45 17.5 13.5Q11.05 14.55 10 21Q8.95 14.55 2.5 13.5Q8.95 12.45 10 6zM18.2 2.5Q18.66 5.34 21.5 5.8Q18.66 6.26 18.2 9.1Q17.74 6.26 14.9 5.8Q17.74 5.34 18.2 2.5z"/>',
    stroke: 1.8,
    group: 'Editing',
    tags: ['ai', 'magic', 'new', 'shine', 'generate', 'spark'],
  },
  contrast: {
    body: `${RING}<path d="M12 3.5a8.5 8.5 0 0 1 0 17z" fill="currentColor"/>`,
    group: 'Editing',
    tags: ['brightness', 'half', 'invert', 'adjust', 'appearance'],
  },

  // Text
  bold: { body: '<path d="M7 5h6a3.5 3.5 0 0 1 0 7H7zM7 12h7a3.5 3.5 0 0 1 0 7H7z"/>', stroke: 2.3, group: 'Text', tags: ['strong', 'heavy', 'weight', 'format'] },
  italic: { body: '<path d="M10 5h8M6 19h8M14 5l-4 14"/>', group: 'Text', tags: ['slant', 'emphasis', 'oblique', 'format'] },
  underline: { body: '<path d="M7 4v6a5 5 0 0 0 10 0V4M5.5 20h13"/>', group: 'Text', tags: ['underscore', 'format', 'line below'] },
  'align-left': { body: '<path d="M4 6h16M4 10h10M4 14h16M4 18h10"/>', group: 'Text', tags: ['left', 'justify', 'paragraph', 'text align'] },
  'align-center': { body: '<path d="M4 6h16M7 10h10M4 14h16M7 18h10"/>', group: 'Text', tags: ['center', 'centre', 'middle', 'paragraph', 'text align'] },
  'align-right': { body: '<path d="M4 6h16M10 10h10M4 14h16M10 18h10"/>', group: 'Text', tags: ['right', 'justify', 'paragraph', 'text align'] },
  'list-ordered': {
    body: '<path d="M10.5 6.5H20M10.5 12H20M10.5 17.5H20"/><path d="M4 5l1.5-1v5.5M3.8 15.2a1.6 1.6 0 0 1 3 .6c0 .9-3 3.2-3 3.2h3.2" stroke-width="1.6"/>',
    group: 'Text',
    tags: ['numbered list', 'numbers', 'steps', 'ordered', 'sequence'],
  },
  quote: {
    body: '<circle cx="7" cy="9.5" r="2.3"/><circle cx="16" cy="9.5" r="2.3"/><path d="M9.3 9.5c0 3.8-1.6 6.3-4.6 7.8M18.3 9.5c0 3.8-1.6 6.3-4.6 7.8"/>',
    group: 'Text',
    tags: ['blockquote', 'citation', 'cite', 'quotation marks'],
  },

  // Files
  folder: {
    body: '<path d="M3.5 7a2 2 0 0 1 2-2h3.8l2 2.2h7.2a2 2 0 0 1 2 2V17a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2z"/>',
    group: 'Files',
    tags: ['directory', 'project', 'collection', 'files'],
  },
  file: { body: FILE, group: 'Files', tags: ['page', 'blank', 'new file', 'paper'] },
  document: { body: `${FILE}<path d="M8.5 13h7M8.5 16.5h5"/>`, group: 'Files', tags: ['doc', 'text file', 'page', 'article', 'report'] },
  code: { body: '<path d="M8.5 7L3.5 12l5 5M15.5 7l5 5-5 5"/>', group: 'Files', tags: ['brackets', 'html', 'developer', 'source', 'embed'] },
  markdown: {
    body: '<rect x="2.5" y="6" width="19" height="12" rx="2.5"/><path d="M6 15V9l2.5 3L11 9v6M16 9v5.5M13.7 12.8 16 15l2.3-2.2"/>',
    stroke: 1.8,
    group: 'Files',
    tags: ['md', 'text', 'docs', 'copy as markdown', 'format'],
  },
  terminal: {
    body: '<rect x="3" y="4.5" width="18" height="15" rx="3"/><path d="M7 9.5l3 2.5-3 2.5M12.5 15H17"/>',
    group: 'Files',
    tags: ['console', 'command line', 'shell', 'prompt', 'cli'],
  },
  database: {
    body: '<ellipse cx="12" cy="6" rx="7.5" ry="2.8"/><path d="M4.5 6v12c0 1.5 3.4 2.8 7.5 2.8s7.5-1.3 7.5-2.8V6M4.5 12c0 1.5 3.4 2.8 7.5 2.8s7.5-1.3 7.5-2.8"/>',
    group: 'Files',
    tags: ['storage', 'data', 'server', 'table', 'records'],
  },
  archive: {
    body: '<rect x="3" y="4" width="18" height="5" rx="1.5"/><path d="M5 9v9a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V9M10 13h4"/>',
    group: 'Files',
    tags: ['box', 'store', 'zip', 'backup', 'old'],
  },

  // People and messages
  user: { body: '<circle cx="12" cy="8" r="4"/><path d="M4.5 20.5a7.5 7.5 0 0 1 15 0"/>', group: 'People and messages', tags: ['person', 'account', 'profile', 'avatar', 'me'] },
  users: {
    body: '<circle cx="9" cy="8.5" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0M15.5 5.2a3.5 3.5 0 0 1 0 6.6M18 14.2a6.5 6.5 0 0 1 3.5 5.8"/>',
    group: 'People and messages',
    tags: ['people', 'team', 'group', 'members', 'contacts'],
  },
  mail: {
    body: '<rect x="3" y="5" width="18" height="14" rx="3"/><path d="M4 7.5l8 5.5 8-5.5"/>',
    group: 'People and messages',
    tags: ['email', 'envelope', 'message', 'letter', 'inbox'],
  },
  chat: {
    body: '<path d="M4 6.5A2.5 2.5 0 0 1 6.5 4h11A2.5 2.5 0 0 1 20 6.5v8a2.5 2.5 0 0 1-2.5 2.5H11l-4.5 3.5V17A2.5 2.5 0 0 1 4 14.5z"/>',
    group: 'People and messages',
    tags: ['message', 'comment', 'conversation', 'speech bubble', 'talk'],
  },
  phone: {
    body: '<path d="M5 4h3.5l1.8 4.5-2.3 1.4a11 11 0 0 0 6.1 6.1l1.4-2.3 4.5 1.8V19a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z"/>',
    group: 'People and messages',
    tags: ['call', 'telephone', 'contact', 'dial', 'ring'],
  },
  at: {
    body: '<circle cx="12" cy="12" r="3.5"/><path d="M15.5 8.5v4.8a2.6 2.6 0 0 0 5.2 0V12a8.7 8.7 0 1 0-3.4 6.9"/>',
    group: 'People and messages',
    tags: ['mention', 'email', 'username', 'handle', 'address'],
  },
  send: {
    body: '<path d="M20.5 3.5L3.5 10l7 3.5 3.5 7z"/><path d="M20.5 3.5l-10 10"/>',
    group: 'People and messages',
    tags: ['paper plane', 'submit', 'message', 'deliver', 'post'],
  },
  inbox: {
    body: '<path d="M3.5 13.5h5l1.5 2.5h4l1.5-2.5h5"/><path d="M6.2 5h11.6l2.7 8.5V18a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2v-4.5z"/>',
    group: 'People and messages',
    tags: ['tray', 'mail', 'messages', 'received', 'incoming'],
  },
  'thumbs-up': {
    body: '<path d="M7.5 10.5l3.2-6.2a1.9 1.9 0 0 1 3.4 1.5l-.7 3.7h5a2 2 0 0 1 2 2.4l-1.3 6.4a2 2 0 0 1-2 1.7H7.5z"/><rect x="3.5" y="10.5" width="4" height="9.5" rx="1"/>',
    group: 'People and messages',
    tags: ['like', 'approve', 'agree', 'good', 'yes'],
  },
  smile: {
    body: `${RING}<path d="M8.5 14.5a4.5 4.5 0 0 0 7 0"/>${dot(9, 9.8)}${dot(15, 9.8)}`,
    group: 'People and messages',
    tags: ['emoji', 'happy', 'face', 'reaction', 'feedback'],
  },

  // Time and place
  calendar: {
    body: '<rect x="3.5" y="5" width="17" height="15.5" rx="3"/><path d="M3.5 10h17M8 3v4M16 3v4"/>',
    group: 'Time and place',
    tags: ['date', 'schedule', 'event', 'day', 'month'],
  },
  clock: { body: `${RING}<path d="M12 7.5V12l3 2"/>`, group: 'Time and place', tags: ['time', 'hour', 'history', 'recent', 'watch'] },
  timer: {
    body: '<circle cx="12" cy="13.5" r="7.5"/><path d="M12 13.5V10M10 2.5h4M12 2.5V6M18.5 6.5l1.2-1.2"/>',
    group: 'Time and place',
    tags: ['stopwatch', 'countdown', 'duration', 'time'],
  },
  location: {
    body: '<path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.5"/>',
    group: 'Time and place',
    tags: ['map pin', 'place', 'marker', 'address', 'gps'],
  },
  map: {
    body: '<path d="M3.5 6.5L9 4l6 2.5L20.5 4v13.5L15 20l-6-2.5-5.5 2.5z"/><path d="M9 4v13.5M15 6.5V20"/>',
    group: 'Time and place',
    tags: ['directions', 'route', 'travel', 'atlas', 'navigate'],
  },
  compass: { body: `${RING}<path d="M15.5 8.5l-2 5-5 2 2-5z"/>`, group: 'Time and place', tags: ['explore', 'direction', 'north', 'discover', 'safari'] },
  globe: {
    body: `${RING}<path d="M3.5 12h17M12 3.5c2.3 2.3 3.5 5.2 3.5 8.5s-1.2 6.2-3.5 8.5c-2.3-2.3-3.5-5.2-3.5-8.5S9.7 5.8 12 3.5z"/>`,
    group: 'Time and place',
    tags: ['world', 'web', 'language', 'earth', 'internet', 'international'],
  },

  // Devices
  screen: {
    body: '<rect x="3" y="4" width="18" height="12.5" rx="2.5"/><path d="M8.5 20.5h7M12 16.5v4"/>',
    group: 'Devices',
    tags: ['monitor', 'desktop', 'display', 'computer', 'tv'],
  },
  laptop: { body: '<rect x="4.5" y="5" width="15" height="10.5" rx="2"/><path d="M2.5 19h19"/>', group: 'Devices', tags: ['computer', 'notebook', 'macbook', 'device'] },
  mobile: { body: '<rect x="6.5" y="2.5" width="11" height="19" rx="2.8"/><path d="M10.5 18.5h3"/>', group: 'Devices', tags: ['phone', 'smartphone', 'iphone', 'device', 'cell'] },
  tablet: { body: '<rect x="4" y="3" width="16" height="18" rx="2.8"/><path d="M10.5 18h3"/>', group: 'Devices', tags: ['ipad', 'device', 'pad', 'reader'] },
  watch: {
    body: '<rect x="6" y="6" width="12" height="12" rx="3.5"/><path d="M9 6l.7-3h4.6L15 6M9 18l.7 3h4.6l.7-3"/>',
    group: 'Devices',
    tags: ['smartwatch', 'wearable', 'wrist', 'device'],
  },
  airplane: {
    body: '<path d="M12 3c.9 0 1.5.9 1.5 2v4.5l7 4.2v2l-7-2.2V18l2.2 1.7v1.5L12 20.3l-3.7.9v-1.5l2.2-1.7v-4.5l-7 2.2v-2l7-4.2V5c0-1.1.6-2 1.5-2z"/>',
    stroke: 1.8,
    group: 'Devices',
    tags: ['flight', 'airplane mode', 'travel', 'plane', 'offline'],
  },
  bluetooth: { body: '<path d="M7 7.5l10 9-5 4.5V3l5 4.5-10 9"/>', group: 'Devices', tags: ['wireless', 'pair', 'connect', 'headset'] },
  battery: {
    body: `${BATTERY}<rect x="5" y="9.5" width="11.5" height="5" rx="1" fill="currentColor" stroke="none"/>`,
    group: 'Devices',
    tags: ['charge', 'power', 'full', 'energy'],
  },
  'battery-low': {
    body: `${BATTERY}<rect x="5" y="9.5" width="3.5" height="5" rx="1" fill="currentColor" stroke="none"/>`,
    group: 'Devices',
    tags: ['charge', 'power', 'empty', 'low power', 'drained'],
  },
  cellular: { body: '<path d="M5 19.5v-3M10 19.5v-6M15 19.5v-9M20 19.5v-12"/>', stroke: 2.4, group: 'Devices', tags: ['signal', 'bars', 'mobile data', 'network', 'reception'] },
  flashlight: {
    body: '<path d="M7 3.5h10V7l-2.5 4v9a1 1 0 0 1-1 1h-3a1 1 0 0 1-1-1v-9L7 7z"/><path d="M7 7h10M12 13.5v2"/>',
    group: 'Devices',
    tags: ['torch', 'light', 'lamp', 'beam'],
  },

  // Commerce
  cart: {
    body: '<path d="M3 4h2.5l2.2 10.5a1.5 1.5 0 0 0 1.5 1.2h8a1.5 1.5 0 0 0 1.5-1.2L20 7.5H6.2"/><circle cx="9.5" cy="19.5" r="1.4"/><circle cx="17" cy="19.5" r="1.4"/>',
    group: 'Commerce',
    tags: ['shopping', 'basket', 'checkout', 'buy', 'trolley'],
  },
  bag: {
    body: '<path d="M5.5 8h13l-.8 11a2 2 0 0 1-2 1.9H8.3a2 2 0 0 1-2-1.9z"/><path d="M9 10V7a3 3 0 0 1 6 0v3"/>',
    group: 'Commerce',
    tags: ['shopping', 'store', 'purchase', 'shop', 'buy'],
  },
  card: {
    body: '<rect x="3" y="5.5" width="18" height="13" rx="2.5"/><path d="M3 10h18M7 15h3"/>',
    group: 'Commerce',
    tags: ['credit card', 'payment', 'pay', 'billing', 'debit'],
  },
  gift: {
    body: '<rect x="3.5" y="8" width="17" height="4" rx="1"/><path d="M5 12v7a1.5 1.5 0 0 0 1.5 1.5h11A1.5 1.5 0 0 0 19 19v-7M12 8v12.5M12 8c-1-2.5-2.5-4.5-4.3-4.5a2.2 2.2 0 0 0 0 4.5M12 8c1-2.5 2.5-4.5 4.3-4.5a2.2 2.2 0 0 1 0 4.5"/>',
    group: 'Commerce',
    tags: ['present', 'reward', 'birthday', 'surprise', 'bonus'],
  },
  tag: {
    body: '<path d="M3.5 4.5v6.3a2 2 0 0 0 .6 1.4l8.2 8.2a1.8 1.8 0 0 0 2.5 0l5.4-5.4a1.8 1.8 0 0 0 0-2.5L12 4.1a2 2 0 0 0-1.4-.6H4.5a1 1 0 0 0-1 1z"/><circle cx="8" cy="8" r="1.5"/>',
    group: 'Commerce',
    tags: ['price', 'label', 'sale', 'discount', 'category'],
  },
  ticket: {
    body: '<path d="M3.5 7a1.5 1.5 0 0 1 1.5-1.5h14A1.5 1.5 0 0 1 20.5 7v2.5a2.5 2.5 0 0 0 0 5V17a1.5 1.5 0 0 1-1.5 1.5H5A1.5 1.5 0 0 1 3.5 17v-2.5a2.5 2.5 0 0 0 0-5z"/><path d="M14.5 8.5v1M14.5 11.5v1M14.5 14.5v1"/>',
    group: 'Commerce',
    tags: ['pass', 'admission', 'coupon', 'event', 'voucher'],
  },
  trophy: {
    body: '<path d="M7.5 4h9v5.5a4.5 4.5 0 0 1-9 0z"/><path d="M7.5 6.5h-3v1a3.5 3.5 0 0 0 3.3 3.5M16.5 6.5h3v1a3.5 3.5 0 0 1-3.3 3.5M12 14v6.5M8 20.5h8"/>',
    group: 'Commerce',
    tags: ['award', 'winner', 'prize', 'achievement', 'cup'],
  },

  // Weather and light
  cloud: {
    body: '<path d="M7 19a4.5 4.5 0 0 1-.6-9 6 6 0 0 1 11.4 1.3A3.9 3.9 0 0 1 17.5 19z"/>',
    group: 'Weather and light',
    tags: ['weather', 'storage', 'sync', 'online', 'backup'],
  },
  bolt: {
    body: '<path d="M13 2.5L5 13.5h6l-1 8 8-11h-6z"/>',
    group: 'Weather and light',
    tags: ['lightning', 'flash', 'power', 'energy', 'fast', 'electric'],
  },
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

// How well one search word fits a field, best first.
const EXACT_NAME = 0;
const NAME_PREFIX = 1;
const EXACT_TAG = 2;
const TAG_PREFIX = 3;
const GROUP = 4;
const ANYWHERE = 5;

/** The best fit of `word` for one icon, or -1 when it does not match at all. */
function fit(word: string, name: string, def: IconDef): number {
  const tags = def.tags ?? [];
  const group = (def.group ?? '').toLowerCase();
  if (word === name) return EXACT_NAME;
  if (name.startsWith(word) || name.split('-').some((part) => part.startsWith(word))) return NAME_PREFIX;
  // A tag of several words ('volume up') also counts as each of its words.
  const tagWords = tags.flatMap((t) => (t.includes(' ') ? [t, ...t.split(' ')] : [t]));
  if (tagWords.includes(word)) return EXACT_TAG;
  if (tagWords.some((t) => t.startsWith(word))) return TAG_PREFIX;
  if (group.split(' ').some((g) => g.startsWith(word))) return GROUP;
  if (name.includes(word) || tags.some((t) => t.includes(word)) || group.includes(word)) return ANYWHERE;
  return -1;
}

/**
 * Icons whose name, tags or group match `query`, best first: exact name, then name prefix,
 * exact tag, tag prefix, group, and a match anywhere. Every word of the query must match.
 * A query that is a whole tag ('volume up') ranks as that tag. An empty query gives every icon.
 */
export function findIcons(query: string, limit = Infinity): IconName[] {
  const names = Object.keys(ICONS) as IconName[];
  const phrase = query.trim().toLowerCase().replace(/\s+/g, ' ');
  if (!phrase) return names.slice(0, limit);
  const words = phrase.split(' ');
  const scored: { name: IconName; score: number }[] = [];
  for (const name of names) {
    const def: IconDef = ICONS[name];
    const fits = words.map((w) => fit(w, name, def));
    if (fits.includes(-1)) continue;
    // One word scores its fit; several score their worst fit, then their total, unless the whole phrase fits better.
    const byWord = Math.max(...fits) * 100 + fits.reduce((a, b) => a + b, 0);
    const whole = words.length > 1 ? fit(phrase, name, def) : -1;
    const score = whole >= 0 ? Math.min(whole * 100, byWord) : byWord;
    scored.push({ name, score });
  }
  // Array sort is stable: ties keep the set's order.
  return scored
    .sort((a, b) => a.score - b.score)
    .slice(0, limit)
    .map((s) => s.name);
}
