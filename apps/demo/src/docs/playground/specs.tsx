// What each component's playground lets you change, how it shows it, and the
// React and Astro code for what you chose.
import * as liquidglass from '@ignaciocabeza/liquidglass';
import { ICONS, samplePeaks } from '@ignaciocabeza/liquidglass';
import {
  Button,
  CommandMenu,
  ConfirmButton,
  Dialog,
  DropZone,
  Expand,
  Group,
  Lens,
  Media,
  MenuItem,
  Nav,
  Notice,
  Pane,
  Plate,
  Popover,
  ProgressButton,
  ScrollArea,
  Segmented,
  SideNav,
  Select,
  Slider,
  Sound,
  Switch,
  GlassText,
  Surface,
  Tag,
  Take,
  Thread,
  Timeline,
  Toggle,
  Tool,
  Toolbar,
  Icon,
  type IconName,
  PlainButton,
  type Tone,
} from '@ignaciocabeza/liquidglass/react';
import { type CSSProperties, type ReactNode, useEffect, useMemo, useRef, useState } from 'react';
import { el, icon, lines, pressedInControls, type Props, type Spec } from './engine.tsx';

const base = import.meta.env.BASE_URL.replace(/\/?$/, '/');
const img = (n: string): string => `${base}images/${n}.jpg`;
const ICON_NAMES = ['none', ...Object.keys(ICONS)] as const;
const s = (v: unknown): string => String(v);
const n = (v: unknown): number => Number(v);
const b = (v: unknown): boolean => Boolean(v);
const asIcon = (v: unknown): IconName | null => (v && v !== 'none' ? (v as IconName) : null);
// Clear glass belongs on photos and video only, so with kind="clear" the stage is always the picture.
const background = { name: 'background', type: 'enum', options: ['picture', 'plain'], default: 'picture', stage: true, when: (p: Props) => p.kind !== 'clear' } as const;
const tones = { name: 'tone', label: 'surface tone', type: 'enum', options: ['sky', 'dusk', 'mint', 'night'], default: 'sky', stage: true } as const;

/** The ground under the preview: a glass surface, with a picture painted on it if asked. */
function Stage({ p, children, height = 300, style }: { p: Props; children: ReactNode; height?: number; style?: CSSProperties }) {
  return (
    <Surface tone={(p.tone as Tone) ?? 'sky'} className="pg-stage" style={{ minHeight: height, ...style }}>
      {(p.background === 'picture' || p.kind === 'clear') && <Media src={img(s(p.picture ?? 'beach'))} alt="" shadow={false} className="pg-picture" />}
      <div className={p.kind === 'clear' ? 'pg-center pg-on-media' : 'pg-center'}>{children}</div>
    </Surface>
  );
}
/** Wraps code in a surface, the way it is used. */
const onSurface = (code: string, p: Props): string =>
  p.tone && p.tone !== 'sky' ? el('Surface', [['tone', s(p.tone)]], code) : code;

// ---------- Foundation ----------

const surface: Spec = {
  controls: [
    { name: 'tone', type: 'enum', options: ['sky', 'dusk', 'mint', 'night'], default: 'sky' },
    { name: 'custom', label: 'custom colours', type: 'bool', default: false },
    { name: 'accent', label: '--lg-accent', type: 'select', options: ['#b4441f', '#7a3fb0', '#0f7a52', '#c22b1c'], default: '#b4441f' },
  ],
  render: (p) => (
    <Surface
      tone={p.custom ? undefined : (p.tone as Tone)}
      className="pg-stage"
      style={{ minHeight: 300, ...(p.custom ? ({ '--lg-ground-1': '#fdf1e7', '--lg-ground-2': '#f6cfa9', '--lg-ground-3': '#e08c62', '--lg-accent': s(p.accent), '--lg-thread': s(p.accent) } as CSSProperties) : {}) }}
    >
      <div className="pg-center">
        <Toggle shape="round" defaultPressed aria-label="Mute" onContent={<Icon name="silent" />}>
          <Icon name="sound" />
        </Toggle>
        <Button>Edit clip</Button>
        <div style={{ width: 160 }}>
          <Slider label="Volume" defaultValue={40} />
        </div>
      </div>
    </Surface>
  ),
  react: (p) =>
    el(
      'Surface',
      p.custom
        ? [['style', `{{ '--lg-ground-1': '#fdf1e7', '--lg-ground-2': '#f6cfa9', '--lg-ground-3': '#e08c62', '--lg-accent': '${p.accent}' }}`]]
        : [['tone', s(p.tone), 'sky']],
      '<Button>Edit clip</Button>',
    ),
  astro: (p) =>
    el(
      'Surface',
      p.custom ? [['style', `--lg-ground-1:#fdf1e7;--lg-ground-2:#f6cfa9;--lg-ground-3:#e08c62;--lg-accent:${p.accent}`]] : [['tone', s(p.tone), 'sky']],
      '<Button>Edit clip</Button>',
    ),
};

const group: Spec = {
  controls: [
    { name: 'merge', type: 'number', min: 0, max: 60, default: 10 },
    { name: 'direction', type: 'enum', options: ['row', 'column'], default: 'row' },
    { name: 'set', label: 'controls (swap to morph)', type: 'enum', options: ['edit', 'share'], default: 'edit' },
    { name: 'hideUndo', label: 'hide Undo', type: 'bool', default: false },
    { name: 'flood', type: 'bool', default: false },
  ],
  render: (p) => (
    <Stage p={p}>
      <Group merge={n(p.merge)} direction={p.direction as 'row' | 'column'} flood={b(p.flood)}>
        <Button key="play" shape="round" anchor aria-label="Play">
          <Icon name="play" size={20} />
        </Button>
        {p.set === 'share'
          ? [
              <Button key="share" shape="round" aria-label="Share">
                <Icon name="share" />
              </Button>,
              <Button key="save">Save video</Button>,
            ]
          : [
              <Button key="undo" shape="round" hidden={b(p.hideUndo)} aria-label="Undo">
                <Icon name="undo" />
              </Button>,
              <Button key="edit">Edit clip</Button>,
            ]}
      </Group>
    </Stage>
  ),
  react: (p) =>
    el(
      'Group',
      [['merge', n(p.merge), 10], ['direction', s(p.direction), 'row'], ['flood', b(p.flood), false]],
      p.set === 'share'
        ? lines(
            el('Button', [['shape', 'round'], ['anchor', true], ['aria-label', 'Play']], icon('play')),
            '{/* Swap the children and the glass morphs from one set to the other. */}',
            el('Button', [['shape', 'round'], ['aria-label', 'Share']], icon('share')),
            '<Button>Save video</Button>',
          )
        : lines(
            el('Button', [['shape', 'round'], ['anchor', true], ['aria-label', 'Play']], icon('play')),
            el('Button', [['shape', 'round'], ['hidden', p.hideUndo ? '{!canUndo}' : undefined], ['aria-label', 'Undo']], icon('undo')),
            '<Button>Edit clip</Button>',
          ),
    ),
  astro: (p) =>
    el(
      'Group',
      [['merge', n(p.merge), 10], ['direction', s(p.direction), 'row'], ['flood', b(p.flood), false]],
      lines(
        el('Button', [['shape', 'round'], ['anchor', true], ['aria-label', 'Play']], icon('play')),
        el('Button', [['shape', 'round'], ['hidden', b(p.hideUndo), false], ['aria-label', 'Undo']], icon('undo')),
        '<Button>Edit clip</Button>',
      ),
    ),
};

// Search by meaning and the icon groups come from the library (findIcons, ICON_GROUPS). Read through the
// module namespace, so the page still works with a build of the library that doesn't have them yet.
type IconMeta = { tags?: readonly string[]; group?: string };
const lib = liquidglass as unknown as { findIcons?: (q: string) => IconName[]; ICON_GROUPS?: readonly string[] };
const meta = (n: IconName): IconMeta => ICONS[n] as IconMeta;
const findIcons = (q: string): IconName[] => {
  if (lib.findIcons) return lib.findIcons(q);
  const words = q.toLowerCase().split(/\s+/).filter(Boolean);
  return (Object.keys(ICONS) as IconName[]).filter((n) => words.every((w) => n.includes(w)));
};
const ICON_GROUPS: readonly string[] = lib.ICON_GROUPS ?? ['Icons'];
const groupOf = (n: IconName): string => meta(n).group ?? 'Icons';

/** Every icon, to search by what it means (its name and tags) and to pick from. */
function IconBrowser({ current, pick }: { current: string; pick: (name: string) => void }) {
  const [query, setQuery] = useState('');
  const names = Object.keys(ICONS) as IconName[];
  const found = useMemo(() => findIcons(query), [query]);
  const searching = query.trim() !== '';
  const groups = searching
    ? [{ title: found.length === 1 ? '1 icon' : `${found.length} icons`, items: found }]
    : ICON_GROUPS.map((g) => ({ title: g, items: names.filter((n) => groupOf(n) === g) })).filter((g) => g.items.length);
  const tags = (meta(current as IconName)?.tags ?? []).join(', ');
  return (
    <div className="icon-browser">
      <div className="icon-current">
        <Icon name={current as IconName} size={40} />
        <div>
          <strong>{current}</strong>
          {tags && <span>{tags}</span>}
        </div>
      </div>
      <label className="icon-search">
        <Icon name="search" size={18} />
        <input className="lg-input" type="search" placeholder="Search by meaning: delete, sound, settings…" value={query} onChange={(e) => setQuery(e.target.value)} aria-label="Search icons by name or meaning" />
      </label>
      <div className="icon-results" role="region" aria-label="Icons">
        {groups.map((g) => (
          <section key={g.title}>
            <h4>{g.title}</h4>
            <ul>
              {g.items.map((n) => (
                <li key={n}>
                  <button type="button" aria-pressed={n === current} title={(meta(n).tags ?? []).join(', ')} onClick={() => pick(n)}>
                    <Icon name={n} size={24} />
                    <span>{n}</span>
                  </button>
                </li>
              ))}
            </ul>
          </section>
        ))}
        {searching && !found.length && <p className="icon-none">No icon means “{query}”. Try another word, such as “remove” or “gear”.</p>}
      </div>
    </div>
  );
}

