/**
 * Mô hình một nốt của công cụ + quy đổi trường độ. `noteInfo` là chỗ DUY NHẤT suy ra mọi thứ hiển thị / phát,
 * nên khuông nhạc, phím đàn, bảng thông tin và tiếng đàn không thể lệch nhau.
 */
import { DURATION_BEATS, type Clef, type Duration } from '../lessons/types';
import {
  intlName,
  ledgerLines,
  pitchName,
  placeLabel,
  spellMidi,
  staffPlace,
  staffStep,
  stepPitch,
  viName,
  type Spelling,
  type StaffPlace,
  type StepMode,
} from './pitch';

/** Thứ tự ← ngắn … dài → của năm hình nốt cơ bản. */
export const DURATION_LADDER = ['16', '8', 'q', 'h', 'w'] as const satisfies readonly Duration[];
export type BasicDuration = (typeof DURATION_LADDER)[number];

export const DURATION_NAME: Record<BasicDuration, string> = { '16': 'Móc kép', '8': 'Móc đơn', q: 'Đen', h: 'Trắng', w: 'Tròn' };

export function durationLabel(d: BasicDuration): string {
  return `Nốt ${DURATION_NAME[d].toLowerCase()}`;
}

export const MIN_BPM = 40;
export const MAX_BPM = 160;
export const DEFAULT_BPM = 60;

export function clampBpm(bpm: number): number {
  if (!Number.isFinite(bpm)) return DEFAULT_BPM;
  return Math.min(MAX_BPM, Math.max(MIN_BPM, Math.round(bpm)));
}

/** Thời gian nốt (giây) = số phách × 60 / BPM. */
export function noteSeconds(beats: number, bpm: number): number {
  return (beats * 60) / bpm;
}

export function stepDuration(d: BasicDuration, dir: 1 | -1): BasicDuration {
  const i = DURATION_LADDER.indexOf(d) + dir;
  return i < 0 || i >= DURATION_LADDER.length ? d : DURATION_LADDER[i];
}

export function isBasicDuration(v: unknown): v is BasicDuration {
  return typeof v === 'string' && (DURATION_LADDER as readonly string[]).includes(v);
}

export interface ToolNote {
  midi: number;
  duration: BasicDuration;
  spelling: Spelling;
}

export const DEFAULT_NOTE: ToolNote = { midi: 60, duration: 'q', spelling: 'sharp' };

export type Arrow = 'up' | 'down' | 'left' | 'right';

export interface ArrowResult {
  note: ToolNote;
  changed: 'pitch' | 'duration' | null;
}

/** ↑↓ đổi cao độ (giữ trường độ), ←→ đổi trường độ (giữ cao độ). Chạm biên → `changed: null`. */
export function applyArrow(note: ToolNote, arrow: Arrow, mode: StepMode = 'natural'): ArrowResult {
  if (arrow === 'up' || arrow === 'down') {
    const dir = arrow === 'up' ? 1 : -1;
    const midi = stepPitch(note.midi, dir, mode);
    if (midi === note.midi) return { note, changed: null };
    return { note: { ...note, midi, spelling: mode === 'semitone' && dir < 0 ? 'flat' : 'sharp' }, changed: 'pitch' };
  }
  const duration = stepDuration(note.duration, arrow === 'right' ? 1 : -1);
  return duration === note.duration ? { note, changed: null } : { note: { ...note, duration }, changed: 'duration' };
}

export interface NoteInfo {
  pitch: string;
  vi: string;
  intl: string;
  octave: number;
  midi: number;
  durationName: string;
  beats: number;
  bpm: number;
  seconds: number;
  step: number;
  place: StaffPlace;
  placeText: string;
  ledgers: number;
}

export function noteInfo(note: ToolNote, clef: Clef, bpm: number): NoteInfo {
  const spelled = spellMidi(note.midi, note.spelling);
  const step = staffStep(spelled, clef);
  const place = staffPlace(step);
  const beats = DURATION_BEATS[note.duration];
  return {
    pitch: pitchName(spelled),
    vi: viName(spelled),
    intl: intlName(spelled),
    octave: spelled.octave,
    midi: note.midi,
    durationName: durationLabel(note.duration),
    beats,
    bpm,
    seconds: noteSeconds(beats, bpm),
    step,
    place,
    placeText: placeLabel(place),
    ledgers: ledgerLines(step).length,
  };
}

/** Tên ghép theo các tuỳ chọn hiển thị: "Đô 4 (C4)". */
export function formatNoteName(info: Pick<NoteInfo, 'vi' | 'intl' | 'octave'>, opts: { vi: boolean; intl: boolean; octave: boolean }): string {
  const o = opts.octave ? info.octave : '';
  const vi = `${info.vi}${opts.octave ? ` ${o}` : ''}`;
  const intl = `${info.intl}${o}`;
  if (opts.vi && opts.intl) return `${vi} (${intl})`;
  if (opts.vi) return vi;
  if (opts.intl) return intl;
  return '';
}

export type ArrowKeyEventLike = {
  key: string;
  metaKey?: boolean;
  ctrlKey?: boolean;
  altKey?: boolean;
  shiftKey?: boolean;
  target?: { tagName?: string; isContentEditable?: boolean } | null;
};

const ARROW_OF: Record<string, Arrow> = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right' };

/**
 * Phím mũi tên thật có thuộc về công cụ không. Không nhận khi công cụ không có quyền điều khiển (`enabled` false, vd đang
 * mở hộp thoại), đang gõ trong ô nhập / ô chọn / thanh trượt, hay kèm phím bổ trợ — các trường hợp đó giữ hành vi mặc định.
 */
export function arrowFromEvent(e: ArrowKeyEventLike, enabled: boolean): Arrow | null {
  if (!enabled || e.metaKey || e.ctrlKey || e.altKey || e.shiftKey) return null;
  const arrow = ARROW_OF[e.key];
  if (!arrow) return null;
  const tag = e.target?.tagName?.toUpperCase();
  if (e.target?.isContentEditable || tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return null;
  return arrow;
}
