// The playground on every component page: a live preview, controls for its
// props (made of the library's own glass controls), and code that follows
// the controls, for React or Astro.
import { Button, Icon, Nav, ProgressButton, Segmented, Select, Slider, Surface, Switch } from '@ignaciocabeza/liquidglass/react';
import * as lib from '@ignaciocabeza/liquidglass/react';
import { type CSSProperties, type ReactNode, useEffect, useMemo, useRef, useState } from 'react';

export type Value = string | number | boolean;
export type Props = Record<string, Value>;

export type Control = (
  | { name: string; label?: string; type: 'enum'; options: readonly string[]; default: string }
  | { name: string; label?: string; type: 'color'; default: string }
  | { name: string; label?: string; type: 'select'; options: readonly string[]; default: string }
  | { name: string; label?: string; type: 'bool'; default: boolean }
  | { name: string; label?: string; type: 'text'; default: string }
  | { name: string; label?: string; type: 'number'; min: number; max: number; step?: number; default: number; unit?: string }
) & {
  /** Shown only when this holds for the current values. */
  when?: (p: Props) => boolean;
  /** It sets up the demo (what is behind it), not a prop of the component: listed under Preview. */
  stage?: boolean;
};

export interface Spec {
  controls: Control[];
  /** The heading over the controls (default: Props). */
  controlsTitle?: string;
  render: (p: Props, set: (patch: Props) => void) => ReactNode;
  react: (p: Props) => string;
  astro: (p: Props) => string;
}

// ---------- writing the code ----------

type Attr = [name: string, value: Value | undefined, fallback?: Value];
/** One attribute as JSX, or nothing when it is unset or equal to its default. */
function attr([name, value, fallback]: Attr): string | null {
  if (value === undefined || value === '' || value === fallback) return null;
  if (value === true) return name;
  if (value === false) return `${name}={false}`;
  if (typeof value === 'number') return `${name}={${value}}`;
  if (value.startsWith('{')) return `${name}=${value}`;
  return `${name}="${value}"`;
}
/** An element: on one line when it fits, else one attribute per line. */
export function el(name: string, attrs: Attr[], children?: string | null, indent = ''): string {
  const parts = attrs.map(attr).filter((a): a is string => a !== null);
  const open = parts.length ? `<${name} ${parts.join(' ')}` : `<${name}`;
  const long = open.length + indent.length > 78;
  const head = long ? `<${name}\n${parts.map((a) => `${indent}  ${a}`).join('\n')}\n${indent}` : open;
  if (children === undefined || children === null || children === '') return `${head}${long ? '/>' : ' />'}`;
  if (!children.includes('\n') && !long && (head.length + children.length + name.length) < 76) return `${head}>${children}</${name}>`;
  const body = children
    .split('\n')
    .map((l) => `${indent}  ${l}`)
    .join('\n');
  return `${head}>\n${body}\n${indent}</${name}>`;
}
export const icon = (name: string, size?: number): string => (name && name !== 'none' ? `<Icon name="${name}"${size ? ` size={${size}}` : ''} />` : '');
/** Joins lines, skipping anything that is not a string (so `flag && '…'` works); '' keeps a blank line. */
export const lines = (...l: (Value | null | undefined)[]): string => l.filter((x): x is string => typeof x === 'string').join('\n');

// ---------- a small highlighter for JSX and Astro ----------

const esc = (s: string): string => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
export function highlight(code: string): string {
  const out: string[] = [];
  const re = /(\/\/[^\n]*|<!--[\s\S]*?-->)|("[^"\n]*"|'[^'\n]*'|`[^`]*`)|(<\/?[A-Za-z][\w.]*|\/?>)|(\b[a-zA-Z-]+(?==))|(\b(?:import|from|const|let|return|export|function|true|false|null)\b)|(\b\d+(?:\.\d+)?\b)/g;
  let at = 0;
  for (let m = re.exec(code); m; m = re.exec(code)) {
    out.push(esc(code.slice(at, m.index)));
    const kind = m[1] ? 'c' : m[2] ? 's' : m[3] ? 't' : m[4] ? 'a' : m[5] ? 'k' : 'n';
    out.push(`<span class="hl-${kind}">${esc(m[0])}</span>`);
    at = m.index + m[0].length;
  }
  out.push(esc(code.slice(at)));
  return out.join('');
}