const iconSpec: Spec = {
  controls: [
    // Chosen in the icon grid in the preview, so no field for it in the form.
    { name: 'name', type: 'select', options: Object.keys(ICONS), default: 'play', hidden: true },
    { name: 'size', type: 'number', min: 12, max: 64, default: 22 },
  ],
  render: (p, set) => (
    <div className="pg-stage pg-plain icon-stage">
      <div className="pg-center icon-preview">
        <Icon name={p.name as IconName} size={n(p.size)} />
      </div>
      <IconBrowser current={s(p.name)} pick={(name) => set({ name })} />
    </div>
  ),
  react: (p) => el('Icon', [['name', s(p.name)], ['size', n(p.size), 22]]),
  astro: (p) => el('Icon', [['name', s(p.name)], ['size', n(p.size), 22]]),
};

// ---------- Buttons ----------

const buttonControls = [
  { name: 'label', type: 'text', default: 'Edit clip' },
  { name: 'icon', type: 'select', options: ICON_NAMES, default: 'none' },
  { name: 'shape', type: 'enum', options: ['pill', 'round'], default: 'pill' },
  { name: 'size', type: 'enum', options: ['xs', 'sm', 'md', 'lg'], default: 'md' },
  { name: 'kind', type: 'enum', options: ['glass', 'frost', 'clear'], default: 'glass' },
  { name: 'pale', type: 'bool', default: false },
  { name: 'disabled', type: 'bool', default: false },
  background,
] as const;
const buttonAttrs = (p: Props): [string, string | boolean | number | undefined, (string | boolean | number)?][] => [
  ['shape', s(p.shape), 'pill'],
  ['size', s(p.size), 'md'],
  ['kind', s(p.kind), 'glass'],
  ['pale', b(p.pale), false],
  ['disabled', b(p.disabled), false],
  ['aria-label', p.shape === 'round' ? s(p.label) : undefined],
];
const buttonInner = (p: Props): string => (p.shape === 'round' ? icon(asIcon(p.icon) ?? 'play') : lines(icon(s(p.icon), 20), s(p.label)).replace('\n', ''));
const button: Spec = {
  controls: [...buttonControls],
  render: (p) => (
    <Stage p={p}>
      <Button shape={p.shape as 'pill'} size={p.size as 'md'} kind={p.kind as 'glass'} pale={b(p.pale)} disabled={b(p.disabled)} aria-label={p.shape === 'round' ? s(p.label) : undefined}>
        {p.shape === 'round' ? (
          <Icon name={asIcon(p.icon) ?? 'play'} />
        ) : (
          <>
            {asIcon(p.icon) && <Icon name={asIcon(p.icon) as IconName} size={20} />}
            {s(p.label)}
          </>
        )}
      </Button>
    </Stage>
  ),
  react: (p) => el('Button', buttonAttrs(p), buttonInner(p)),
  astro: (p) => el('Button', buttonAttrs(p), buttonInner(p)),
};

const toggle: Spec = {
  controls: [
    { name: 'label', type: 'text', default: 'Mute' },
    { name: 'icon', type: 'select', options: ICON_NAMES, default: 'sound' },
    { name: 'onIcon', label: 'on icon', type: 'select', options: ICON_NAMES, default: 'silent' },
    { name: 'shape', type: 'enum', options: ['round', 'pill'], default: 'round' },
    { name: 'size', type: 'enum', options: ['xs', 'sm', 'md', 'lg'], default: 'md' },
    { name: 'pressed', label: 'pressed', type: 'bool', default: true },
    { name: 'neverFill', label: 'no fill', type: 'bool', default: false },
    background,
  ],
  render: (p) => {
    const round = p.shape === 'round';
    const off = (
      <>
        {asIcon(p.icon) && <Icon name={asIcon(p.icon) as IconName} size={round ? 22 : 20} />}
        {!round && s(p.label)}
      </>
    );
    const on = asIcon(p.onIcon) ? (
      <>
        <Icon name={asIcon(p.onIcon) as IconName} size={round ? 22 : 20} />
        {!round && s(p.label)}
      </>
    ) : undefined;
    return (
      <Stage p={p}>
        <Toggle
          key={`${p.pressed}`}
          shape={p.shape as 'round'}
          size={p.size as 'md'}
          defaultPressed={b(p.pressed)}
          fill={p.neverFill ? false : undefined}
          aria-label={round ? s(p.label) : undefined}
          onContent={on}
        >
          {off}
        </Toggle>
      </Stage>
    );
  },
  react: (p) => {
    const round = p.shape === 'round';
    return el(
      'Toggle',
      [
        ['shape', s(p.shape), 'pill'],
        ['size', s(p.size), 'md'],
        ['aria-label', round ? s(p.label) : undefined],
        ['fill', p.neverFill ? false : undefined],
        ['pressed', '{muted}'],
        ['onPressedChange', '{setMuted}'],
        ['onContent', asIcon(p.onIcon) ? `{${icon(s(p.onIcon))}}` : undefined],
      ],
      round ? icon(s(p.icon)) : `${icon(s(p.icon), 20)}${s(p.label)}`,
    );
  },
  astro: (p) => {
    const round = p.shape === 'round';
    return el(
      'Toggle',
      [
        ['shape', s(p.shape), 'pill'],
        ['size', s(p.size), 'md'],
        ['aria-label', round ? s(p.label) : undefined],
        ['fill', p.neverFill ? false : undefined],
        ['pressed', b(p.pressed), false],
      ],
      lines(round ? icon(s(p.icon)) : `${icon(s(p.icon), 20)}${s(p.label)}`, asIcon(p.onIcon) && `<Icon name="${p.onIcon}" slot="on" />`),
    );
  },
};

const confirm: Spec = {
  controls: [
    { name: 'label', type: 'text', default: 'Delete this clip' },
    { name: 'shape', type: 'enum', options: ['round', 'pill'], default: 'round' },
    { name: 'confirmLabel', type: 'text', default: 'Delete?' },
    { name: 'wait', label: 'wait (ms)', type: 'number', min: 1000, max: 8000, step: 500, default: 3500 },
    background,
  ],
  render: (p) => (
    <Stage p={p}>
      <ConfirmButton shape={p.shape as 'round'} confirmLabel={s(p.confirmLabel)} wait={n(p.wait)} aria-label={p.shape === 'round' ? s(p.label) : undefined}>
        <Icon name="trash" size={p.shape === 'round' ? 22 : 20} />
        {p.shape === 'pill' && s(p.label)}
      </ConfirmButton>
    </Stage>
  ),
  react: (p) =>
    el(
      'ConfirmButton',
      [
        ['shape', s(p.shape), 'pill'],
        ['aria-label', p.shape === 'round' ? s(p.label) : undefined],
        ['confirmLabel', s(p.confirmLabel), 'Delete?'],
        ['wait', n(p.wait), 3500],
        ['onConfirm', '{remove}'],
      ],
      p.shape === 'round' ? icon('trash') : `${icon('trash', 20)}${s(p.label)}`,
    ),
  astro: (p) =>
    lines(
      el(
        'ConfirmButton',
        [
          ['id', 'remove'],
          ['shape', s(p.shape), 'pill'],
          ['aria-label', p.shape === 'round' ? s(p.label) : undefined],
          ['confirmLabel', s(p.confirmLabel), 'Delete?'],
          ['wait', n(p.wait), 3500],
        ],
        p.shape === 'round' ? icon('trash') : `${icon('trash', 20)}${s(p.label)}`,
      ),
      "<script>document.getElementById('remove').addEventListener('lg-confirm', remove);</script>",
    ),
};

const progress: Spec = {
  controls: [
    { name: 'label', type: 'text', default: 'Save video' },
    { name: 'state', type: 'enum', options: ['rest', 'busy', 'done'], default: 'busy' },
    { name: 'progress', type: 'number', min: 0, max: 100, default: 45, unit: '%' },
    { name: 'size', type: 'enum', options: ['xs', 'sm', 'md', 'lg'], default: 'md' },
    { name: 'doneLabel', type: 'text', default: 'Saved' },
  ],
  render: (p) => {
    const value = p.state === 'rest' ? null : p.state === 'done' ? 'done' : n(p.progress) / 100;
    return (
      <Stage p={p}>
        <ProgressButton
          progress={value}
          size={p.size as 'md'}
          doneLabel={
            <>
              <Icon name="tick" size={20} />
              {s(p.doneLabel)}
            </>
          }
        >
          {s(p.label)}
        </ProgressButton>
      </Stage>
    );
  },
  react: (p) =>
    lines(
      `// null at rest, 0 to 1 while saving, 'done' when finished`,
      `const progress = ${p.state === 'rest' ? 'null' : p.state === 'done' ? "'done'" : (n(p.progress) / 100).toFixed(2)};`,
      '',
      el('ProgressButton', [['progress', '{progress}'], ['size', s(p.size), 'md'], ['doneLabel', s(p.doneLabel), 'Saved'], ['onClick', '{save}']], s(p.label)),
    ),
  astro: (p) =>
    lines(
      el('ProgressButton', [['id', 'save'], ['size', s(p.size), 'md'], ['doneLabel', s(p.doneLabel), 'Saved']], s(p.label)),
      '<script>',
      "  import { setProgress } from '@ignaciocabeza/liquidglass';",
      `  setProgress(document.getElementById('save'), ${p.state === 'rest' ? 'null' : p.state === 'done' ? "'done'" : (n(p.progress) / 100).toFixed(2)});`,
      '</script>',
    ),
};

// ---------- Menus ----------

