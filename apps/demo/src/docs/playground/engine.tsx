// The playground on every component page: a live preview, controls for its
// props (made of the library's own glass controls), and code that follows
// the controls, for React or Astro.
import { Button, Icon, ProgressButton, Segmented, Select, Slider, Surface, Switch } from '@ignaciocabeza/liquidglass/react';
import * as lib from '@ignaciocabeza/liquidglass/react';
import { inlineParts } from '../inline.ts';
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
  /** Kept and used, but set by the preview itself, not by a field in the form (the Icon page's grid). */
  hidden?: boolean;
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
            <Segmented size="sm" label={label} tray value={String(value)} onValueChange={onChange} options={options} className="pg-seg" />
          ) : (
            <Select size="sm" label={label} value={String(value)} onValueChange={onChange} options={options} className="pg-select" />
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
          <Select label={label} value={String(value)} onValueChange={onChange} options={c.options.map((o) => ({ value: o, label: o }))} className="pg-select pg-select-long" size="sm" />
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
/** Docs text with `code` in backticks, as React: the code parts in <code>. */
const Inline = ({ text }: { text: string }) => <>{inlineParts(text).map((p, i) => (p.code ? <code key={i}>{p.text}</code> : <span key={i}>{p.text}</span>))}</>;

/** The names the library exports, so the import line lists only those (not Fragment or the reader's own). */
const COMPONENTS = new Set(Object.keys(lib));
/** The code box's ground: the glass on it (framework switch, Copy) sits on the same deep navy. */
const NAVY = '#0e1e30';
const DARK = { '--lg-ground-1': NAVY, '--lg-ground-2': NAVY, '--lg-ground-3': NAVY, '--lg-ink': '#e6edf3' } as CSSProperties;

/** Copy that turns into a tick and "Copied" for a moment. */
function useCopy(): [number | 'done' | null, (text: string) => void] {
  const [copy, setCopy] = useState<number | 'done' | null>(null);
  const timer = useRef(0);
  useEffect(() => () => clearTimeout(timer.current), []);
  return [
    copy,
    (text) => {
      if (copy !== null) return;
      navigator.clipboard?.writeText(text).catch(() => undefined);
      // Copying is instant: straight to Copied (no progress), then back.
      setCopy('done');
      timer.current = window.setTimeout(() => setCopy(null), 2000);
    },
  ];
}

/**
 * A component's page body, one section after another (no tabs, so it can be read and searched in
 * one go): the import line, the playground, the code that follows it, then its props and events.
 */
export function Playground({ spec, name, props: table, events }: { spec: Spec; name: string; props: DocProp[]; events?: DocEvent[] }) {
  const [props, setProps] = useState<Props>(() => defaults(spec.controls));
  const [lang, setLang] = useState<'react' | 'astro'>('react');
  // The preview can be narrowed to a phone or tablet width, or dragged by its corner, to test small screens.
  const [frame, setFrame] = useState<Frame>('full');
  const frameRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    // A preset clears a width set by dragging the corner.
    if (frameRef.current && frame === 'full') frameRef.current.style.width = '';
  }, [frame]);
  useEffect(() => {
    if (localStorage.getItem('lg-docs-framework') === 'astro') setLang('astro');
  }, []);
  const pickLang = (v: string): void => {
    setLang(v as 'react' | 'astro');
    localStorage.setItem('lg-docs-framework', v);
  };
  const [copied, copyCode] = useCopy();
  const [copiedImport, copyImport] = useCopy();
  const set = (patch: Props) => setProps((p) => ({ ...p, ...patch }));
  const code = useMemo(() => (lang === 'react' ? spec.react(props) : spec.astro(props)), [lang, props, spec]);
  const imports = useMemo(() => {
    const used = [...new Set(code.match(/<[A-Z][A-Za-z]+\b/g)?.map((m) => m.slice(1)) ?? [])].filter((n) => COMPONENTS.has(n));
    const helpers = ['samplePeaks', 'listenLevel'].filter((h) => new RegExp(`\\b${h}\\(`).test(code));
    return lines(`import { ${used.join(', ')} } from '@ignaciocabeza/liquidglass/${lang}';`, helpers.length ? `import { ${helpers.join(', ')} } from '@ignaciocabeza/liquidglass';` : null);
  }, [code, lang]);
  const full = lang === 'react' ? `${imports}\n\n${code}` : `---\n${imports}\n---\n${code}`;
  // Both frameworks' code, for the page as Markdown (the box shows one at a time).
  const both = useMemo(() => {
    const write = (l: 'react' | 'astro'): string => {
      const c = l === 'react' ? spec.react(props) : spec.astro(props);
      const used = [...new Set(c.match(/<[A-Z][A-Za-z]+\b/g)?.map((m) => m.slice(1)) ?? [])].filter((n) => COMPONENTS.has(n));
      const helpers = ['samplePeaks', 'listenLevel'].filter((h) => new RegExp(`\\b${h}\\(`).test(c));
      const head = lines(`import { ${used.join(', ')} } from '@ignaciocabeza/liquidglass/${l}';`, helpers.length ? `import { ${helpers.join(', ')} } from '@ignaciocabeza/liquidglass';` : null);
      return l === 'react' ? `${head}\n\n${c}` : `---\n${head}\n---\n${c}`;
    };
    return { react: write('react'), astro: write('astro') };
  }, [props, spec]);
  // The first import of the code below (the components it uses), not the page's name: a page such as
  // Theming has no component of that name.
  const importLine = imports.split('\n')[0] ?? '';
  // The demo's background (plain or a photo) is a setting of the preview, so it sits on the preview's
  // toolbar; everything else is a prop, in the form under it.
  const backdrop = spec.controls.find((c) => c.name === 'background' && c.type === 'enum' && (!c.when || c.when(props)));
  // Previews without a background setting of their own (and without a picture to choose) still get
  // Photo or Plain: on Photo, their glass bends the page's own photo where the preview sits.
  const ownPicture = spec.controls.some((c) => c.name === 'background' || c.name === 'picture');
  const [bg, setBg] = useState<'photo' | 'plain'>('photo');
  const shown = (stage: boolean) => spec.controls.filter((c) => c !== backdrop && !c.hidden && (!c.when || c.when(props)) && Boolean(c.stage) === stage);
  return (
    <div className="pg">
      <div className="pg-import">
        <code>{importLine}</code>
        <Surface className="pg-import-copy">
          <Button size="xs" kind="frost" aria-label="Copy the import line" onClick={() => copyImport(importLine)}>
            {copiedImport ? (
              <>
                <Icon name="tick" size={16} />
                Copied
              </>
            ) : (
              'Copy'
            )}
          </Button>
        </Surface>
      </div>

      <section className="pg-section" aria-labelledby="playground" data-md-skip="">
        <h2 id="playground">Playground</h2>
        <Surface className="pg-card">
          <div className="pg-toolbar">
            {backdrop?.type === 'enum' ? (
              <Segmented
                size="xs"
                label="Preview background"
                value={String(props[backdrop.name])}
                onValueChange={(v) => set({ [backdrop.name]: v })}
                options={backdrop.options.map((o) => ({ value: o, label: o === 'picture' ? 'Photo' : o.charAt(0).toUpperCase() + o.slice(1) }))}
              />
            ) : !ownPicture ? (
              <Segmented size="xs" label="Preview background" value={bg} onValueChange={(v) => setBg(v as 'photo' | 'plain')} options={[{ value: 'photo', label: 'Photo' }, { value: 'plain', label: 'Plain' }]} />
            ) : (
              <span />
            )}
            <div className="pg-toolbar-end">
              <Segmented size="xs" label="Preview width" value={frame} onValueChange={(v) => setFrame(v as Frame)} options={FRAMES.map((f) => ({ value: f.value, label: f.label }))} />
              <Button size="xs" shape="round" aria-label="Reset the playground" onClick={() => {
                  setProps(defaults(spec.controls));
                  setBg('photo');
                }}>
                <Icon name="undo" size={16} />
              </Button>
            </div>
          </div>
          <div className="pg-preview" aria-label={`${name} preview`} data-bg={ownPicture ? undefined : bg}>
            {/* A new key on a change of background: the glass reads its ground when it mounts. */}
            <div key={ownPicture ? 'own' : bg} ref={frameRef} className="pg-frame" data-frame={frame} style={frame === 'full' ? undefined : { width: FRAMES.find((f) => f.value === frame)?.width }}>
              {spec.render(props, set)}
            </div>
          </div>
          <div className="pg-controls" role="group" aria-label={spec.controlsTitle ?? 'Props'}>
            {[false, true].map((stage) => {
              const list = shown(stage);
              if (!list.length) return null;
              return (
                <div key={String(stage)} className={stage ? 'pg-group pg-group-stage' : 'pg-group'}>
                  {stage && <p className="pg-group-title">Preview</p>}
                  {list.map((c) => (
                    <ControlField key={c.name} c={c} value={props[c.name] as Value} onChange={(v) => set({ [c.name]: v })} />
                  ))}
                </div>
              );
            })}
          </div>
        </Surface>
      </section>

      <section className="pg-section" aria-labelledby="code">
        <h2 id="code">Code</h2>
        <p className="pg-note-line" data-md-skip="">
          It follows the playground above.
        </p>
        <div className="pg-code-box" data-md-react={both.react} data-md-astro={both.astro}>
          <Surface className="pg-code-head" style={DARK}>
            <Segmented size="xs" tray={false} label="Framework" value={lang} onValueChange={pickLang} options={[{ value: 'react', label: 'React' }, { value: 'astro', label: 'Astro' }]} />
            <ProgressButton
              size="xs"
              kind="frost"
              progress={copied}
              onClick={() => copyCode(full)}
              doneLabel={
                <>
                  <Icon name="tick" size={16} />
                  Copied
                </>
              }
            >
              Copy
            </ProgressButton>
          </Surface>
          <pre className="pg-pre" aria-live="polite">
            {/* biome-ignore lint/security/noDangerouslySetInnerHtml: highlighted from our own generated code */}
            <code dangerouslySetInnerHTML={{ __html: highlight(full) }} />
          </pre>
        </div>
      </section>

      {table.length ? (
        <section className="pg-section" aria-labelledby="props">
          <h2 id="props">Props</h2>
          <div className="props-wrap">
            <table className="props">
              <thead>
                <tr>
                  <th scope="col">Prop</th>
                  <th scope="col">Type</th>
                  <th scope="col">Description</th>
                </tr>
              </thead>
              <tbody>
                {table.map((p) => (
                  <tr key={p.name}>
                    <td className="props-name">
                      {/* A row for several names (CSS variables listed together): one name per line. */}
                      {p.name.split(/,\s*/).map((name) => (
                        <code key={name}>{name}</code>
                      ))}
                    </td>
                    <td>
                      <code>{p.type}</code>
                      {p.default ? (
                        <span className="props-default">
                          default <code>{p.default}</code>
                        </span>
                      ) : null}
                    </td>
                    <td>
                      <Inline text={p.description} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      ) : null}

      {events?.length ? (
        <section className="pg-section" aria-labelledby="events">
          <h2 id="events">Events</h2>
          <div className="props-wrap">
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
                    <td>
                      <Inline text={e.when} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="props-note">Custom DOM events from the Astro components and plain HTML. They bubble, so you can listen on the element or on the document; in React, use the matching on… props.</p>
          </div>
        </section>
      ) : null}
    </div>
  );
}
