import { type ButtonHTMLAttributes, type CSSProperties, forwardRef, type HTMLAttributes, type ReactNode, useEffect, useMemo, useRef } from 'react';
import { wavePath } from '../core/sound.ts';
import { cx, Icon } from './surface.tsx';

export interface SoundProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  /** Its name, shown on the left. */
  name: string;
  /** Loudness along the sound, 0 to 1 each. */
  peaks: readonly number[];
  /** 0 to 1: how much of it has played. That part is drawn at full strength. */
  played?: number;
  /** 0 to 1: draws a quieter sound thinner. Default 1. */
  volume?: number;
  /** Chosen: the tube fills with colour and the wave turns white. */
  pressed?: boolean;
  /** Room kept for the name, in px. Default 120. */
  nameWidth?: number;
}
/** A sound on the timeline: its waveform inside a glass tube. */
export const Sound = forwardRef<HTMLButtonElement, SoundProps>(function Sound(
  { name, peaks, played = 0, volume = 1, pressed, nameWidth = 120, className, style, ...rest },
  ref,
) {
  const d = useMemo(() => wavePath(peaks, volume), [peaks, volume]);
  return (
    <button
      ref={ref}
      type="button"
      className={cx('lg-sound', className)}
      data-glass=""
      aria-pressed={pressed}
      aria-label={rest['aria-label'] ?? name}
      style={{ ...style, '--lg-played': Math.max(0, Math.min(1, played)).toFixed(4), '--lg-wave-from': `${nameWidth}px` } as CSSProperties}
      {...rest}
    >
      <svg className="lg-wave" viewBox="0 0 1000 100" preserveAspectRatio="none" aria-hidden="true">
        <path className="lg-wave-rest" d={d} fill="currentColor" />
        <path className="lg-wave-played" d={d} fill="currentColor" />
      </svg>
      <span className="lg-sound-name">
        <Icon name="music" size={13} />
        {name}
      </span>
    </button>
  );
});

export interface TakeProps extends HTMLAttributes<HTMLDivElement> {
  /** A camera stream to show, mirrored. Without one it shows a microphone. */
  stream?: MediaStream | null;
  /** 0 to 1: how loud the input is now. The white ring grows with it. */
  level?: number;
  /** A countdown before recording, shown big in the middle. */
  count?: ReactNode;
  /** Its diameter in px. Default 180. */
  size?: number;
}
/** The recording circle: the camera (or a microphone) where the recording will go, with a ring that moves with the sound. */
export const Take = forwardRef<HTMLDivElement, TakeProps>(function Take(
  { stream, level = 0, count, size, className, style, ...rest },
  ref,
) {
  const video = useRef<HTMLVideoElement>(null);
  const camera = Boolean(stream?.getVideoTracks().length);
  useEffect(() => {
    const v = video.current;
    if (!v) return;
    v.srcObject = camera ? (stream ?? null) : null;
    if (camera) void v.play().catch(() => {});
  }, [stream, camera]);
  return (
    <div
      ref={ref}
      className={cx('lg-take', className)}
      data-mode={camera ? 'camera' : 'voice'}
      style={{ ...style, '--lg-level': Math.max(0, Math.min(1, level)).toFixed(3), ...(size ? { '--lg-take-size': `${size}px` } : {}) } as CSSProperties}
      {...rest}
    >
      <video ref={video} muted playsInline aria-hidden="true" />
      <Icon name="mic" />
      <span className="lg-take-count" aria-live="assertive">
        {count}
      </span>
    </div>
  );
});
