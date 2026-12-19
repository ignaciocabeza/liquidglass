// A small video editor made of liquidglass/react: clips on a timeline, cuts,
// mute and speed, text on the picture, undo, playback and saving. The "video"
// is drawn on a canvas from pictures, so it runs anywhere without files.
import { Surface as Glass, samplePeaks } from '@ignaciocabeza/liquidglass';
import {
  Button,
  ConfirmButton,
  Dialog,
  Expand,
  Group,
  Media,
  MenuItem,
  Notice,
  Pane,
  Popover,
  ProgressButton,
  Segmented,
  Sound,
  Surface,
  Thread,
  Timeline,
  Toggle,
  Icon,
  type TimelineClip,
} from '@ignaciocabeza/liquidglass/react';
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import './editor.css';

const base = import.meta.env.BASE_URL.replace(/\/?$/, '/');
const PICTURES = ['beach', 'hills', 'dusk'].map((n) => `${base}images/${n}.jpg`);

interface Clip {
  id: number;
  src: string;
  /** Where in its source it starts, and how long it plays (seconds). */
  from: number;
  length: number;
  /** How long its source is. */
  full: number;
  mute: boolean;
  fast: boolean;
}
interface Words {
  id: number;
  text: string;
  at: number;
  length: number;
  /** Top left, as a fraction of the picture. */
  x: number;
  y: number;
  scale: number;
}
interface Edit {
  clips: Clip[];
  words: Words[];
}
const SONG = samplePeaks(220, 2);
const RATIOS = { '16:9': 16 / 9, '1:1': 1, '9:16': 9 / 16 } as const;
type Ratio = keyof typeof RATIOS;

let nextId = 10;
const START: Edit = {
  clips: [
    { id: 1, src: PICTURES[0]!, from: 0, length: 8, full: 11, mute: false, fast: false },
    { id: 2, src: PICTURES[1]!, from: 1, length: 12, full: 16, mute: true, fast: false },
    { id: 3, src: PICTURES[2]!, from: 0, length: 7, full: 10, mute: false, fast: false },
  ],
  words: [
    { id: 4, text: 'Our summer', at: 0, length: 5, x: 0.08, y: 0.1, scale: 1 },
    { id: 5, text: 'The hills', at: 9, length: 4, x: 0.5, y: 0.62, scale: 0.8 },
  ],
};
const total = (e: Edit): number => e.clips.reduce((n, c) => n + c.length, 0);
const fmt = (s: number): string => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
/** The clip under a time, and the time inside it. */
function locate(e: Edit, t: number): { index: number; clip: Clip; local: number } | null {
  let at = 0;
  for (let i = 0; i < e.clips.length; i++) {
    const clip = e.clips[i]!;
    if (t < at + clip.length || i === e.clips.length - 1) return { index: i, clip, local: Math.min(clip.length, t - at) };
    at += clip.length;
  }
  return null;
}

