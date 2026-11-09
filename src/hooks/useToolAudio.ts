import { useCallback, useEffect, useRef, useState } from 'react';
import { soundOutput } from '../core/audio/SoundOutput';
import { microphoneInput } from '../core/input/MicrophoneInputProvider';
import { virtualInput } from '../core/input/VirtualInputProvider';
import { arrowFromEvent, type Arrow } from '../core/musicIntro/note';
import { TimelinePlayer, type PlayerStatus, type TimelineEvent, type TimerPort } from '../core/musicIntro/playback';
import { voiceTeacher } from '../core/voice/teacher';
import { useSettings } from '../store/settingsStore';
import { useNoteInput } from './useNoteInput';

const browserTimer: TimerPort = {
  now: () => performance.now(),
  setTimeout: (fn, ms) => window.setTimeout(fn, ms),
  clearTimeout: (id) => window.clearTimeout(id as number),
};

const player = new TimelinePlayer(soundOutput, browserTimer);

/** Dùng chung MỘT trình phát: chỉ một dòng kêu mỗi lúc trên toàn công cụ. Rời màn → dừng. */
export function useToolPlayer() {
  const [status, setStatus] = useState<PlayerStatus>('idle');
  const [current, setCurrent] = useState<TimelineEvent | null>(null);
  const alive = useRef(true);
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
      player.stop();
    };
  }, []);
  const play = useCallback((events: readonly TimelineEvent[], bpm: number, opts: { clicks?: boolean; onEnd?: () => void } = {}): boolean => {
    voiceTeacher.interrupt();
    setCurrent(null);
    return player.play(events, {
      bpm,
      clicks: opts.clicks,
      onEvent: (e) => alive.current && setCurrent(e),
      onStatus: (s) => {
        if (!alive.current) return;
        setStatus(s);
        if (s === 'idle') setCurrent(null);
      },
      onEnd: opts.onEnd,
    });
  }, []);
  return { status, current, play, pause: () => player.pause(), resume: () => player.resume(), stop: () => player.stop() };
}

export interface ToolInputEvent {
  midi: number;
  time: number;
  source: 'microphone' | 'virtual' | 'midi';
}

/**
 * Micro + đàn MIDI + bàn phím ảo + bàn phím máy tính → một chỗ. `held` = phím đang giữ.
 * Tiếng đàn khi bấm phím ảo: giữ phím thì ngân, thả thì tắt; rời màn → tắt hết (không kẹt). Đàn MIDI do `MidiSoundMonitor` lo tiếng.
 */
export function useToolInput(onNote: (e: ToolInputEvent) => void, opts: { onOff?: (e: ToolInputEvent) => void; listening?: boolean; computerKeys?: boolean } = {}) {
  const source = useSettings((s) => s.settings.inputSource);
  const [held, setHeld] = useState<ReadonlySet<number>>(new Set());
  const virtualHeld = useRef(new Set<number>());
  const change = (fn: (s: Set<number>) => void) =>
    setHeld((prev) => {
      const next = new Set(prev);
      fn(next);
      return next;
    });
  useNoteInput(
    {
      onNote: (e) => {
        if (e.source === 'virtual') {
          virtualHeld.current.add(e.midi);
          // Micro đang bật: dùng kiểu phát có chặn tiếng vọng để micro không nghe lại chính loa.
          if (microphoneInput.isActive()) soundOutput.playNote(e.midi, 0.5);
          else soundOutput.liveNoteOn(e.midi, 90);
        }
        if (e.source !== 'microphone') change((s) => s.add(e.midi));
        onNote(e);
      },
      onNoteOff: (e) => {
        if (e.source === 'virtual') {
          if (!virtualHeld.current.delete(e.midi)) return;
          soundOutput.liveNoteOff(e.midi);
        }
        change((s) => s.delete(e.midi));
        opts.onOff?.(e);
      },
    },
    source,
    { computerKeys: opts.computerKeys ?? true, listening: opts.listening ?? true },
  );
  useEffect(
    () => () => {
      for (const m of virtualHeld.current) soundOutput.liveNoteOff(m);
      virtualHeld.current.clear();
    },
    [],
  );
  return { held, press: (m: number) => virtualInput.press(m), release: (m: number) => virtualInput.release(m) };
}

/** Bốn phím mũi tên thật. Chỉ chặn hành vi mặc định khi công cụ thật sự nhận phím (`arrowFromEvent`). */
export function useArrowKeys(enabled: boolean, onArrow: (a: Arrow) => void): void {
  const ref = useRef(onArrow);
  ref.current = onArrow;
  useEffect(() => {
    if (!enabled) return;
    const down = (e: KeyboardEvent) => {
      const a = arrowFromEvent(e as unknown as Parameters<typeof arrowFromEvent>[0], true);
      if (!a) return;
      e.preventDefault();
      ref.current(a);
    };
    window.addEventListener('keydown', down);
    return () => window.removeEventListener('keydown', down);
  }, [enabled]);
}
