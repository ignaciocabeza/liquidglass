// The sound lane and the recording circle from the video editor.

/**
 * A waveform as one SVG path in a 1000×100 box, mirrored about the middle:
 * draw it with preserveAspectRatio="none" and fill="currentColor".
 * `peaks` are loudness values from 0 to 1, in order.
 */
export function wavePath(peaks: readonly number[], volume = 1): string {
  if (!peaks.length) return 'M0 50H1000';
  const n = peaks.length;
  const top: string[] = [];
  const bottom: string[] = [];
  for (let i = 0; i < n; i++) {
    const x = n === 1 ? 500 : (i / (n - 1)) * 1000;
    // Quiet stretches stay a hair thick, so the line never breaks; the ends taper in.
    const edge = Math.min(1, i / 3, (n - 1 - i) / 3);
    const h = Math.max(1.5, 46 * Math.min(1, Math.max(0, peaks[i] ?? 0)) * (0.25 + 0.75 * volume) * Math.max(0.2, edge));
    top.push(`${x.toFixed(1)} ${(50 - h).toFixed(1)}`);
    bottom.push(`${x.toFixed(1)} ${(50 + h).toFixed(1)}`);
  }
  return `M${top.join('L')}L${bottom.reverse().join('L')}Z`;
}

/** Loudness peaks that look like music, for demos and placeholders. */
export function samplePeaks(count = 120, seed = 1): number[] {
  return Array.from({ length: count }, (_, i) => {
    const x = i + seed * 17;
    return Math.min(1, Math.abs(0.62 * Math.sin(x * 0.83) * Math.sin(x * 0.29 + 1) + 0.5 * Math.sin(x * 1.9 + 2) * Math.sin(x * 0.47)) * 1.2);
  });
}

/**
 * Listens to the loudness of a stream (a microphone, a camera) and reports it,
 * 0 to 1, on every animation frame. Returns a function that stops listening.
 */
export function listenLevel(stream: MediaStream, report: (level: number) => void): () => void {
  const Audio = globalThis.AudioContext ?? (globalThis as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Audio || !stream.getAudioTracks().length) return () => {};
  const sound = new Audio();
  const ear = sound.createAnalyser();
  ear.fftSize = 512;
  const wave = new Float32Array(ear.fftSize);
  const source = sound.createMediaStreamSource(stream);
  source.connect(ear);
  let id = 0;
  const tick = (): void => {
    ear.getFloatTimeDomainData(wave);
    let sum = 0;
    for (const v of wave) sum += v * v;
    report(Math.min(1, Math.sqrt(sum / wave.length) * 5));
    id = requestAnimationFrame(tick);
  };
  id = requestAnimationFrame(tick);
  return () => {
    cancelAnimationFrame(id);
    source.disconnect();
    void sound.close();
  };
}