export default function VideoEditor() {
  const [edit, setEdit] = useState<Edit>(START);
  const [history, setHistory] = useState<Edit[]>([]);
  const [time, setTime] = useState(1.5);
  const [playing, setPlaying] = useState(false);
  // Nothing chosen at rest, so no glass sits on the picture until you press the words.
  const [chosen, setChosen] = useState<number | null>(null);
  const [ratio, setRatio] = useState<Ratio>('16:9');
  const [progress, setProgress] = useState<number | 'done' | null>(null);
  const [help, setHelp] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [editing, setEditing] = useState(false);
  const [retype, setRetype] = useState<string | null>(null);
  const [songOn, setSongOn] = useState(false);
  const surface = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const [room, setRoom] = useState({ w: 640, h: 360 });
  // Rendered on the server, the app can't know its room: the frame is sized in CSS (the same sum),
  // and the words on it wait for the room to be measured, then materialize where they belong.
  const [measured, setMeasured] = useState(false);
  const pictures = useRef(new Map<string, HTMLImageElement>());
  const length = total(edit);
  const here = locate(edit, time);

  /** Every change goes through here, so it can be undone. */
  const change = useCallback((next: Edit) => {
    setHistory((h) => [...h.slice(-49), edit]);
    setEdit(next);
  }, [edit]);
  const undo = () => {
    const last = history.at(-1);
    if (!last) return;
    setHistory(history.slice(0, -1));
    setEdit(last);
    setTime((t) => Math.min(t, Math.max(0, total(last) - 0.05)));
  };

  // ---------- the picture ----------
  useEffect(() => {
    for (const src of PICTURES) {
      const img = new Image();
      img.onload = () => draw();
      img.src = src;
      pictures.current.set(src, img);
    }
  }, []);
  const frame = useMemo(() => {
    const r = RATIOS[ratio];
    // Room for the drop shadow and the corner drop of a pane.
    const w = Math.max(120, Math.min(room.w - 24, (room.h - 16) * r));
    return { w: Math.round(w), h: Math.round(w / r) };
  }, [room, ratio]);
  useLayoutEffect(() => {
    const el = stage.current;
    if (!el) return;
    setRoom({ w: el.clientWidth, h: el.clientHeight });
    setMeasured(true);
    const ro = new ResizeObserver(() => setRoom({ w: el.clientWidth, h: el.clientHeight }));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  // The picture changes 30 times a second, like video (the clock and playhead still move every frame):
  // half the frames have nothing new to draw or send to the glass.
  const shown = Math.floor(time * 30) / 30;
  const draw = useCallback(() => {
    const c = canvas.current;
    const at = locate(edit, shown);
    const ctx = c?.getContext('2d');
    if (!c || !ctx) return;
    const H = 720;
    const W = Math.round(H * RATIOS[ratio]);
    if (c.width !== W || c.height !== H) [c.width, c.height] = [W, H];
    const img = at ? pictures.current.get(at.clip.src) : undefined;
    // Until its picture has loaded, the frame stays see-through (no dark box on the first frames).
    if (at && !(img?.complete && img.naturalWidth)) {
      ctx.clearRect(0, 0, W, H);
      if (surface.current) Glass.of(surface.current)?.repaint(c);
      return;
    }
    ctx.fillStyle = '#10202c';
    ctx.fillRect(0, 0, W, H);
    if (at && img?.complete && img.naturalWidth) {
      // A slow push in, as if the camera moved.
      const zoom = 1 + 0.12 * ((at.clip.from + at.local) / at.clip.full);
      const k = Math.max(W / img.naturalWidth, H / img.naturalHeight) * zoom;
      const dw = img.naturalWidth * k;
      const dh = img.naturalHeight * k;
      ctx.drawImage(img, (W - dw) / 2, (H - dh) / 2, dw, dh);
    }
    if (surface.current) Glass.of(surface.current)?.repaint(c);
  }, [edit, shown, ratio]);
  useEffect(draw, [draw, frame]);

  // ---------- playing ----------
  useEffect(() => {
    if (!playing) return;
    let last = performance.now();
    let id = 0;
    const tick = (now: number) => {
      const dt = (now - last) / 1000;
      last = now;
      setTime((t) => {
        const at = locate(edit, t);
        const next = t + dt * (at?.clip.fast ? 1.5 : 1);
        if (next >= length) {
          setPlaying(false);
          return length - 0.01;
        }
        return next;
      });
      id = requestAnimationFrame(tick);
    };
    id = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(id);
  }, [playing, edit, length]);
  const play = (on: boolean) => {
    if (on && time >= length - 0.05) setTime(0);
    setPlaying(on);
  };

  // ---------- editing ----------
  const cut = () => {
    if (!here || here.local < 0.5 || here.clip.length - here.local < 0.5) {
      setNotice('Move the playhead into the middle of a clip to cut it there.');
      return;
    }
    const { index, clip, local } = here;
    const a = { ...clip, length: local };
    const b = { ...clip, id: nextId++, from: clip.from + local, length: clip.length - local };
    change({ ...edit, clips: [...edit.clips.slice(0, index), a, b, ...edit.clips.slice(index + 1)] });
  };
  const setClip = (patch: Partial<Clip>) => {
    if (!here) return;
    change({ ...edit, clips: edit.clips.map((c, i) => (i === here.index ? { ...c, ...patch } : c)) });
  };
  const shift = (by: -1 | 1) => {
    if (!here) return;
    const to = here.index + by;
    if (to < 0 || to >= edit.clips.length) return;
    const clips = [...edit.clips];
    [clips[here.index], clips[to]] = [clips[to]!, clips[here.index]!];
    change({ ...edit, clips });
    const start = clips.slice(0, to).reduce((n, c) => n + c.length, 0);
    setTime(start + 0.05);
  };
  const remove = () => {
    if (!here || edit.clips.length < 2) {
      setNotice('A video needs at least one clip.');
      return;
    }
    change({ ...edit, clips: edit.clips.filter((_, i) => i !== here.index) });
    setTime((t) => Math.min(t, total({ ...edit, clips: edit.clips.filter((_, i) => i !== here.index) }) - 0.05));
    setEditing(false);
  };
  const addVideo = () => {
    const src = PICTURES[edit.clips.length % PICTURES.length]!;
    change({ ...edit, clips: [...edit.clips, { id: nextId++, src, from: 0, length: 6, full: 10, mute: false, fast: false }] });
    setTime(length + 0.05);
  };
  const addText = () => {
    const id = nextId++;
    change({ ...edit, words: [...edit.words, { id, text: 'New words', at: Math.min(time, Math.max(0, length - 4)), length: 4, x: 0.3, y: 0.4, scale: 1 }] });
    setChosen(id);
  };
  const setWords = (id: number, patch: Partial<Words>, quiet = false) => {
    const next = { ...edit, words: edit.words.map((w) => (w.id === id ? { ...w, ...patch } : w)) };
    if (quiet) setEdit(next);
    else change(next);
  };
  const removeWords = (id: number) => {
    change({ ...edit, words: edit.words.filter((w) => w.id !== id) });
    setChosen(null);
  };

  // ---------- saving (a demo: the frames are not encoded) ----------
  const save = () => {
    if (progress !== null) return;
    setPlaying(false);
    let p = 0;
    setProgress(0);
    const id = setInterval(() => {
      p += 0.025;
      if (p < 1) setProgress(p);
      else {
        clearInterval(id);
        setProgress('done');
        setNotice('Saved. (This is a demo, so no file was made.)');
        setTimeout(() => setProgress(null), 2200);
      }
    }, 80);
  };

  // ---------- keys ----------
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (t.closest('input, textarea, [contenteditable], button, [role="slider"]')) return;
      if (e.key === ' ') {
        e.preventDefault();
        play(!playing);
      } else if (e.key === 's' || e.key === 'S') cut();
      else if ((e.metaKey || e.ctrlKey) && e.key === 'z') {
        e.preventDefault();
        undo();
      }
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  });

  const clips: TimelineClip[] = useMemo(
    () => edit.clips.map((c) => ({ id: c.id, length: c.length, max: c.full - c.from, thumb: c.src, label: c.mute ? 'Muted' : undefined })),
    [edit.clips],
  );
  const showing = edit.words.filter((w) => time >= w.at && time < w.at + w.length);
  const words = edit.words.find((w) => w.id === chosen);

  return (
    <Surface ref={surface} className="ve app" aria-label="Video editor">
      <header className="ve-top">
        <Button shape="round" size="sm" hidden={history.length === 0} aria-label="Undo" onClick={undo}>
          <Icon name="undo" size={20} />
        </Button>
        <div className="ve-top-right">
          <Segmented size="sm" label="Video shape" value={ratio} onValueChange={(v) => setRatio(v as Ratio)} tray={false}
            options={[{ value: '16:9', label: '16:9', thumb: [58, 34] }, { value: '1:1', label: '1:1', thumb: [44, 44] }, { value: '9:16', label: '9:16', thumb: [34, 50] }]} className="ve-shape" />
          <ProgressButton progress={progress} onClick={save} size="sm">Save video</ProgressButton>
          <Popover label="Menu" size="sm">
            <p className="lg-menu-note">{edit.clips.length} clips, {fmt(length)}</p>
            <MenuItem onClick={() => { setEdit(START); setHistory([]); setTime(0); }}>Start again</MenuItem>
            <MenuItem onClick={() => setHelp(true)}>Help</MenuItem>
          </Popover>
        </div>
      </header>

      {notice && (
        <div className="ve-notice">
          <Notice onDismiss={() => setNotice(null)}>{notice}</Notice>
        </div>
      )}

      <div className="ve-stage" ref={stage}>
        <div
          className="ve-frame"
          style={
            measured
              ? { width: frame.w, height: frame.h }
              : { width: `max(120px, min(100cqw - 24px, (100cqh - 16px) * ${RATIOS[ratio]}))`, aspectRatio: String(RATIOS[ratio]) }
          }
        >
          <Media
            as="canvas"
            ref={canvas as never}
            live={playing}
            className="ve-canvas"
            aria-label="The video"
            role="img"
            // The first picture as the canvas's background, so it shows as soon as it has loaded,
            // before the app has drawn a frame.
            style={{ backgroundImage: `url(${START.clips[0]?.src})`, backgroundSize: 'cover', backgroundPosition: 'center' }}
          />
          {measured && showing.map((w) => (
            <Pane
              key={w.id}
              x={w.x * frame.w}
              y={w.y * frame.h}
              scale={w.scale}
              fontSize={Math.max(18, frame.h * 0.075)}
              selected={chosen === w.id}
              onSelect={(on) => setChosen(on ? w.id : chosen === w.id ? null : chosen)}
              onMove={(x, y) => setWords(w.id, { x: x / frame.w, y: y / frame.h }, true)}
              onResize={(scale) => setWords(w.id, { scale }, true)}
              aria-label={`${w.text}: press to choose, drag to move`}
            >
              <span style={{ color: '#fff', textShadow: '0 1px 14px rgb(8 50 90 / .45)' }}>{w.text}</span>
            </Pane>
          ))}
        </div>
      </div>

      <div className="ve-row">
        <div className="ve-play">
          <Toggle shape="round" fill={false} aria-label={playing ? 'Pause' : 'Play'} pressed={playing} onPressedChange={play} onContent={<Icon name="pause" size={20} />}>
            <Icon name="play" size={20} />
          </Toggle>
          <span className="ve-time">{fmt(time)} / {fmt(length)}</span>
        </div>
        <div className="ve-tools">
          {words && !editing ? (
            <Group>
              <Button onClick={() => setRetype(words.text)}>Edit text</Button>
              <ConfirmButton shape="round" aria-label="Delete this text" onConfirm={() => removeWords(words.id)}>
                <Icon name="trash" />
              </ConfirmButton>
              <Button onClick={() => setChosen(null)}>Done</Button>
            </Group>
          ) : (
            <>
              {!editing && (
                <Expand trigger={<Icon name="add" className="lg-plus" />} triggerLabel="Add">
                  <Button onClick={addVideo}><Icon name="film" size={19} /><span className="ve-word">Video</span></Button>
                  <Button onClick={addText}><Icon name="text" size={19} /><span className="ve-word">Text</span></Button>
                  <Button onClick={() => setNotice('Music is not part of this demo.')}><Icon name="music" size={19} /><span className="ve-word">Music</span></Button>
                </Expand>
              )}
              <Expand trigger="Edit clip" triggerShape="pill" replace open={editing} onOpenChange={setEditing}>
                <Button shape="round" aria-label="Cut at the playhead" onClick={cut}><Icon name="cut" /></Button>
                <Toggle shape="round" aria-label="Mute this clip" pressed={here?.clip.mute ?? false} onPressedChange={(mute) => setClip({ mute })} onContent={<Icon name="silent" />}>
                  <Icon name="sound" />
                </Toggle>
                <Toggle shape="round" aria-label="Play this clip faster" pressed={here?.clip.fast ?? false} onPressedChange={(fast) => setClip({ fast })} onContent="1.5×">1×</Toggle>
                <Button shape="round" className="ve-wide-only" aria-label="Move this clip earlier" onClick={() => shift(-1)} disabled={!here || here.index === 0}><Icon name="earlier" /></Button>
                <Button shape="round" className="ve-wide-only" aria-label="Move this clip later" onClick={() => shift(1)} disabled={!here || here.index === edit.clips.length - 1}><Icon name="later" /></Button>
                <ConfirmButton shape="round" aria-label="Delete this clip" onConfirm={remove}><Icon name="trash" /></ConfirmButton>
                <Button closes>Done</Button>
              </Expand>
            </>
          )}
        </div>
      </div>

      <div className="ve-line">
        <Timeline
          clips={clips}
          time={time}
          onSeek={(t) => { setPlaying(false); setTime(t); }}
          onTrim={(index, len, edge) =>
            change({
              ...edit,
              clips: edit.clips.map((c, i) => {
                if (i !== index) return c;
                if (edge === 'to') return { ...c, length: len };
                // The start moved: the end stays put in the footage, and the start can't go before its first frame.
                const end = c.from + c.length;
                const length = Math.min(len, end);
                return { ...c, from: end - length, length };
              }),
            })
          }
          aria-label="Clips"
        />
        <div className="ve-sounds">
          <Sound name="Slow morning" peaks={SONG} played={time / Math.max(0.01, length)} volume={0.7} pressed={songOn} onClick={() => setSongOn(!songOn)} />
        </div>
        <div className="ve-threads" aria-label="Text on the video">
          {edit.words.map((w) => (
            <Thread
              key={w.id}
              label={w.text}
              icon="text"
              pressed={chosen === w.id}
              active={time >= w.at && time < w.at + w.length}
              style={{ left: `${(w.at / length) * 100}%`, width: `${(Math.min(w.length, length - w.at) / length) * 100}%` }}
              onClick={() => { setChosen(chosen === w.id ? null : w.id); setTime(w.at + 0.05); setPlaying(false); }}
            />
          ))}
        </div>
      </div>

      <Dialog open={retype !== null} onClose={() => setRetype(null)} title="Text on the video">
        <form
          className="lg-row"
          onSubmit={(e) => {
            e.preventDefault();
            if (words && retype?.trim()) setWords(words.id, { text: retype.trim().slice(0, 40) });
            setRetype(null);
          }}
        >
          <input className="lg-input" style={{ flex: '1 1 220px' }} value={retype ?? ''} maxLength={40} aria-label="Text" onChange={(e) => setRetype(e.target.value)} />
          <button type="submit" className="lg-btn" data-tone="accent">Done</button>
        </form>
      </Dialog>
      <Dialog open={help} onClose={() => setHelp(false)} title="How it works">
        <p><strong>Cut and arrange.</strong> Drag along the clips to move the playhead. Point at the clip under it and drag its ends to trim it, or press Edit clip to cut, mute, speed up or move it.</p>
        <p><strong>Words on the picture.</strong> Press + and Text. Press the words to choose them, drag them, and pull the corner drop to resize.</p>
        <p><strong>Keys.</strong> Space plays and pauses, S cuts at the playhead, and Ctrl or ⌘ with Z undoes.</p>
      </Dialog>
    </Surface>
  );
}