const ITEMS = ['Video', 'Text', 'Picture', 'Music'];
const expand: Spec = {
  controls: [
    { name: 'replace', label: 'replace', type: 'bool', default: false },
    { name: 'trigger', label: 'trigger label', type: 'text', default: 'Edit clip' },
    { name: 'items', type: 'number', min: 1, max: 4, default: 3 },
    { name: 'open', label: 'open', type: 'bool', default: false },
    { name: 'merge', type: 'number', min: 0, max: 40, default: 10 },
    background,
  ],
  render: (p) => {
    const items = ITEMS.slice(0, n(p.items));
    return (
      <Stage p={p}>
        <Expand
          key={`${p.replace}${p.open}`}
          merge={n(p.merge)}
          defaultOpen={b(p.open)}
          replace={b(p.replace)}
          triggerShape={p.replace ? 'pill' : 'round'}
          trigger={p.replace ? s(p.trigger) : <Icon name="add" className="lg-plus" />}
          triggerLabel={p.replace ? undefined : 'Add'}
        >
          {items.map((i) => (
            <Button key={i}>{i}</Button>
          ))}
          {p.replace && <Button closes>Done</Button>}
        </Expand>
      </Stage>
    );
  },
  react: (p) =>
    el(
      'Expand',
      p.replace
        ? [['trigger', s(p.trigger)], ['triggerShape', 'pill'], ['replace', true], ['defaultOpen', b(p.open), false], ['merge', n(p.merge), 10]]
        : [['trigger', '{<Icon name="add" className="lg-plus" />}'], ['triggerLabel', 'Add'], ['defaultOpen', b(p.open), false], ['merge', n(p.merge), 10]],
      lines(...ITEMS.slice(0, n(p.items)).map((i) => `<Button>${i}</Button>`), p.replace && '<Button closes>Done</Button>'),
    ),
  astro: (p) =>
    el(
      'Expand',
      p.replace ? [['triggerShape', 'pill'], ['replace', true], ['open', b(p.open), false], ['merge', n(p.merge), 10]] : [['triggerLabel', 'Add'], ['open', b(p.open), false], ['merge', n(p.merge), 10]],
      lines(
        p.replace ? `<span slot="trigger">${p.trigger}</span>` : '<span slot="trigger" class="lg-plus"><Icon name="add" /></span>',
        ...ITEMS.slice(0, n(p.items)).map((i) => `<Button item>${i}</Button>`),
        p.replace && '<Button item close>Done</Button>',
      ),
    ),
};

const MENU = ['Download it again', 'Start again', 'Help', 'Share', 'Settings'];
function PopoverPreview({ p, set }: { p: Props; set: (patch: Props) => void }) {
  return (
    <Surface className="pg-stage" style={{ minHeight: 340, padding: 18, alignContent: p.position === 'top' ? 'start' : 'end', justifyItems: p.align === 'end' ? 'end' : 'start' }}>
      <Popover
        key={s(p.position)}
        open={b(p.open)}
        onOpenChange={(open) => {
          if (!open && pressedInControls()) return;
          set({ open });
        }}
        side={p.side as 'auto'}
        align={p.align as 'end'}
        kind={p.kind as 'frost'}
        label="Menu"
      >
        {MENU.slice(0, n(p.items)).map((i) => (
          <MenuItem key={i}>{i}</MenuItem>
        ))}
      </Popover>
    </Surface>
  );
}
const popover: Spec = {
  controls: [
    { name: 'position', label: 'button position', type: 'enum', options: ['top', 'bottom'], default: 'bottom' },
    { name: 'side', type: 'enum', options: ['auto', 'top', 'bottom'], default: 'auto' },
    { name: 'align', type: 'enum', options: ['end', 'start'], default: 'end' },
    { name: 'kind', type: 'enum', options: ['frost', 'glass'], default: 'frost' },
    { name: 'items', type: 'number', min: 1, max: 5, default: 3 },
    { name: 'open', label: 'open', type: 'bool', default: true },
  ],
  render: (p, set) => <PopoverPreview p={p} set={set} />,
  react: (p) =>
    el(
      'Popover',
      [['label', 'Menu'], ['side', s(p.side), 'auto'], ['align', s(p.align), 'end'], ['kind', s(p.kind), 'frost']],
      lines(...MENU.slice(0, n(p.items)).map((i) => `<MenuItem>${i}</MenuItem>`)),
    ),
  astro: (p) =>
    el(
      'Popover',
      [['label', 'Menu'], ['side', s(p.side), 'auto'], ['align', s(p.align), 'end'], ['kind', s(p.kind), 'frost']],
      lines(...MENU.slice(0, n(p.items)).map((i) => `<MenuItem>${i}</MenuItem>`)),
    ),
};

const FONTS = [
  ['Rounded', '"M PLUS Rounded 1c"', 17],
  ['Clean', '"DM Sans"', 17],
  ['Classic', 'Lora', 17],
  ['Poster', 'Anton', 16],
  ['Handwritten', 'Caveat', 22],
] as const;
function ToolbarPreview({ p, set }: { p: Props; set: (patch: Props) => void }) {
  const [font, setFont] = useState(0);
  const [bold, setBold] = useState(true);
  const [italic, setItalic] = useState(false);
  const open = b(p.menuOpen);
  const f = FONTS[font] ?? FONTS[0];
  return (
    <Surface className="pg-stage" style={{ minHeight: 360, justifyItems: 'center', padding: 18, alignContent: p.position === 'top' ? 'start' : 'end' }}>
      <Toolbar
        key={s(p.position)}
        label="Text style"
        menuOpen={open}
        menuSide={p.menuSide as 'auto'}
        menu={FONTS.map(([name, family, size], i) => (
          <Tool key={name} checked={i === font} style={{ fontFamily: family, fontSize: size }} onClick={() => setFont(i)}>
            {name}
          </Tool>
        ))}
      >
        <Tool wide expanded={open} aria-label="Font" onClick={() => set({ menuOpen: !open })}>
          <span style={{ fontFamily: f[1] }}>{f[0]}</span>
          <Icon name="down" size={16} />
        </Tool>
        {p.bold && (
          <Tool pressed={bold} aria-label="Bold" onClick={() => setBold(!bold)}>
            <b>B</b>
          </Tool>
        )}
        {p.italic && (
          <Tool pressed={italic} aria-label="Italic" onClick={() => setItalic(!italic)}>
            <i style={{ fontFamily: 'Lora, serif', fontSize: 19 }}>I</i>
          </Tool>
        )}
      </Toolbar>
    </Surface>
  );
}
const toolbar: Spec = {
  controls: [
    { name: 'position', label: 'toolbar position', type: 'enum', options: ['top', 'bottom'], default: 'bottom' },
    { name: 'menuSide', type: 'enum', options: ['auto', 'top', 'bottom'], default: 'auto' },
    { name: 'menuOpen', label: 'menu open', type: 'bool', default: true },
    { name: 'bold', label: 'bold tool', type: 'bool', default: true },
    { name: 'italic', label: 'italic tool', type: 'bool', default: true },
  ],
  render: (p, set) => <ToolbarPreview p={p} set={set} />,
  react: (p) =>
    el(
      'Toolbar',
      [
        ['label', 'Text style'],
        ['menuOpen', '{open}'],
        ['menuSide', s(p.menuSide), 'auto'],
        ['menu', '{fonts.map((f) => (\n    <Tool key={f} checked={f === font} onClick={() => setFont(f)}>{f}</Tool>\n  ))}'],
      ],
      lines(
        '<Tool wide expanded={open} onClick={() => setOpen(!open)}>{font} <Icon name="down" size={16} /></Tool>',
        p.bold && '<Tool pressed={bold} aria-label="Bold" onClick={() => setBold(!bold)}><b>B</b></Tool>',
        p.italic && '<Tool pressed={italic} aria-label="Italic" onClick={() => setItalic(!italic)}><i>I</i></Tool>',
      ),
    ),
  astro: (p) =>
    el(
      'Toolbar',
      [['label', 'Text style'], ['menuOpen', b(p.menuOpen), false], ['menuSide', s(p.menuSide), 'auto']],
      lines(
        '<Tool wide menuTrigger>Rounded <Icon name="down" size={16} /></Tool>',
        p.bold && '<Tool toggle pressed aria-label="Bold"><b>B</b></Tool>',
        p.italic && '<Tool toggle aria-label="Italic"><i>I</i></Tool>',
        '<Fragment slot="menu">',
        ...FONTS.map(([name], i) => `  <Tool radio${i === 0 ? ' checked' : ''} value="${name.toLowerCase()}">${name}</Tool>`),
        '</Fragment>',
      ),
    ),
};

