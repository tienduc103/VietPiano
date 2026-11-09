import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import type { Clef, Duration } from '../../core/lessons/types';
import { noteInfo, formatNoteName, MAX_BPM, MIN_BPM, type Arrow, type ToolNote } from '../../core/musicIntro/note';
import { pitchName, spellMidi, staffStep } from '../../core/musicIntro/pitch';
import type { ToolPrefs } from '../../core/musicIntro/progress';
import { isBlackKey, midiToPitchClass } from '../../core/music/notes';
import { renderNoteStaff, type RenderedNoteStaff } from '../../core/score/noteStaff';
import { scoreFontsReady } from '../../core/score/ScoreRenderer';
import { useMusicIntro } from '../../store/musicIntroStore';
import { PianoKeyboard } from '../PianoKeyboard';
import { Button, Toggle } from '../ui';

export function useToolPrefs(): ToolPrefs {
  return useMusicIntro((s) => s.prefs);
}

export interface StaffNote {
  id: string;
  note: ToolNote | { midi: null; duration: Duration; spelling: 'sharp' };
  tone?: 'current' | 'a' | 'b' | 'muted';
}

/** Khuông nhạc của công cụ. Nốt đổi cao độ → trượt từ vị trí cũ; đổi trường độ → hiệu ứng ngắn (không chặn thao tác). */
export function NoteStaff({
  clef,
  notes,
  width,
  window: win,
  zones,
  className = 'h-52',
  animate = true,
  onReady,
  testId = 'note-staff',
}: {
  clef: Clef;
  notes: readonly StaffNote[];
  width?: number;
  window?: readonly [number, number];
  zones?: boolean;
  className?: string;
  animate?: boolean;
  onReady?: (r: RenderedNoteStaff) => void;
  testId?: string;
}) {
  const host = useRef<HTMLDivElement>(null);
  const prev = useRef(new Map<string, { step: number; duration: Duration }>());
  const signature = JSON.stringify([clef, notes, width, win, zones]);
  const onReadyRef = useRef(onReady);
  onReadyRef.current = onReady;
  const [fontsReady, setFontsReady] = useState(false);
  useEffect(() => {
    let alive = true;
    void scoreFontsReady().then(() => alive && setFontsReady(true));
    return () => {
      alive = false;
    };
  }, []);

  useLayoutEffect(() => {
    if (!fontsReady || !host.current) return;
    const specs = notes.map((n) => {
      const spelled = n.note.midi === null ? null : spellMidi(n.note.midi, n.note.spelling);
      return {
        id: n.id,
        pitch: spelled ? pitchName(spelled) : null,
        duration: n.note.duration,
        step: spelled ? staffStep(spelled, clef) : 4,
        className: n.tone ? `note-tone-${n.tone}` : undefined,
      };
    });
    const r = renderNoteStaff(host.current, { clef, notes: specs, width, window: win, zones });
    const reduce = !animate || (typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches);
    if (!reduce) {
      for (const s of specs) {
        const before = prev.current.get(s.id);
        const el = r.elements.get(s.id);
        if (!before || !el?.animate) continue;
        if (before.step !== s.step) {
          el.animate([{ transform: `translateY(${(s.step - before.step) * 5}px)` }, { transform: 'translateY(0)' }], { duration: 130, easing: 'ease-out' });
        } else if (before.duration !== s.duration) {
          el.style.transformBox = 'fill-box';
          el.style.transformOrigin = 'center';
          el.animate([{ transform: 'scale(.75)', opacity: 0.4 }, { transform: 'scale(1)', opacity: 1 }], { duration: 130, easing: 'ease-out' });
        }
      }
    }
    prev.current = new Map(specs.map((s) => [s.id, { step: s.step, duration: s.duration }]));
    onReadyRef.current?.(r);
    // `signature` đại diện cho toàn bộ dữ liệu vẽ.
  }, [signature, fontsReady, animate]);

  return <div ref={host} data-testid={testId} className={`note-staff text-slate-900 dark:text-slate-100 [&>svg]:h-full [&>svg]:w-full ${className}`} />;
}

const WHITE_KEY_PX = 44;