// ---------- the playground ----------

// Menus close on a press outside them, and the props panel is outside them.
// Previews ask this to keep a menu open while you change its props.
let downInControls = false;
if (typeof window !== 'undefined') {
  window.addEventListener('pointerdown', (e) => (downInControls = Boolean((e.target as Element | null)?.closest?.('.pg-controls'))), true);
  window.addEventListener('keydown', () => (downInControls = false), true);
}
/** True when the last press was in the props panel. */
export const pressedInControls = (): boolean => downInControls;

/** Runs of on/off controls, and of colours, share one row; everything else gets its own. */
function groups(controls: Control[]): Control[][] {
  const out: Control[][] = [];
  for (const c of controls) {
    const last = out.at(-1);
    if ((c.type === 'bool' || c.type === 'color') && last?.[0]?.type === c.type) last.push(c);
    else out.push([c]);
  }
  return out;
}

type Frame = 'full' | 'tablet' | 'phone';
const FRAMES: { value: Frame; label: string; width?: number }[] = [
  { value: 'full', label: 'Full' },
  { value: 'tablet', label: 'Tablet', width: 768 },
  { value: 'phone', label: 'Phone', width: 390 },
];

const defaults = (controls: Control[]): Props => Object.fromEntries(controls.map((c) => [c.name, c.default]));

function ControlField({ c, value, onChange }: { c: Control; value: Value; onChange: (v: Value) => void }) {
  const label = c.label ?? c.name;
  if (c.type === 'enum') {
    // Few short options fit side by side; more become a dropdown, so nothing runs out of the panel.
    const fits = c.options.length <= 4 && c.options.join('').length <= 22;
    const options = c.options.map((o) => ({ value: o, label: o }));
    return (
      <div className="pg-field pg-row">
        <span className="pg-label">{label}</span>
        <div className="pg-ctl">
          {fits ? (
            <Segmented label={label} tray value={String(value)} onValueChange={onChange} options={options} className="pg-seg" />
          ) : (
            <Select label={label} value={String(value)} onValueChange={onChange} options={options} className="pg-select" />
          )}
        </div>
      </div>
    );
  }
  if (c.type === 'color') {
    return (
      <label className="pg-field pg-color">
        <input type="color" value={String(value)} onChange={(e) => onChange(e.target.value)} />
        <span>
          <span className="pg-label">{label}</span>
          <output>{String(value).toUpperCase()}</output>
        </span>
      </label>
    );
  }
  if (c.type === 'bool') {
    // An on/off setting is a switch beside its name, not a filled button: only actions are tinted.
    return (
      <label className="pg-field pg-switch">
        <span className="pg-label">{label}</span>
        <Switch checked={Boolean(value)} onCheckedChange={onChange} />
      </label>
    );
  }
  if (c.type === 'number') {
    return (
      <div className="pg-field pg-row">
        <span className="pg-label">{label}</span>
        <div className="pg-ctl pg-ctl-slider">
          <Slider label={label} min={c.min} max={c.max} step={c.step ?? 1} value={Number(value)} onValueChange={onChange} className="pg-slider" />
          <output>{`${value}${c.unit ?? ''}`}</output>
        </div>
      </div>
    );
  }
  if (c.type === 'select') {
    // A long list: the library's dropdown, its menu scrolling.
    return (
      <div className="pg-field pg-row">
        <span className="pg-label">{label}</span>
        <div className="pg-ctl">
          <Select label={label} value={String(value)} onValueChange={onChange} options={c.options.map((o) => ({ value: o, label: o }))} className="pg-select pg-select-long" />
        </div>
      </div>
    );
  }
  return (
    <label className="pg-field pg-row">
      <span className="pg-label">{label}</span>
      <span className="pg-ctl">
        <input className="lg-input pg-input" value={String(value)} onChange={(e) => onChange(e.target.value)} />
      </span>
    </label>
  );
}