const NAV_LINKS = ['Home', 'Pricing', 'Blog', 'About'];
const NAV_MENU = ['Video editor', 'Music player', 'Photo editor'];
function navItems(p: Props): { label: string; href: string; current?: boolean; items?: { label: string; href: string; current?: boolean }[] }[] {
  const links = NAV_LINKS.slice(0, n(p.links)).map((label, i) => ({ label, href: `/${label.toLowerCase()}`, current: p.current === 'link' && i === 0 }));
  if (!p.menu) return links;
  const menu = { label: 'Examples', href: '', items: NAV_MENU.map((label, i) => ({ label, href: `/${label.split(' ')[0]?.toLowerCase()}`, current: p.current === 'menu link' && i === 0 })) };
  return [...links.slice(0, 1), menu, ...links.slice(1)];
}
const navCode = (p: Props, astro: boolean): string => {
  const rows = navItems(p).map((i) => {
    const cur = i.current ? ', current: true' : '';
    if (!i.items) return `    { label: '${i.label}', href: '${i.href}'${cur} },`;
    return [`    {`, `      label: '${i.label}',`, `      items: [`, ...i.items.map((l) => `        { label: '${l.label}', href: '${l.href}'${l.current ? ', current: true' : ''} },`), `      ],`, `    },`].join('\n');
  });
  const attrs: [string, string | undefined][] = [['label', 'Main'], ['tone', p.tone !== 'pale' ? s(p.tone) : undefined], ['marker', p.marker !== 'fill' ? s(p.marker) : undefined]];
  const head = attrs.filter((a) => a[1]).map(([k, v]) => `  ${k}="${v}"`);
  const style = n(p.height) !== 48 ? (astro ? `  style="--lg-nav-h: ${p.height}px"` : `  style={{ '--lg-nav-h': '${p.height}px' }}`) : null;
  return ['<Nav', ...head, ...(style ? [style] : []), '  items={[', ...rows, '  ]}', '/>'].join('\n');
};
const nav: Spec = {
  controls: [
    { name: 'links', type: 'number', min: 1, max: 4, default: 3 },
    { name: 'menu', label: 'menu', type: 'bool', default: true },
    { name: 'current', label: 'current page', type: 'enum', options: ['link', 'menu link', 'none'], default: 'link' },
    { name: 'marker', type: 'enum', options: ['fill', 'glass', 'text'], default: 'fill' },
    { name: 'height', label: '--lg-nav-h', type: 'number', min: 36, max: 60, default: 48, unit: 'px' },
    { name: 'tone', type: 'enum', options: ['pale', 'sky', 'dusk', 'mint', 'night'], default: 'pale' },
  ],
  render: (p) => (
    // Links in the preview go nowhere.
    // biome-ignore lint/a11y/noStaticElementInteractions: only stops the preview's links from navigating
    <div className="pg-stage pg-plain" style={{ minHeight: 340, padding: 24, justifyItems: 'center', alignContent: 'start' }} onClickCapture={(e) => (e.target as HTMLElement).closest('a') && e.preventDefault()}>
      <Nav
        key={`${p.tone}${p.marker}`}
        marker={p.marker as 'fill'}
        label="Main"
        tone={p.tone === 'pale' ? undefined : (p.tone as Tone)}
        items={navItems(p).map((i) => (i.items ? { label: i.label, items: i.items } : i))}
        style={{ '--lg-nav-h': `${p.height}px` } as CSSProperties}
      />
    </div>
  ),
  react: (p) => navCode(p, false),
  astro: (p) => navCode(p, true),
};

const SIDE = [
  { title: 'Start', items: ['Overview', 'Install', 'Theming'] },
  { title: 'Buttons', items: ['Button', 'Toggle', 'Confirm', 'Progress'] },
  { title: 'Menus', items: ['Expand', 'Popover', 'Toolbar', 'Nav'] },
];
/** The links that stay as tabs in the compact (tab bar) form, with their icons. */
const TABS: Record<string, IconName> = { Overview: 'home', Install: 'down', Theming: 'sliders', Button: 'plate' };
const sideSections = (p: Props) =>
  SIDE.slice(0, n(p.sections)).map((s, si) => ({
    title: p.titles ? s.title : undefined,
    items: s.items.map((label, i) => ({ label, href: `/${label.toLowerCase()}`, icon: p.icons ? TABS[label] : undefined, tab: label in TABS ? true : undefined, current: p.current === 'second' ? si === 0 && i === 1 : p.current === 'first' && si === 0 && i === 0 })),
  }));
const sideCode = (p: Props, astro: boolean): string => {
  const rows = sideSections(p).map((s) =>
    [`    {`, ...(s.title ? [`      title: '${s.title}',`] : []), `      items: [`, ...s.items.map((l) => `        { label: '${l.label}', href: '${l.href}'${l.icon ? `, icon: '${l.icon}'` : ''}${l.tab ? ', tab: true' : ''}${l.current ? ', current: true' : ''} },`), `      ],`, `    },`].join('\n'),
  );
  const ground = p.ground === 'glass' ? '  material="regular"' : p.ground === 'page' ? '  ground="#f4f7f9"' : `  tone="${p.ground}"`;
  return ['<SideNav', '  label="Docs"', ground, ...(p.compact ? [astro ? '  compact' : '  compact={isNarrow}'] : []), ...(p.marker !== 'fill' ? [`  marker="${p.marker}"`] : []), ...(n(p.height) !== 320 ? [astro ? `  style="height: ${p.height}px"` : `  style={{ height: ${p.height} }}`] : []), '  sections={[', ...rows, '  ]}', '/>'].join('\n');
};
const sideNavSpec: Spec = {
  controls: [
    { name: 'sections', type: 'number', min: 1, max: 3, default: 3 },
    { name: 'titles', label: 'section titles', type: 'bool', default: true },
    { name: 'compact', label: 'compact (tab bar)', type: 'bool', default: false },
    { name: 'icons', type: 'bool', default: true },
    { name: 'current', label: 'current page', type: 'enum', options: ['first', 'second', 'none'], default: 'second' },
    { name: 'marker', type: 'enum', options: ['fill', 'glass', 'text'], default: 'fill' },
    { name: 'height', type: 'number', min: 200, max: 420, step: 10, default: 320, unit: 'px' },
    // glass: the sidebar frosts what is behind it (material), like the docs' own sidebar.
    { name: 'ground', type: 'enum', options: ['glass', 'page', 'sky', 'mint', 'night'], default: 'glass' },
  ],
  render: (p) => (
    // biome-ignore lint/a11y/noStaticElementInteractions: only stops the preview's links from navigating
    <div className="pg-stage pg-plain" style={{ minHeight: 460, placeItems: 'center' }} onClickCapture={(e) => (e.target as HTMLElement).closest('a') && e.preventDefault()}>
      <SideNav
        key={`${p.ground}${p.sections}${p.titles}${p.marker}`}
        marker={p.marker as 'fill'}
        label="Docs"
        ground={p.ground === 'page' ? 'var(--doc-page)' : undefined}
        tone={p.ground === 'page' || p.ground === 'glass' ? undefined : (p.ground as Tone)}
        material={p.ground === 'glass' ? 'regular' : undefined}
        sections={sideSections(p)}
        compact={Boolean(p.compact)}
        className="pg-sidenav"
        style={{ '--pg-h': `${n(p.height)}px` } as CSSProperties}
      />
    </div>
  ),
  react: (p) => sideCode(p, false),
  astro: (p) => sideCode(p, true),
};

const COMMANDS = [
  { label: 'New video', hint: 'Action', value: 'new', keywords: 'create start' },
  { label: 'Open recent', hint: 'Action', value: 'recent', keywords: 'last files' },
  { label: 'Export', hint: '⌘E', value: 'export', keywords: 'save download' },
  { label: 'Settings', hint: 'Page', value: 'settings', keywords: 'preferences options' },
  { label: 'Help', hint: 'Page', value: 'help', keywords: 'support docs' },
  { label: 'Dark theme', hint: 'Theme', value: 'dark', keywords: 'night theme', searchOnly: true },
];
function CommandPreview({ p }: { p: Props }) {
  const [open, setOpen] = useState(false);
  const [chose, setChose] = useState('');
  return (
    <div className="pg-stage pg-plain" style={{ minHeight: 260, placeItems: 'center' }}>
      <div style={{ display: 'grid', gap: 12, justifyItems: 'center' }}>
        <PlainButton tone="accent" onClick={() => setOpen(true)}>
          Open the menu
        </PlainButton>
        {chose && <span className="pg-note">Chose: {chose}</span>}
      </div>
      <CommandMenu
        open={open}
        onOpenChange={setOpen}
        items={COMMANDS.slice(0, n(p.items)).concat(p.searchOnly ? [COMMANDS[5] as (typeof COMMANDS)[number]] : [])}
        onSelect={(value) => setChose(value)}
        placeholder={s(p.placeholder)}
        label="Commands"
      />
    </div>
  );
}
const commandItems = (p: Props): string[] =>
  COMMANDS.slice(0, n(p.items))
    .concat(p.searchOnly ? [COMMANDS[5] as (typeof COMMANDS)[number]] : [])
    .map((c) => `{ label: '${c.label}', hint: '${c.hint}', value: '${c.value}', keywords: '${c.keywords}'${'searchOnly' in c && c.searchOnly ? ', searchOnly: true' : ''} }`);
const commandSpec: Spec = {
  controls: [
    { name: 'items', type: 'number', min: 1, max: 5, default: 5 },
    { name: 'searchOnly', label: 'search-only item', type: 'bool', default: true },
    { name: 'placeholder', type: 'text', default: 'Search commands' },
    { name: 'shortcut', label: '⌘K shortcut', type: 'bool', default: true },
  ],
  render: (p) => <CommandPreview p={p} />,
  react: (p) =>
    lines(
      'const [open, setOpen] = useState(false);',
      '',
      '<Button onClick={() => setOpen(true)}>Search</Button>',
      el(
        'CommandMenu',
        [
          ['open', '{open}'],
          ['onOpenChange', '{setOpen}'],
          ['shortcut', b(p.shortcut), false],
          ['placeholder', s(p.placeholder), 'Search'],
          ['onSelect', '{(value) => run(value)}'],
          ['items', `{[\n    ${commandItems(p).join(',\n    ')},\n  ]}`],
        ],
      ),
    ),
  astro: (p) =>
    lines(
      '<PlainButton data-lg-command="commands">Search</PlainButton>',
      el(
        'CommandMenu',
        [
          ['id', 'commands'],
          ['shortcut', b(p.shortcut), false],
          ['placeholder', s(p.placeholder), 'Search'],
          ['items', `{[\n    ${commandItems(p).join(',\n    ')},\n  ]}`],
        ],
      ),
      "<script>document.getElementById('commands').addEventListener('lg-select', (e) => run(e.detail.value));</script>",
    ),
};

