// A control center made of liquidglass/react: switches that run together,
// sliders, a now-playing card, a focus timer, and a live change of tone.
import {
  Button,
  Group,
  Media,
  MenuItem,
  Popover,
  ProgressButton,
  Segmented,
  Slider,
  Surface,
  Toggle,
  Icon,
  type Tone,
} from '@ignaciocabeza/liquidglass/react';
import { useEffect, useRef, useState } from 'react';
import './control.css';

const base = import.meta.env.BASE_URL.replace(/\/?$/, '/');

export default function ControlCenter() {
  const [tone, setTone] = useState<Tone>('night');
  const [wifi, setWifi] = useState(true);
  const [bluetooth, setBluetooth] = useState(false);
  const [plane, setPlane] = useState(false);
  const [quiet, setQuiet] = useState(false);
  const [light, setLight] = useState(70);
  const [volume, setVolume] = useState(45);
  const [playing, setPlaying] = useState(false);
  const [focus, setFocus] = useState<number | 'done' | null>(null);
  const timer = useRef<ReturnType<typeof setInterval>>(undefined);
  useEffect(() => () => clearInterval(timer.current), []);

  const startFocus = () => {
    if (focus !== null) {
      clearInterval(timer.current);
      setFocus(null);
      return;
    }
    // Twenty-five minutes, shown in five seconds.
    let p = 0;
    setFocus(0);
    timer.current = setInterval(() => {
      p += 0.02;
      if (p < 1) setFocus(p);
      else {
        clearInterval(timer.current);
        setFocus('done');
        setTimeout(() => setFocus(null), 2000);
      }
    }, 100);
  };
  const flight = (on: boolean) => {
    setPlane(on);
    if (on) {
      setWifi(false);
      setBluetooth(false);
    }
  };

  return (
    <Surface tone={tone} className="cc app" aria-label="Control center">
      <div className="cc-grid">
        <section className="cc-card cc-net" aria-label="Connections">
          <Group merge={16}>
            <Toggle shape="round" size="lg" aria-label="Airplane mode" pressed={plane} onPressedChange={flight}>
              <span aria-hidden="true" style={{ fontSize: 24 }}>✈</span>
            </Toggle>
            <Toggle shape="round" size="lg" aria-label="Wi-Fi" pressed={wifi} onPressedChange={setWifi}>
              <Icon name="wifi" size={26} />
            </Toggle>
          </Group>
          <Group merge={16}>
            <Toggle shape="round" size="lg" aria-label="Bluetooth" pressed={bluetooth} onPressedChange={setBluetooth}>
              <span aria-hidden="true" style={{ fontSize: 22, fontWeight: 700 }}>ᛒ</span>
            </Toggle>
            <Popover label="More connections" align="start">
              <p className="lg-menu-note">{wifi ? 'Wi-Fi: Home' : 'Wi-Fi is off'}</p>
              <MenuItem onClick={() => setWifi(true)}>Home</MenuItem>
              <MenuItem onClick={() => setWifi(true)}>Café</MenuItem>
              <MenuItem>Network settings…</MenuItem>
            </Popover>
          </Group>
        </section>

        <section className="cc-card cc-play" aria-label="Now playing">
          <Media src={`${base}images/cover-2.svg`} alt="" className="cc-cover" shadow={false} />
          <div className="cc-song">
            <strong>Low tide</strong>
            <span>Mara &amp; the Gulls</span>
          </div>
          <Group merge={12}>
            <Toggle shape="round" fill={false} aria-label={playing ? 'Pause' : 'Play'} pressed={playing} onPressedChange={setPlaying} onContent={<Icon name="pause" size={20} />}>
              <Icon name="play" size={20} />
            </Toggle>
            <Button shape="round" size="sm" aria-label="Next song">
              <Icon name="next" size={20} />
            </Button>
          </Group>
        </section>

        <section className="cc-card cc-wide" aria-label="Focus">
          <Toggle pressed={quiet} onPressedChange={setQuiet} onContent={<><Icon name="moon" size={20} />Do not disturb</>}>
            <Icon name="bell" size={20} />
            Notifications on
          </Toggle>
          <ProgressButton progress={focus} onClick={startFocus} doneLabel={<><Icon name="tick" size={20} />Well done</>} aria-label={focus === null ? 'Start a focus session' : 'Stop the focus session'}>
            Focus 25 min
          </ProgressButton>
        </section>

        <section className="cc-card cc-sliders" aria-label="Light and sound">
          <Slider label="Brightness" icon="sun" value={light} onValueChange={setLight} valueText={(v) => `${v}%`} />
          <Slider label="Volume" icon="volume" value={volume} onValueChange={setVolume} valueText={(v) => `${v}%`} />
        </section>

        <section className="cc-card cc-wide" aria-label="Tone">
          <Segmented label="Tone" value={tone} onValueChange={(v) => setTone(v as Tone)}
            options={[{ value: 'sky', label: 'Sky' }, { value: 'dusk', label: 'Dusk' }, { value: 'mint', label: 'Mint' }, { value: 'night', label: 'Night' }]} />
        </section>
      </div>
      <p className="cc-dim" style={{ opacity: (100 - light) / 160 }} aria-hidden="true" />
    </Surface>
  );
}