/** Bàn phím 88 phím cuộn ngang (tự đưa nốt đang chọn vào vùng nhìn) hoặc một đoạn vừa khung (`fit`). */
export function ToolKeyboard({
  from = 21,
  to = 108,
  fit = false,
  selected,
  second,
  held,
  flash,
  labels,
  labelFor,
  onPress,
  onRelease,
  heightClass = 'h-32',
}: {
  from?: number;
  to?: number;
  fit?: boolean;
  selected: number | null;
  second?: number | null;
  held?: ReadonlySet<number>;
  flash?: { midi: number; kind: 'correct' | 'wrong' } | null;
  labels: boolean;
  labelFor?: (midi: number) => string;
  onPress: (m: number) => void;
  onRelease: (m: number) => void;
  heightClass?: string;
}) {
  const box = useRef<HTMLDivElement>(null);
  let whites = 0;
  for (let m = from; m <= to; m++) if (!isBlackKey(m)) whites++;
  const widthPx = whites * WHITE_KEY_PX;
  const focus = selected;
  useEffect(() => {
    const el = box.current;
    if (fit || !el || focus === null) return;
    let before = 0;
    for (let m = from; m < focus; m++) if (!isBlackKey(m)) before++;
    const center = (before + 0.5) * WHITE_KEY_PX;
    if (center < el.scrollLeft + 88 || center > el.scrollLeft + el.clientWidth - 88) el.scrollTo({ left: center - el.clientWidth / 2 });
  }, [focus, fit, from]);
  const scroll = (dir: 1 | -1) => box.current?.scrollBy({ left: dir * WHITE_KEY_PX * 7 });
  const highlighted = new Set<number>(held ? [...held].filter((m) => m !== selected) : []);
  if (second !== null && second !== undefined) highlighted.add(second);
  const defaultLabel = (m: number) => (labels && !isBlackKey(m) && midiToPitchClass(m) === 0 ? `C${Math.floor(m / 12) - 1}` : '');
  const keyboard = (
    <PianoKeyboard
      from={from}
      to={to}
      expected={selected}
      detected={null}
      flash={flash ?? null}
      labelStyle="solfege"
      highlighted={highlighted}
      labelFor={labelFor ?? defaultLabel}
      onPress={onPress}
      onRelease={onRelease}
    />
  );
  if (fit) return <div className={`w-full ${heightClass}`} data-testid="tool-keyboard">{keyboard}</div>;
  return (
    <div className="flex items-stretch gap-1">
      <button type="button" onClick={() => scroll(-1)} aria-label="Cuộn bàn phím sang trái" className="min-w-12 rounded-xl bg-violet-100 text-xl font-bold text-violet-800 dark:bg-slate-700 dark:text-violet-200">‹</button>
      <div ref={box} className={`min-w-0 flex-1 overflow-x-auto overflow-y-hidden rounded-lg ${heightClass}`} data-testid="tool-keyboard">
        <div className="h-full" style={{ width: widthPx }}>{keyboard}</div>
      </div>
      <button type="button" onClick={() => scroll(1)} aria-label="Cuộn bàn phím sang phải" className="min-w-12 rounded-xl bg-violet-100 text-xl font-bold text-violet-800 dark:bg-slate-700 dark:text-violet-200">›</button>
    </div>
  );
}

const PAD: { arrow: Arrow; label: string; hint: string; cell: string }[] = [
  { arrow: 'up', label: '↑', hint: 'Cao hơn', cell: 'col-start-2 row-start-1' },
  { arrow: 'left', label: '←', hint: 'Ngắn hơn', cell: 'col-start-1 row-start-2' },
  { arrow: 'down', label: '↓', hint: 'Thấp hơn', cell: 'col-start-2 row-start-2' },
  { arrow: 'right', label: '→', hint: 'Dài hơn', cell: 'col-start-3 row-start-2' },
];

export function ArrowPad({ onArrow, disabled }: { onArrow: (a: Arrow) => void; disabled?: boolean }) {
  return (
    <div className="grid grid-cols-[repeat(3,4.25rem)] grid-rows-[repeat(2,4rem)] gap-1.5" role="group" aria-label="Điều khiển nốt">
      {PAD.map((p) => (
        <button
          key={p.arrow}
          type="button"
          disabled={disabled}
          onClick={() => onArrow(p.arrow)}
          aria-label={p.hint}
          data-testid={`arrow-${p.arrow}`}
          className={`${p.cell} flex touch-manipulation flex-col items-center justify-center rounded-xl bg-gradient-to-b from-violet-500 to-fuchsia-500 leading-none font-bold text-white shadow active:brightness-90 disabled:opacity-40`}
        >
          <span className="text-2xl">{p.label}</span>
          <span className="mt-0.5 text-[11px] font-semibold">{p.hint}</span>
        </button>
      ))}
    </div>
  );
}