const segmented: Spec = {
  controls: [
    { name: 'options', label: 'options (comma separated)', type: 'text', default: '720p, 1080p, 4K' },
    { name: 'shapes', label: 'video shapes', type: 'bool', default: false },
    { name: 'size', type: 'enum', options: ['xs', 'sm', 'md', 'lg'], default: 'md' },
    { name: 'tray', type: 'bool', default: true },
    { name: 'asTabs', label: 'as tabs', type: 'bool', default: false },
    tones,
  ],
  render: (p) => {
    const opts = p.shapes
      ? [
          { value: '16:9', label: '16:9', thumb: [66, 38] as [number, number] },
          { value: '1:1', label: '1:1', thumb: [50, 50] as [number, number] },
          { value: '9:16', label: '9:16', thumb: [38, 62] as [number, number] },
        ]
      : s(p.options)
          .split(',')
          .map((o) => o.trim())
          .filter(Boolean)
          .map((o) => ({ value: o, label: o }));
    const light = { '--lg-ground-1': '#f4f7f9', '--lg-ground-2': '#eaf1f6', '--lg-ground-3': '#dde9f1' } as CSSProperties;
    return (
      <Surface tone={p.asTabs ? undefined : (p.tone as Tone)} className="pg-stage" style={{ minHeight: 300, ...(p.asTabs ? light : {}) }}>
        <div className="pg-center">
          <Segmented key={opts.map((o) => o.value).join()} label="Choose" options={opts} tray={b(p.tray)} size={s(p.size) as 'xs' | 'sm' | 'md' | 'lg'} />
        </div>
      </Surface>
    );
  },
  react: (p) => {
    const opts = p.shapes
      ? ["{ value: '16:9', label: '16:9', thumb: [66, 38] }", "{ value: '1:1', label: '1:1', thumb: [50, 50] }", "{ value: '9:16', label: '9:16', thumb: [38, 62] }"]
      : s(p.options).split(',').map((o) => o.trim()).filter(Boolean).map((o) => `{ value: '${o}', label: '${o}' }`);
    return onSurface(el('Segmented', [['label', 'Choose'], ['value', '{value}'], ['onValueChange', '{setValue}'], ['size', s(p.size), 'md'], ['tray', b(p.tray), true], ['options', `{[\n    ${opts.join(',\n    ')},\n  ]}`]]), p);
  },
  astro: (p) => {
    const opts = p.shapes
      ? ["{ value: '16:9', label: '16:9', thumb: [66, 38] }", "{ value: '1:1', label: '1:1', thumb: [50, 50] }", "{ value: '9:16', label: '9:16', thumb: [38, 62] }"]
      : s(p.options).split(',').map((o) => o.trim()).filter(Boolean).map((o) => `{ value: '${o}', label: '${o}' }`);
    return onSurface(el('Segmented', [['label', 'Choose'], ['size', s(p.size), 'md'], ['tray', b(p.tray), true], ['options', `{[\n    ${opts.join(',\n    ')},\n  ]}`]]), p);
  },
};

// ---------- Inputs ----------

function SwitchPreview({ p }: { p: Props }) {
  const [on, setOn] = useState(Boolean(p.checked));
  return (
    <Stage p={p}>
      <label style={{ display: 'flex', alignItems: 'center', gap: 14, fontWeight: 700 }}>
        <Switch checked={on} onCheckedChange={setOn} disabled={Boolean(p.disabled)} />
        {s(p.label)} · {on ? 'on' : 'off'}
      </label>
    </Stage>
  );
}

const switchSpec: Spec = {
  controls: [
    { name: 'label', type: 'text', default: 'Wi-Fi' },
    { name: 'checked', label: 'starts on', type: 'bool', default: true },
    { name: 'disabled', type: 'bool', default: false },
    tones,
  ],
  render: (p) => <SwitchPreview key={`${p.checked}`} p={p} />,
  react: (p) =>
    onSurface(
      lines('<label>', `  ${el('Switch', [['checked', '{wifi}'], ['onCheckedChange', '{setWifi}'], ['disabled', p.disabled, false]], null, '  ')}`, `  ${s(p.label)}`, '</label>'),
      p,
    ),
  astro: (p) =>
    onSurface(
      lines('<label>', `  ${el('Switch', [['checked', p.checked, false], ['disabled', p.disabled, false]], null, '  ')}`, `  ${s(p.label)}`, '</label>'),
      p,
    ),
};

const slider: Spec = {
  controls: [
    { name: 'label', type: 'text', default: 'Volume' },
    { name: 'value', type: 'number', min: 0, max: 100, default: 60 },
    { name: 'icon', type: 'select', options: ICON_NAMES, default: 'volume' },
    { name: 'knob', label: '--lg-knob', type: 'number', min: 28, max: 60, default: 46, unit: 'px' },
    { name: 'width', type: 'number', min: 160, max: 520, step: 10, default: 320, unit: 'px' },
    tones,
  ],
  render: (p, set) => (
    <Stage p={p}>
      <div style={{ width: n(p.width), '--lg-knob': `${p.knob}px` } as CSSProperties}>
        <Slider label={s(p.label)} value={n(p.value)} onValueChange={(v) => set({ value: v })} icon={asIcon(p.icon) ?? undefined} />
      </div>
    </Stage>
  ),
  react: (p) =>
    onSurface(
      el('Slider', [
        ['label', s(p.label)],
        ['icon', asIcon(p.icon) ?? undefined],
        ['value', '{volume}'],
        ['onValueChange', '{setVolume}'],
        ['style', n(p.knob) !== 46 ? `{{ '--lg-knob': '${p.knob}px' }}` : undefined],
      ]),
      p,
    ),
  astro: (p) =>
    onSurface(
      el('Slider', [
        ['label', s(p.label)],
        ['icon', asIcon(p.icon) ?? undefined],
        ['value', n(p.value), 50],
        ['class', n(p.knob) !== 46 ? 'small-knob' : undefined],
      ]),
      p,
    ),
};

function SelectPreview({ p }: { p: Props }) {
  const options = s(p.options).split(',').map((o) => o.trim()).filter(Boolean).map((o) => ({ value: o.toLowerCase(), label: o }));
  const [value, setValue] = useState(options[0]?.value ?? '');
  return (
    <Stage p={p} style={{ alignContent: 'start', paddingTop: 40 }}>
      <Select key={s(p.options) + s(p.marker)} marker={p.marker as 'fill'} label="Quality" tone={p.tone === 'sky' ? undefined : (p.tone as Tone)} options={options} value={value} onValueChange={setValue} />
    </Stage>
  );
}
const select: Spec = {
  controls: [
    { name: 'options', label: 'options (comma separated)', type: 'text', default: '720p, 1080p, 4K' },
    { name: 'marker', type: 'enum', options: ['check', 'fill', 'glass', 'text'], default: 'check' },
    tones,
  ],
  render: (p) => <SelectPreview p={p} />,
  react: (p) => {
    const opts = s(p.options).split(',').map((o) => o.trim()).filter(Boolean).map((o) => `{ value: '${o.toLowerCase()}', label: '${o}' }`);
    return el('Select', [['label', 'Quality'], ['tone', p.tone === 'sky' ? undefined : s(p.tone)], ['marker', s(p.marker), 'check'], ['value', '{quality}'], ['onValueChange', '{setQuality}'], ['options', `{[\n    ${opts.join(',\n    ')},\n  ]}`]]);
  },
  astro: (p) => {
    const opts = s(p.options).split(',').map((o) => o.trim()).filter(Boolean).map((o) => `{ value: '${o.toLowerCase()}', label: '${o}' }`);
    return el('Select', [['label', 'Quality'], ['tone', p.tone === 'sky' ? undefined : s(p.tone)], ['marker', s(p.marker), 'check'], ['options', `{[\n    ${opts.join(',\n    ')},\n  ]}`]]);
  },
};

function DropZonePreview({ p }: { p: Props }) {
  const [got, setGot] = useState('');
  return (
    <Stage p={p}>
      <div style={{ display: 'grid', gap: 12, justifyItems: 'center' }}>
        <DropZone label={s(p.label)} hint={s(p.hint)} accept={p.accept === 'any' ? undefined : s(p.accept)} multiple={b(p.multiple)} onFiles={(f) => setGot(f.map((x) => x.name).join(', '))} />
        {got && <span className="pg-note">{got}</span>}
      </div>
    </Stage>
  );
}
const dropzone: Spec = {
  controls: [
    { name: 'label', type: 'text', default: 'Choose videos' },
    { name: 'hint', type: 'text', default: 'or drop them here' },
    { name: 'accept', type: 'select', options: ['video/*', 'image/*', 'audio/*', 'any'], default: 'video/*' },
    { name: 'multiple', type: 'bool', default: true },
    tones,
  ],
  render: (p) => <DropZonePreview p={p} />,
  react: (p) => onSurface(el('DropZone', [['label', s(p.label), 'Choose files'], ['hint', s(p.hint), 'or drop them here'], ['accept', p.accept === 'any' ? undefined : s(p.accept)], ['multiple', b(p.multiple), true], ['onFiles', '{(files) => open(files)}']]), p),
  astro: (p) =>
    lines(
      onSurface(el('DropZone', [['label', s(p.label), 'Choose files'], ['hint', s(p.hint), 'or drop them here'], ['accept', p.accept === 'any' ? undefined : s(p.accept)], ['multiple', b(p.multiple), true]]), p),
      "<script>document.addEventListener('lg-files', (e) => open(e.detail.files));</script>",
    ),
};

