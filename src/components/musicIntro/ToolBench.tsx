import { useEffect, useRef, useState, type ReactNode } from 'react';
import type { Clef } from '../../core/lessons/types';
import { DURATION_BEATS } from '../../core/lessons/types';
import { formatNoteName, noteInfo, noteSeconds, type Arrow, type ToolNote } from '../../core/musicIntro/note';
import { intlName, spellMidi, viName } from '../../core/musicIntro/pitch';
import { useArrowKeys, useToolInput, useToolPlayer, type ToolInputEvent } from '../../hooks/useToolAudio';
import { ArrowPad, BeatBar, NoteInfoPanel, NoteStaff, ToolKeyboard, useToolPrefs, type StaffNote } from './ToolParts';

export interface BenchProps {
  note: ToolNote;
  /** Nốt thứ hai để so sánh (tô màu riêng). */
  other?: { note: ToolNote; label: string; activeLabel: string } | null;
  clef: Clef;
  bpm: number;
  showName?: boolean;
  /** Không bấm được mũi tên. */
  locked?: boolean;
  /** Công cụ có đang nhận phím mũi tên không. */
  arrowsEnabled?: boolean;
  onArrow: (a: Arrow) => void;
  /** Bấm phím đàn; không có = phím đàn chỉ để nghe. */
  onPiano?: (midi: number, e: ToolInputEvent) => void;
  /** Thay nốt được tô trên phím (khi phát giai điệu). */
  litMidi?: number | null;
  /** Khuông riêng (giai điệu); mặc định khuông của nốt đang chọn. */
  staff?: ReactNode;
  side?: ReactNode;
  children?: ReactNode;
  /** Trả về hàm phát nốt đang chọn cho nút bên ngoài. */
  playRef?: React.MutableRefObject<(() => void) | null>;
}

/** Mặt bàn chung của mọi tính năng: khuông – thông tin – bốn mũi tên – bàn phím, luôn suy ra từ cùng một nốt. */
export function ToolBench({ note, other, clef, bpm, showName = true, locked, arrowsEnabled = true, onArrow, onPiano, litMidi, staff, side, children, playRef }: BenchProps) {
  const prefs = useToolPrefs();
  const player = useToolPlayer();
  const [run, setRun] = useState(0);
  const [barSec, setBarSec] = useState(1);
  const fromPiano = useRef(false);

  const playNow = (n: ToolNote) => {
    if (!player.play([{ index: 0, midi: n.midi, startBeat: 0, beats: DURATION_BEATS[n.duration] }], bpm, { clicks: prefs.clicks })) return;
    setBarSec(noteSeconds(DURATION_BEATS[n.duration], bpm));
    setRun((r) => r + 1);
  };
  if (playRef) playRef.current = () => playNow(note);

  // Tự phát sau khi nốt đã đổi — đổi do phím đàn thì phím đã có tiếng riêng.
  const prev = useRef(note);
  useEffect(() => {
    const before = prev.current;
    prev.current = note;
    if (fromPiano.current) {
      fromPiano.current = false;
      return;
    }
    if ((before.midi !== note.midi && prefs.autoPitch) || (before.duration !== note.duration && prefs.autoDuration)) playNow(note);
    // Chỉ phản ứng khi cao độ / trường độ đổi.
  }, [note.midi, note.duration]);

  useArrowKeys(arrowsEnabled && !locked, onArrow);
  const input = useToolInput((e) => {
    if (!onPiano) return;
    fromPiano.current = e.midi !== prev.current.midi;
    player.stop();
    onPiano(e.midi, e);
  });

  const name = (midi: number) => {
    const s = spellMidi(midi);
    return formatNoteName({ vi: viName(s), intl: intlName(s), octave: s.octave }, { vi: prefs.viNames, intl: !prefs.viNames && prefs.intlNames, octave: prefs.octave });
  };
  const nameShown = showName;
  const labelFor = (m: number) => {
    if (other) {
      if (m === note.midi && m === other.note.midi) return `${other.activeLabel}·${other.label}`;
      if (m === note.midi) return other.activeLabel;
      if (m === other.note.midi) return other.label;
    }
    return prefs.keyLabels && showName && (m === note.midi || m % 12 === 0) ? name(m) : '';
  };

  const pairText = (n: ToolNote) => {
    const i = noteInfo(n, clef, bpm);
    return `${formatNoteName(i, { vi: prefs.viNames, intl: prefs.intlNames, octave: prefs.octave })}, ${i.durationName.toLowerCase()}`;
  };
  const staffNotes: StaffNote[] = other
    ? [
        { id: other.activeLabel, note, tone: 'a' as const },
        { id: other.label, note: other.note, tone: 'b' as const },
      ].sort((x, y) => x.id.localeCompare(y.id))
    : [{ id: 'main', note, tone: 'current' }];
  const selected = litMidi !== undefined ? litMidi : note.midi;

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-3">
      <div className="grid grid-cols-[minmax(0,1fr)] gap-3 lg:grid-cols-[minmax(0,1fr)_auto]">
        <div className="rounded-2xl bg-white/90 p-3 shadow-sm ring-1 ring-violet-100 dark:bg-slate-800/90 dark:ring-violet-900">
          {staff ?? <NoteStaff clef={clef} notes={staffNotes} width={other ? 300 : 240} animate={prefs.animation} className="h-72" />}
          {nameShown && !staff && (
            <div className="min-h-7 text-center text-lg font-extrabold" data-testid="staff-name">
              {other ? `${other.activeLabel}: ${pairText(note)}  ·  ${other.label}: ${pairText(other.note)}` : formatNoteName(noteInfo(note, clef, bpm), { vi: prefs.viNames, intl: prefs.intlNames, octave: prefs.octave })}
            </div>
          )}
        </div>
        <div className="grid content-start justify-items-center gap-3 rounded-2xl bg-white/90 p-3 shadow-sm ring-1 ring-violet-100 dark:bg-slate-800/90 dark:ring-violet-900">
          <ArrowPad onArrow={onArrow} disabled={locked} />
          <div className="w-full">
            <NoteInfoPanel note={note} clef={clef} bpm={bpm} showName={nameShown} prefs={prefs} />
            {prefs.beatBar && (
              <div className="mt-2">
                <BeatBar seconds={barSec} runKey={run} animate={prefs.animation} />
              </div>
            )}
          </div>
          {side}
        </div>
      </div>
      <ToolKeyboard selected={selected ?? null} second={other ? other.note.midi : null} held={input.held} labels={prefs.keyLabels} labelFor={labelFor} onPress={input.press} onRelease={input.release} />
      {children}
    </div>
  );
}