export function NoteInfoPanel({ note, clef, bpm, showName, prefs }: { note: ToolNote; clef: Clef; bpm: number; showName: boolean; prefs: ToolPrefs }) {
  const i = noteInfo(note, clef, bpm);
  const name = showName ? formatNoteName(i, { vi: prefs.viNames, intl: prefs.intlNames, octave: prefs.octave }) : '';
  const seconds = String(Math.round(i.seconds * 100) / 100).replace('.', ',');
  const beats = String(i.beats).replace('.', ',');
  return (
    <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-0.5 text-sm" data-testid="note-info">
          <dt className="text-slate-500 dark:text-slate-400">Tên nốt</dt>
          <dd className="min-h-5 font-bold" data-testid="info-name">{name || '—'}</dd>
          <dt className="text-slate-500 dark:text-slate-400">MIDI</dt>
          <dd data-testid="info-midi">{showName ? i.midi : '—'}</dd>
          <dt className="text-slate-500 dark:text-slate-400">Vị trí</dt>
          <dd data-testid="info-place">{showName ? i.placeText : '—'}</dd>
      <dt className="text-slate-500 dark:text-slate-400">Trường độ</dt>
      <dd className="font-bold" data-testid="info-duration">{i.durationName}</dd>
      <dt className="text-slate-500 dark:text-slate-400">Giá trị</dt>
      <dd data-testid="info-beats">{beats} phách</dd>
      <dt className="text-slate-500 dark:text-slate-400">Tempo</dt>
      <dd>{bpm} BPM</dd>
      <dt className="text-slate-500 dark:text-slate-400">Thời lượng</dt>
      <dd data-testid="info-seconds">{seconds} giây</dd>
    </dl>
  );
}

/** Thanh chạy đúng thời lượng nốt vừa phát. `runKey` đổi = chạy lại. */
export function BeatBar({ seconds, runKey, animate }: { seconds: number; runKey: number; animate: boolean }) {
  return (
    <div className="h-2.5 overflow-hidden rounded-full bg-violet-100 dark:bg-slate-700" aria-hidden data-testid="beat-bar">
      {runKey > 0 && animate && <div key={runKey} className="mi-beat-bar h-full rounded-full bg-gradient-to-r from-violet-500 to-fuchsia-500" style={{ animationDuration: `${seconds}s` }} />}
    </div>
  );
}

export function BpmSlider({ bpm, onChange }: { bpm: number; onChange: (v: number) => void }) {
  return (
    <label className="flex min-h-12 items-center gap-2 text-sm font-semibold">
      <span className="whitespace-nowrap">{bpm} BPM</span>
      <input
        type="range"
        min={MIN_BPM}
        max={MAX_BPM}
        value={bpm}
        aria-label="Tốc độ"
        data-testid="bpm"
        className="w-28 accent-fuchsia-500"
        onChange={(e) => onChange(Number(e.target.value))}
        onPointerUp={(e) => e.currentTarget.blur()}
      />
    </label>
  );
}

const PREF_ROWS: { key: keyof ToolPrefs; label: string }[] = [
  { key: 'viNames', label: 'Tên nốt tiếng Việt' },
  { key: 'intlNames', label: 'Tên nốt quốc tế' },
  { key: 'octave', label: 'Số quãng tám' },
  { key: 'keyLabels', label: 'Nhãn nốt trên phím đàn' },
  { key: 'keyHint', label: 'Gợi ý phím cần nhấn' },
  { key: 'autoPitch', label: 'Tự phát khi đổi cao độ' },
  { key: 'autoDuration', label: 'Tự phát khi đổi trường độ' },
  { key: 'clicks', label: 'Tiếng đếm phách' },
  { key: 'beatBar', label: 'Thanh thời gian trường độ' },
  { key: 'voice', label: 'Hướng dẫn bằng giọng nói' },
  { key: 'captions', label: 'Phụ đề lời giảng' },
  { key: 'animation', label: 'Hoạt ảnh' },
];

export function PrefsDialog({ onClose }: { onClose: () => void }) {
  const prefs = useToolPrefs();
  const setPrefs = useMusicIntro((s) => s.setPrefs);
  return (
    <div className="fixed inset-0 z-40 grid place-items-center bg-black/40 p-4" role="dialog" aria-modal aria-label="Tuỳ chọn hỗ trợ" data-testid="tool-prefs">
      <div className="max-h-full w-full max-w-md overflow-y-auto rounded-2xl bg-white p-5 shadow-xl dark:bg-slate-800">
        <h2 className="text-xl font-extrabold">Tuỳ chọn hỗ trợ</h2>
        <div className="mt-2 divide-y divide-violet-100 dark:divide-slate-700">
          {PREF_ROWS.map((r) => (
            <Toggle key={r.key} label={r.label} checked={prefs[r.key] as boolean} onChange={(v) => setPrefs({ [r.key]: v })} />
          ))}
        </div>
        <Button variant="primary" className="mt-3 w-full" onClick={onClose} data-testid="tool-prefs-close">Xong</Button>
      </div>
    </div>
  );
}

export function SmallToggle({ on, onClick, children, testId }: { on: boolean; onClick: () => void; children: ReactNode; testId?: string }) {
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={onClick}
      data-testid={testId}
      className={`min-h-12 rounded-xl px-3 text-sm font-semibold transition-colors ${on ? 'bg-fuchsia-600 text-white' : 'bg-violet-100 text-violet-800 dark:bg-slate-700 dark:text-violet-200'}`}
    >
      {children}
    </button>
  );
}