const scrollArea: Spec = {
  controls: [
    { name: 'ground', type: 'enum', options: ['#ffffff', '#f4f7f9', 'tone'], default: '#ffffff' },
    { name: 'tone', type: 'enum', options: ['sky', 'dusk', 'mint', 'night'], default: 'mint' },
    { name: 'rows', type: 'number', min: 3, max: 60, default: 30 },
    { name: 'height', type: 'number', min: 160, max: 300, step: 10, default: 260, unit: 'px' },
    { name: 'radius', label: 'border-radius', type: 'number', min: 0, max: 36, default: 20, unit: 'px' },
    { name: 'edge', type: 'enum', options: ['soft', 'hard', 'dim', 'off'], default: 'soft' },
    { name: 'focusable', type: 'bool', default: true },
  ],
  render: (p) => (
    <div className="pg-stage pg-plain" style={{ minHeight: 320, display: 'grid', placeItems: 'center' }}>
      <ScrollArea
        focusable={b(p.focusable)}
        key={`${p.ground}${p.tone}`}
        edge={p.edge === 'off' ? false : (p.edge as 'soft')}
        ground={p.ground === 'tone' ? undefined : s(p.ground)}
        tone={p.ground === 'tone' ? (p.tone as Tone) : undefined}
        label="Clips"
        style={{ width: 'min(420px, 100%)', height: n(p.height), borderRadius: n(p.radius), boxShadow: '0 4px 18px rgb(36 94 145 / .12)' }}
      >
        <ul className="demo-rows">
          {Array.from({ length: n(p.rows) }, (_, i) => (
            <li key={i}>
              Clip {i + 1} · {(4 + ((i * 7) % 9)).toFixed(1)} s
            </li>
          ))}
        </ul>
      </ScrollArea>
    </div>
  ),
  react: (p) =>
    el(
      'ScrollArea',
      [
        ['ground', p.ground === 'tone' ? undefined : s(p.ground)],
        ['tone', p.ground === 'tone' ? s(p.tone) : undefined],
        ['label', 'Clips'],
        ['edge', p.edge === 'off' ? '{false}' : s(p.edge), 'soft'],
        ['focusable', b(p.focusable), true],
        ['style', `{{ height: ${p.height}, borderRadius: ${p.radius} }}`],
      ],
      '{clips.map((c) => <ClipRow key={c.id} clip={c} />)}',
    ),
  astro: (p) =>
    el(
      'ScrollArea',
      [
        ['ground', p.ground === 'tone' ? undefined : s(p.ground)],
        ['tone', p.ground === 'tone' ? s(p.tone) : undefined],
        ['label', 'Clips'],
        ['edge', p.edge === 'off' ? '{false}' : s(p.edge), 'soft'],
        ['focusable', b(p.focusable), true],
        ['style', `height:${p.height}px;border-radius:${p.radius}px`],
      ],
      '{clips.map((c) => <li>{c.name}</li>)}',
    ),
};

// ---------- Timeline ----------

const timeline: Spec = {
  controls: [
    { name: 'clips', type: 'number', min: 1, max: 6, default: 3 },
    { name: 'pictures', label: 'pictures', type: 'bool', default: true },
    { name: 'trim', type: 'bool', default: true },
    { name: 'time', label: 'time (s)', type: 'number', min: 0, max: 40, step: 0.5, default: 12 },
    tones,
  ],
  render: (p, set) => {
    const clips = Array.from({ length: n(p.clips) }, (_, i) => ({ id: i, length: [8, 13, 7, 9, 5, 11][i] ?? 8, max: ([8, 13, 7, 9, 5, 11][i] ?? 8) + 3, thumb: p.pictures ? img(['beach', 'hills', 'dusk'][i % 3] ?? 'beach') : undefined }));
    return (
      <Surface tone={p.tone as Tone} className="pg-stage" style={{ minHeight: 200, display: 'grid', alignContent: 'center', padding: '0 10px' }}>
        <Timeline clips={clips} time={n(p.time)} trim={b(p.trim)} onSeek={(t) => set({ time: Math.round(t * 2) / 2 })} />
      </Surface>
    );
  },
  react: (p) =>
    lines(
      'const clips = [',
      ...Array.from({ length: n(p.clips) }, (_, i) => `  { id: ${i + 1}, length: ${[8, 13, 7, 9, 5, 11][i]}${p.pictures ? `, thumb: '/${['beach', 'hills', 'dusk'][i % 3]}.jpg'` : ''} },`),
      '];',
      '',
      onSurface(el('Timeline', [['clips', '{clips}'], ['time', '{time}'], ['trim', b(p.trim), true], ['onSeek', '{setTime}'], ['onTrim', '{(index, length) => trim(index, length)}']]), p),
    ),
  astro: (p) =>
    onSurface(
      el('Timeline', [
        ['clips', `{[\n    ${Array.from({ length: n(p.clips) }, (_, i) => `{ id: ${i + 1}, length: ${[8, 13, 7, 9, 5, 11][i]}${p.pictures ? `, thumb: '/${['beach', 'hills', 'dusk'][i % 3]}.jpg'` : ''} }`).join(',\n    ')},\n  ]}`],
        ['time', n(p.time), 0],
        ['trim', b(p.trim), true],
      ]),
      p,
    ),
};

/** Lanes of threads, like objects on the editor's timeline: where each starts and how long it lasts, in %. */
const LANES = [
  { label: 'Our summer', icon: 'text', start: 0, length: 70 },
  { label: 'Slow morning', icon: 'music', start: 8, length: 86 },
  { label: 'Day one', icon: 'picture', start: 34, length: 30 },
  { label: 'Sticker', icon: 'heart', start: 58, length: 36 },
] as const;
function ThreadsPreview({ p }: { p: Props }) {
  const [chosen, setChosen] = useState<number | null>(null);
  const lanes = LANES.slice(0, n(p.threads)).map((l, i) => (i === 0 ? { ...l, label: s(p.label), icon: s(p.icon), length: n(p.width) } : l));
  return (
    <Surface tone={p.tone as Tone} className="pg-stage" style={{ minHeight: 220, alignContent: 'center', gap: 14, padding: '24px 24px' }}>
      {lanes.map((l, i) => (
        <div key={l.label + i} style={{ marginLeft: `${l.start}%`, width: `${Math.min(l.length, 100 - l.start)}%` }}>
          <Thread label={l.label} icon={asIcon(l.icon) ?? undefined} active={b(p.active) && i === 0} pressed={chosen === i} onClick={() => setChosen(chosen === i ? null : i)} style={{ width: '100%' }} />
        </div>
      ))}
    </Surface>
  );
}
const threadList = (p: Props): { label: string; icon: string; start: number; length: number }[] =>
  LANES.slice(0, n(p.threads)).map((l, i) => (i === 0 ? { ...l, label: s(p.label), icon: s(p.icon), length: n(p.width) } : { ...l }));
const thread: Spec = {
  controls: [
    { name: 'threads', type: 'number', min: 1, max: 4, default: 3 },
    { name: 'label', label: 'first label', type: 'text', default: 'Our summer' },
    { name: 'icon', label: 'first icon', type: 'select', options: ICON_NAMES, default: 'text' },
    { name: 'width', label: 'first length', type: 'number', min: 20, max: 100, default: 70, unit: '%' },
    { name: 'active', label: 'first active', type: 'bool', default: true },
    tones,
  ],
  render: (p) => <ThreadsPreview p={p} />,
  react: (p) =>
    lines(
      'const objects = [',
      ...threadList(p).map((l) => `  { id: '${l.label.toLowerCase().replace(/\W+/g, '-')}', label: '${l.label}', icon: '${l.icon}', start: ${l.start}, length: ${l.length} },`),
      '];',
      '',
      el(
        'Surface',
        [['tone', s(p.tone), 'sky']],
        lines(
          '{objects.map((o) => (',
          '  <div key={o.id} style={{ marginLeft: `${o.start}%`, width: `${o.length}%` }}>',
          `    <Thread label={o.label} icon={o.icon} active={o.id === showing} pressed={o.id === chosen} onClick={() => choose(o.id)} />`,
          '  </div>',
          '))}',
        ),
      ),
    ),
  astro: (p) =>
    el(
      'Surface',
      [['tone', s(p.tone), 'sky']],
      lines(
        ...threadList(p).map((l, i) =>
          el('div', [['style', `margin-left:${l.start}%;width:${l.length}%`]], el('Thread', [['label', l.label], ['icon', l.icon !== 'none' ? l.icon : undefined], ['active', b(p.active) && i === 0, false], ['toggle', true]])),
        ),
      ),
    ),
};

function SoundPreview({ p, set }: { p: Props; set: (patch: Props) => void }) {
  const peaks = useMemo(() => samplePeaks(160, n(p.seed)), [p.seed]);
  return (
    <Surface tone={p.tone as Tone} className="pg-stage" style={{ minHeight: 200, display: 'grid', alignContent: 'center', padding: '0 24px' }}>
      <Sound name={s(p.name)} peaks={peaks} played={n(p.played) / 100} volume={n(p.volume) / 100} pressed={b(p.pressed)} onClick={() => set({ pressed: !p.pressed })} />
    </Surface>
  );
}
const sound: Spec = {
  controls: [
    { name: 'name', type: 'text', default: 'Slow morning' },
    { name: 'played', type: 'number', min: 0, max: 100, default: 35, unit: '%' },
    { name: 'volume', type: 'number', min: 0, max: 100, default: 100, unit: '%' },
    { name: 'pressed', label: 'pressed', type: 'bool', default: false },
    { name: 'seed', label: 'waveform', type: 'number', min: 1, max: 9, default: 1 },
    tones,
  ],
  render: (p, set) => <SoundPreview p={p} set={set} />,
  react: (p) => onSurface(el('Sound', [['name', s(p.name)], ['peaks', '{peaks}'], ['played', '{time / length}'], ['volume', n(p.volume) === 100 ? undefined : n(p.volume) / 100], ['pressed', p.pressed ? '{chosen}' : undefined], ['onClick', '{choose}']]), p),
  astro: (p) =>
    onSurface(
      el('Sound', [['name', s(p.name)], ['peaks', `{samplePeaks(160, ${p.seed})}`], ['played', n(p.played) / 100, 0], ['volume', n(p.volume) / 100, 1], ['pressed', b(p.pressed), false], ['toggle', true]]),
      p,
    ),
};

const take: Spec = {
  controls: [
    { name: 'level', type: 'number', min: 0, max: 100, default: 45, unit: '%' },
    { name: 'count', label: 'countdown', type: 'text', default: '' },
    { name: 'size', type: 'number', min: 80, max: 220, step: 10, default: 160, unit: 'px' },
    tones,
  ],
  render: (p) => (
    <Stage p={p} height={320}>
      <Take level={n(p.level) / 100} count={s(p.count) || undefined} size={n(p.size)} role="img" aria-label="Recording circle" />
    </Stage>
  ),
  react: (p) =>
    lines(
      'const [level, setLevel] = useState(0);',
      'useEffect(() => listenLevel(stream, setLevel), [stream]);',
      '',
      onSurface(el('Take', [['stream', '{stream}'], ['level', '{level}'], ['count', s(p.count) || undefined], ['size', n(p.size), 180]]), p),
    ),
  astro: (p) => onSurface(el('Take', [['id', 'take'], ['level', n(p.level) / 100, 0], ['count', s(p.count) || undefined], ['size', n(p.size), 180]]), p),
};