export interface DocEvent {
  name: string;
  detail?: string;
  when: string;
}
export interface DocProp {
  name: string;
  type: string;
  default?: string;
  description: string;
}
type Tab = 'playground' | 'use' | 'props' | 'events';
/** The names the library exports, so the import line lists only those (not Fragment or the reader's own). */
const COMPONENTS = new Set(Object.keys(lib));
/** The copy button's own little surface, the colour of the code behind it. */
const DARK = { '--lg-ground-1': '#0d1117', '--lg-ground-2': '#0d1117', '--lg-ground-3': '#0d1117', '--lg-ink': '#e6edf3' } as CSSProperties;

/** A component's page body: Playground, Use, Props and Events as tabs. The code in Use follows the playground. */
export function Playground({ spec, name, props: table, events }: { spec: Spec; name: string; props: DocProp[]; events?: DocEvent[] }) {
  const [props, setProps] = useState<Props>(() => defaults(spec.controls));
  const [lang, setLang] = useState<'react' | 'astro'>('react');
  const [tab, setTab] = useState<Tab>('playground');
  // The preview can be narrowed to a phone or tablet width, or dragged by its corner, to test small screens.
  const [frame, setFrame] = useState<Frame>('full');
  const frameRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    // A preset clears a width set by dragging the corner.
    if (frameRef.current && frame === 'full') frameRef.current.style.width = '';
  }, [frame]);
  // Copy shows a tick and "Copied" for a moment.
  const [copy, setCopy] = useState<number | 'done' | null>(null);
  const timers = useRef<number[]>([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);
  const tabs: { value: Tab; label: string }[] = [
    { value: 'playground', label: 'Playground' },
    { value: 'use', label: 'Use' },
    ...(table.length ? [{ value: 'props' as const, label: 'Props' }] : []),
    ...(events?.length ? [{ value: 'events' as const, label: 'Events' }] : []),
  ];
  useEffect(() => {
    if (localStorage.getItem('lg-docs-framework') === 'astro') setLang('astro');
    const fromHash = location.hash.slice(1);
    if (tabs.some((x) => x.value === fromHash)) setTab(fromHash as Tab);
  }, []);
  const choose = (v: string): void => {
    setTab(v as Tab);
    history.replaceState(null, '', v === 'playground' ? location.pathname + location.search : `#${v}`);
  };
  const set = (patch: Props) => setProps((p) => ({ ...p, ...patch }));
  const code = useMemo(() => (lang === 'react' ? spec.react(props) : spec.astro(props)), [lang, props, spec]);
  const imports = useMemo(() => {
    const used = [...new Set(code.match(/<[A-Z][A-Za-z]+\b/g)?.map((m) => m.slice(1)) ?? [])].filter((n) => COMPONENTS.has(n));
    const helpers = ['samplePeaks', 'listenLevel'].filter((h) => new RegExp(`\\b${h}\\(`).test(code));
    return lines(`import { ${used.join(', ')} } from '@ignaciocabeza/liquidglass/${lang}';`, helpers.length ? `import { ${helpers.join(', ')} } from '@ignaciocabeza/liquidglass';` : null);
  }, [code, lang]);
  const full = lang === 'react' ? `${imports}\n\n${code}` : `---\n${imports}\n---\n${code}`;
  const copyCode = (): void => {
    if (copy !== null) return;
    navigator.clipboard?.writeText(full).catch(() => undefined);
    // Copying is instant: straight to Copied (no progress), then back.
    setCopy('done');
    timers.current = [window.setTimeout(() => setCopy(null), 2000)];
  };
  return (
    <div className="pg">
      <div className="pg-bar">
        <Nav
          as="div"
          role="group"
          className="pg-tabs"
          marker="glass"
          label={`${name} documentation`}
          onSelect={(v) => {
            if (v === 'react' || v === 'astro') {
              setLang(v);
              localStorage.setItem('lg-docs-framework', v);
              choose('use');
            } else choose(v);
          }}
          items={tabs.map((x) =>
            x.value === 'use'
              ? {
                  label: `Use · ${lang === 'react' ? 'React' : 'Astro'}`,
                  mark: tab === 'use',
                  items: [
                    { label: 'React', value: 'react', current: lang === 'react' },
                    { label: 'Astro', value: 'astro', current: lang === 'astro' },
                  ],
                }
              : { label: x.label, value: x.value, current: tab === x.value },
          )}
        />
        {tab === 'playground' && (
          // Reset sits with the tabs: it puts every setting of the playground back.
          <Surface className="code-tabs pg-reset">
            <Button size="sm" kind="frost" onClick={() => setProps(defaults(spec.controls))}>
              Reset
            </Button>
          </Surface>
        )}
      </div>

      <div className="pg-top" hidden={tab !== 'playground'}>
        <div className="pg-preview" aria-label={`${name} preview`}>
          <div ref={frameRef} className="pg-frame" data-frame={frame} style={frame === 'full' ? undefined : { width: FRAMES.find((f) => f.value === frame)?.width }}>
            {spec.render(props, set)}
          </div>
          <div className="pg-sizes">
            <Surface className="code-tabs pg-size-surface">
              <Segmented
              label="Preview width"
              tray
              value={frame}
              onValueChange={(v) => setFrame(v as Frame)}
              options={FRAMES.map((f) => ({ value: f.value, label: f.label }))}
              className="pg-size-seg"
              />
            </Surface>
          </div>
        </div>
        <Surface className="pg-controls" aria-label={spec.controlsTitle ?? 'Props'}>
          {[false, true].map((stage) => {
            const shown = spec.controls.filter((c) => (!c.when || c.when(props)) && Boolean(c.stage) === stage);
            if (!shown.length) return null;
            return (
              <div key={String(stage)} className={stage ? 'pg-group pg-group-stage' : 'pg-group'}>
                {stage && <p className="pg-group-title">Preview</p>}
                {groups(shown).map((g) =>
                  g.length > 1 || g[0]?.type === 'bool' || g[0]?.type === 'color' ? (
                    <div key={g[0]?.name} className={g[0]?.type === 'color' ? 'pg-colors' : 'pg-bools'}>
                      {g.map((c) => (
                        <ControlField key={c.name} c={c} value={props[c.name] as Value} onChange={(v) => set({ [c.name]: v })} />
                      ))}
                    </div>
                  ) : (
                    g[0] && <ControlField key={g[0].name} c={g[0]} value={props[g[0].name] as Value} onChange={(v) => set({ [(g[0] as Control).name]: v })} />
                  ),
                )}
              </div>
            );
          })}
        </Surface>
      </div>

      <div className="pg-code" hidden={tab !== 'use'}>
        <div className="pg-code-box">
          <pre className="pg-pre" aria-live="polite">
            {/* biome-ignore lint/security/noDangerouslySetInnerHtml: highlighted from our own generated code */}
            <code dangerouslySetInnerHTML={{ __html: highlight(full) }} />
          </pre>
          <Surface className="pg-copy" style={DARK}>
            <ProgressButton
              size="sm"
              progress={copy}
              onClick={copyCode}
              doneLabel={
                <>
                  <Icon name="tick" size={18} />
                  Copied
                </>
              }
            >
              Copy
            </ProgressButton>
          </Surface>
        </div>
      </div>

      <div className="props-wrap" hidden={tab !== 'props'}>
        <table className="props">
          <thead>
            <tr>
              <th scope="col">Prop</th>
              <th scope="col">Type</th>
              <th scope="col">Default</th>
              <th scope="col">Description</th>
            </tr>
          </thead>
          <tbody>
            {table.map((p) => (
              <tr key={p.name}>
                <td>
                  <code>{p.name}</code>
                </td>
                <td>
                  <code>{p.type}</code>
                </td>
                <td>{p.default ? <code>{p.default}</code> : '—'}</td>
                <td>{p.description}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {events?.length ? (
        <div className="props-wrap" hidden={tab !== 'events'}>
          <table className="props">
            <thead>
              <tr>
                <th scope="col">Event</th>
                <th scope="col">Detail</th>
                <th scope="col">When</th>
              </tr>
            </thead>
            <tbody>
              {events.map((e) => (
                <tr key={e.name}>
                  <td>
                    <code>{e.name}</code>
                  </td>
                  <td>{e.detail ? <code>{e.detail}</code> : '—'}</td>
                  <td>{e.when}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="props-note">Custom DOM events from the Astro components and plain HTML. They bubble, so you can listen on the element or on the document; in React, use the matching on… props.</p>
        </div>
      ) : null}
    </div>
  );
}