// ---------- On pictures ----------

/** A Media that rises a few pixels under the pointer, as a card in a grid of them might. The glass bends
 *  it as it moves, and small type on it shows how sharp it stays while it does. */
function Lifting({ lift, children }: { lift: boolean; children: (up: boolean) => ReactNode }) {
  const [up, setUp] = useState(false);
  return (
    <div style={{ position: 'relative', display: 'grid', placeItems: 'center' }} onPointerEnter={() => lift && setUp(true)} onPointerLeave={() => setUp(false)}>
      {children(lift && up)}
    </div>
  );
}

const media: Spec = {
  controls: [
    { name: 'picture', type: 'enum', options: ['beach', 'hills', 'dusk', 'notes'], default: 'beach', stage: true },
    { name: 'lift', label: 'lift on hover', type: 'bool', default: false, stage: true },
    { name: 'width', type: 'number', min: 120, max: 460, step: 10, default: 380, unit: 'px' },
    { name: 'height', type: 'number', min: 80, max: 260, step: 10, default: 214, unit: 'px' },
    { name: 'radius', label: 'border-radius', type: 'number', min: 0, max: 40, default: 22, unit: 'px' },
    { name: 'shadow', type: 'bool', default: true },
    { name: 'buttons', label: 'overlay buttons', type: 'bool', default: true },
  ],
  render: (p) => (
    <Surface className="pg-stage" style={{ minHeight: 320, display: 'grid', placeItems: 'center' }}>
      <Lifting lift={b(p.lift)}>
        {(up) => (
          <>
            <Media src={img(s(p.picture))} alt="" shadow={b(p.shadow)} style={{ width: n(p.width), height: n(p.height), borderRadius: n(p.radius), objectFit: 'cover', translate: up ? '0 -8px' : undefined }} />
            {p.buttons && (
              <div className="lg-row pg-on-media" style={{ position: 'absolute' }}>
                {/* Over a picture: clear glass only, never mixed with the regular kind. */}
                <Button kind="clear" shape="round" aria-label="Play">
                  <Icon name="play" size={20} />
                </Button>
                <Button kind="clear">Watch</Button>
              </div>
            )}
          </>
        )}
      </Lifting>
    </Surface>
  ),
  react: (p) => el('Media', [['src', `/${p.picture}.jpg`], ['alt', 'A beach'], ['shadow', b(p.shadow), true], ['style', `{{ width: ${p.width}, height: ${p.height}, borderRadius: ${p.radius}, objectFit: 'cover' }}`]]),
  astro: (p) => el('Media', [['src', `/${p.picture}.jpg`], ['alt', 'A beach'], ['shadow', b(p.shadow), true], ['style', `width:${p.width}px;height:${p.height}px;border-radius:${p.radius}px;object-fit:cover`]]),
};

const pane: Spec = {
  controls: [
    { name: 'shape', type: 'enum', options: ['rounded', 'circle', 'square'], default: 'rounded' },
    { name: 'empty', label: 'empty (set size)', type: 'bool', default: false },
    { name: 'size', label: 'width / height', type: 'number', min: 60, max: 220, default: 120, unit: 'px', when: (p) => b(p.empty) },
    { name: 'text', type: 'text', default: 'Beach weekend', when: (p) => !b(p.empty) },
    { name: 'selected', type: 'bool', default: true },
    { name: 'fontSize', label: 'fontSize', type: 'number', min: 16, max: 48, default: 30, unit: 'px', when: (p) => !b(p.empty) },
    { name: 'scale', type: 'number', min: 0.5, max: 2, step: 0.1, default: 1 },
    { name: 'plate', label: 'plate', type: 'bool', default: false, when: (p) => !b(p.empty) },
  ],
  render: (p) => {
    const empty = b(p.empty);
    const shape = s(p.shape) as 'rounded' | 'circle' | 'square';
    return (
      <Surface className="pg-stage" style={{ minHeight: 320, position: 'relative', padding: 0 }}>
        <Media src={img('beach')} alt="" className="pg-picture" />
        <Pane
          key={`${p.selected}${p.scale}${p.fontSize}${shape}${empty}${p.size}`}
          x={40}
          y={50}
          selected={b(p.selected)}
          scale={n(p.scale)}
          shape={shape}
          {...(empty ? { width: n(p.size), height: n(p.size) } : { fontSize: n(p.fontSize) })}
        >
          {empty ? null : (
            <span className={p.plate ? 'lg-plate' : undefined} style={p.plate ? { padding: '4px 14px' } : { color: '#10202c', textShadow: '0 0 12px rgb(255 255 255 / .7)' }}>
              {s(p.text)}
            </span>
          )}
        </Pane>
      </Surface>
    );
  },
  react: (p) => {
    const empty = b(p.empty);
    return el(
      'Pane',
      [
        ['x', 40],
        ['y', 50],
        ['shape', s(p.shape), 'rounded'],
        ['width', empty ? n(p.size) : undefined],
        ['height', empty ? n(p.size) : undefined],
        ['selected', '{selected}'],
        ['onSelect', '{setSelected}'],
        ['fontSize', empty ? undefined : n(p.fontSize), 30],
        ['scale', n(p.scale), 1],
        ['onMove', '{(x, y) => save({ x, y })}'],
      ],
      empty ? null : p.plate ? `<Plate>${p.text}</Plate>` : s(p.text),
    );
  },
  astro: (p) => {
    const empty = b(p.empty);
    return el(
      'Pane',
      [
        ['x', 40],
        ['y', 50],
        ['shape', s(p.shape), 'rounded'],
        ['width', empty ? n(p.size) : undefined],
        ['height', empty ? n(p.size) : undefined],
        ['selected', b(p.selected), false],
        ['fontSize', empty ? undefined : n(p.fontSize), 30],
        ['scale', n(p.scale), 1],
      ],
      empty ? null : p.plate ? `<Plate>${p.text}</Plate>` : s(p.text),
    );
  },
};

const lens: Spec = {
  controls: [
    { name: 'size', type: 'number', min: 40, max: 200, default: 110, unit: 'px' },
    { name: 'x', type: 'number', min: 40, max: 900, default: 220 },
    { name: 'y', type: 'number', min: 40, max: 280, default: 150 },
    { name: 'picture', type: 'enum', options: ['beach', 'hills', 'dusk'], default: 'hills', stage: true },
  ],
  render: (p, set) => (
    <Surface className="pg-stage" style={{ minHeight: 320, position: 'relative', padding: 0 }}>
      <Media src={img(s(p.picture))} alt="" className="pg-picture" />
      <Lens
        x={n(p.x)}
        y={n(p.y)}
        size={n(p.size)}
        onPointerDown={(e) => {
          const host = (e.currentTarget.parentElement as HTMLElement).getBoundingClientRect();
          // Dragged, it stays inside the picture and inside the sliders' ranges.
          const clampTo = (v: number, lo: number, hi: number): number => Math.round(Math.min(hi, Math.max(lo, v)));
          const move = (ev: PointerEvent): void =>
            set({ x: clampTo(ev.clientX - host.left, 40, Math.min(900, host.width - 40)), y: clampTo(ev.clientY - host.top, 40, Math.min(280, host.height - 40)) });
          const up = (): void => {
            window.removeEventListener('pointermove', move);
            window.removeEventListener('pointerup', up);
          };
          window.addEventListener('pointermove', move);
          window.addEventListener('pointerup', up);
        }}
      />
    </Surface>
  ),
  react: (p) => el('Lens', [['x', n(p.x)], ['y', n(p.y)], ['size', n(p.size), 96]]),
  astro: (p) => el('Lens', [['x', n(p.x)], ['y', n(p.y)], ['size', n(p.size), 96]]),
};

const glassText: Spec = {
  controls: [
    { name: 'text', type: 'text', default: '9:41' },
    { name: 'size', label: 'font-size', type: 'number', min: 40, max: 180, default: 130, unit: 'px' },
    { name: 'picture', type: 'enum', options: ['dusk', 'beach', 'hills'], default: 'hills', stage: true },
  ],
  render: (p) => (
    <Stage p={{ ...p, background: 'picture' }} height={320}>
      <GlassText key={`${s(p.text)}${p.size}`} style={{ fontSize: n(p.size) }}>
        {s(p.text)}
      </GlassText>
    </Stage>
  ),
  react: (p) => lines('<Surface>', `  <Media src="/${s(p.picture)}.jpg" alt="" />`, `  ${el('GlassText', [['style', `{{ fontSize: ${p.size} }}`]], s(p.text))}`, '</Surface>'),
  astro: (p) => lines('<Surface>', `  <Media src="/${s(p.picture)}.jpg" alt="" />`, `  ${el('GlassText', [['style', `font-size: ${p.size}px`]], s(p.text))}`, '</Surface>'),
};

const plate: Spec = {
  controls: [
    { name: 'text', type: 'text', default: 'Day one' },
    { name: 'tone', type: 'enum', options: ['blue', 'pale'], default: 'blue' },
    { name: 'picture', type: 'enum', options: ['dusk', 'beach', 'hills'], default: 'dusk', stage: true },
    { name: 'size', label: 'font-size', type: 'number', min: 14, max: 48, default: 26, unit: 'px' },
  ],
  render: (p) => (
    <div className="pg-stage" style={{ minHeight: 300, display: 'grid', placeItems: 'center', background: `url(${img(s(p.picture))}) center/cover`, fontSize: n(p.size) }}>
      <Plate tone={p.tone as 'blue'}>{s(p.text)}</Plate>
    </div>
  ),
  react: (p) => el('Plate', [['tone', s(p.tone), 'blue']], s(p.text)),
  astro: (p) => el('Plate', [['tone', s(p.tone), 'blue']], s(p.text)),
};

// ---------- Windows and messages ----------

function DialogPreview({ p }: { p: Props }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="pg-stage pg-plain" style={{ minHeight: 240, display: 'grid', placeItems: 'center' }}>
      <PlainButton tone="accent" onClick={() => setOpen(true)}>
        Open the window
      </PlainButton>
      <Dialog open={open} onClose={() => setOpen(false)} title={s(p.title)} closeLabel={s(p.closeLabel)}>
        <p>{s(p.body)}</p>
        <div className="lg-row">
          <PlainButton tone="accent" onClick={() => setOpen(false)}>
            Got it
          </PlainButton>
        </div>
      </Dialog>
    </div>
  );
}
const dialog: Spec = {
  controls: [
    { name: 'title', type: 'text', default: 'Free videos run up to 60 seconds' },
    { name: 'body', type: 'text', default: 'One payment saves videos up to 20 minutes long.' },
    { name: 'closeLabel', type: 'text', default: 'Close' },
  ],
  render: (p) => <DialogPreview p={p} />,
  react: (p) =>
    lines(
      '<PlainButton onClick={() => setOpen(true)}>Open</PlainButton>',
      el('Dialog', [['open', '{open}'], ['onClose', '{() => setOpen(false)}'], ['title', s(p.title)], ['closeLabel', s(p.closeLabel), 'Close']], `<p>${p.body}</p>`),
    ),
  astro: (p) =>
    lines(
      '<PlainButton dialog="offer">Open</PlainButton>',
      el('Dialog', [['id', 'offer'], ['title', s(p.title)], ['closeLabel', s(p.closeLabel), 'Close']], `<p>${p.body}</p>`),
    ),
};

const notice: Spec = {
  controls: [
    { name: 'text', type: 'text', default: 'Saved to your downloads.' },
    { name: 'tone', type: 'enum', options: ['info', 'success', 'danger'], default: 'success' },
    { name: 'dismissible', type: 'bool', default: true },
  ],
  render: (p, set) => (
    <div className="pg-stage pg-plain" style={{ minHeight: 220, display: 'grid', placeItems: 'center', padding: 20 }}>
      <Notice key={`${p.dismissible}`} tone={p.tone as 'info'} onDismiss={p.dismissible ? () => set({ dismissible: false }) : undefined}>
        {s(p.text)}
      </Notice>
    </div>
  ),
  react: (p) => el('Notice', [['tone', s(p.tone), 'info'], ['onDismiss', p.dismissible ? '{() => setNotice(null)}' : undefined]], s(p.text)),
  astro: (p) => el('Notice', [['tone', s(p.tone), 'info'], ['dismissible', b(p.dismissible), true]], s(p.text)),
};

const tag: Spec = {
  controls: [
    { name: 'text', type: 'text', default: '11.4 s' },
    { name: 'round', label: 'round', type: 'bool', default: false },
    { name: 'icon', type: 'select', options: Object.keys(ICONS), default: 'silent' },
    { name: 'tone', type: 'enum', options: ['default', 'accent'], default: 'default' },
  ],
  render: (p) => (
    <Surface className="pg-stage" style={{ minHeight: 220, display: 'grid', placeItems: 'center' }}>
      {p.round ? (
        <Tag round tone={p.tone === 'accent' ? 'accent' : undefined} role="img" aria-label={s(p.text)}>
          <Icon name={p.icon as IconName} size={14} />
        </Tag>
      ) : (
        <Tag tone={p.tone === 'accent' ? 'accent' : undefined}>{s(p.text)}</Tag>
      )}
    </Surface>
  ),
  react: (p) =>
    p.round
      ? el('Tag', [['round', true], ['tone', p.tone === 'accent' ? 'accent' : undefined], ['aria-label', s(p.text)]], icon(s(p.icon), 14))
      : el('Tag', [['tone', p.tone === 'accent' ? 'accent' : undefined]], s(p.text)),
  astro: (p) =>
    p.round
      ? el('Tag', [['round', true], ['tone', p.tone === 'accent' ? 'accent' : undefined], ['aria-label', s(p.text)]], icon(s(p.icon), 14))
      : el('Tag', [['tone', p.tone === 'accent' ? 'accent' : undefined]], s(p.text)),
};

const plainButton: Spec = {
  controls: [
    { name: 'label', type: 'text', default: 'Unlock, one-off' },
    { name: 'tone', type: 'enum', options: ['default', 'accent'], default: 'accent' },
    { name: 'disabled', type: 'bool', default: false },
  ],
  render: (p) => (
    <div className="pg-stage pg-plain" style={{ minHeight: 220, display: 'grid', placeItems: 'center' }}>
      <PlainButton tone={p.tone === 'accent' ? 'accent' : undefined} disabled={b(p.disabled)}>
        {s(p.label)}
      </PlainButton>
    </div>
  ),
  react: (p) => el('PlainButton', [['tone', p.tone === 'accent' ? 'accent' : undefined], ['disabled', b(p.disabled), false], ['onClick', '{buy}']], s(p.label)),
  astro: (p) => el('PlainButton', [['tone', p.tone === 'accent' ? 'accent' : undefined], ['disabled', b(p.disabled), false]], s(p.label)),
};


// ---------- Theming ----------

/** The colour tokens, in the order the Foundations list shows them. */
export const TOKENS = [
  ['Ground 1', '--lg-ground-1'],
  ['Ground 2', '--lg-ground-2'],
  ['Ground 3', '--lg-ground-3'],
  ['Ink', '--lg-ink'],
  ['Accent', '--lg-accent'],
  ['Thread', '--lg-thread'],
  ['Danger', '--lg-danger'],
  ['Shadow', '--lg-shadow'],
  ['Text yellow', '--lg-yellow'],
  ['Page', '--lg-page'],
] as const;
/** The colours a custom theme sets, starting from sky's. */
const CUSTOM = [
  ['ground1', '--lg-ground-1', 'ground 1', '#e3eff7'],
  ['ground2', '--lg-ground-2', 'ground 2', '#bed8ea'],
  ['ground3', '--lg-ground-3', 'ground 3', '#8fb6d2'],
  ['accent', '--lg-accent', 'accent', '#095c99'],
  ['ink', '--lg-ink', 'ink', '#10202c'],
  ['thread', '--lg-thread', 'thread', '#2678b5'],
] as const;
const customVars = (p: Props): [string, string][] => CUSTOM.map(([key, token]) => [token, s(p[key])]);

/** The preview: it also tells the Foundations list which colours are in use. */
function ThemePreview({ p }: { p: Props }) {
  const ref = useRef<HTMLElement>(null);
  const custom = p.tone === 'custom';
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const css = getComputedStyle(el);
    const tokens = TOKENS.map(([name, token]) => [name, token, css.getPropertyValue(token).trim()]);
    (window as unknown as { __lgDocsTokens?: unknown }).__lgDocsTokens = tokens;
    window.dispatchEvent(new CustomEvent('lg-docs-tokens', { detail: tokens }));
  });
  return (
    <Surface
      ref={ref}
      tone={custom ? undefined : (p.tone as Tone)}
      className="pg-stage"
      style={{ minHeight: 300, ...(custom ? (Object.fromEntries([...customVars(p), ['--lg-accent-hi', s(p.accent)], ['--lg-shadow', s(p.thread)]]) as CSSProperties) : {}) }}
    >
      <div className="pg-center">
        <Toggle shape="round" defaultPressed aria-label="Mute" onContent={<Icon name="silent" />}>
          <Icon name="sound" />
        </Toggle>
        <Group>
          <Button>Edit</Button>
          <Button shape="round" aria-label="Share">
            <Icon name="share" />
          </Button>
        </Group>
        <Segmented label="Size" defaultValue="m" options={[{ value: 's', label: 'S' }, { value: 'm', label: 'M' }, { value: 'l', label: 'L' }]} />
        <div style={{ width: 160 }}>
          <Slider label="Volume" defaultValue={40} />
        </div>
        <ConfirmButton shape="round" aria-label="Remove">
          <Icon name="trash" />
        </ConfirmButton>
      </div>
    </Surface>
  );
}

const theme: Spec = {
  controlsTitle: 'Theme',
  controls: [
    { name: 'tone', type: 'enum', options: ['sky', 'dusk', 'mint', 'night', 'custom'], default: 'sky' },
    ...CUSTOM.map(([name, , label, def]) => ({ name, label, type: 'color' as const, default: def, when: (p: Props) => p.tone === 'custom' })),
  ],
  render: (p) => <ThemePreview p={p} />,
  react: (p) =>
    p.tone === 'custom'
      ? lines('<Surface', '  style={{', ...customVars(p).map(([k, v]) => `    '${k}': '${v}',`), '  }}', '>', '  …', '</Surface>')
      : el('Surface', [['tone', s(p.tone)]], '…'),
  astro: (p) =>
    p.tone === 'custom'
      ? el('Surface', [['style', customVars(p).map(([k, v]) => `${k}:${v}`).join(';')]], '…')
      : el('Surface', [['tone', s(p.tone)]], '…'),
};

export const SPECS: Record<string, Spec> = {
  theme,
  surface,
  group,
  icon: iconSpec,
  button,
  toggle,
  'confirm-button': confirm,
  'progress-button': progress,
  expand,
  popover,
  toolbar,
  nav,
  'side-nav': sideNavSpec,
  segmented,
  slider,
  switch: switchSpec,
  'glass-text': glassText,
  select,
  dropzone,
  'scroll-area': scrollArea,
  timeline,
  thread,
  sound,
  take,
  media,
  pane,
  lens,
  plate,
  dialog,
  'command-menu': commandSpec,
  notice,
  tag,
  'plain-button': plainButton,
};
