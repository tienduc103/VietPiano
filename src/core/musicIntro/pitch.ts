/**
 * Cao độ của bộ công cụ Khám phá nốt: MỘT nguồn dữ liệu là số MIDI + cách ký âm (thăng / giáng);
 * tên nốt, vị trí trên khuông, phím đàn, tần số đều SUY RA từ đó, không lưu song song.
 */
import type { Clef } from '../lessons/types';
import { PIANO_MAX_MIDI, PIANO_MIN_MIDI, isBlackKey, midiToOctave, midiToPitchClass } from '../music/notes';

export type NoteLetter = 'C' | 'D' | 'E' | 'F' | 'G' | 'A' | 'B';
export type NoteAccidental = '' | '#' | 'b';
/** Phím đen viết thăng hay giáng; phím trắng không bị ảnh hưởng. */
export type Spelling = 'sharp' | 'flat';
/** Di chuyển theo nốt tự nhiên (mặc định) hay từng bán âm (nâng cao). */
export type StepMode = 'natural' | 'semitone';

export interface SpelledNote {
  letter: NoteLetter;
  accidental: NoteAccidental;
  octave: number;
}

const LETTERS: readonly NoteLetter[] = ['C', 'D', 'E', 'F', 'G', 'A', 'B'];
const SHARP: readonly (readonly [NoteLetter, NoteAccidental])[] = [
  ['C', ''], ['C', '#'], ['D', ''], ['D', '#'], ['E', ''], ['F', ''], ['F', '#'], ['G', ''], ['G', '#'], ['A', ''], ['A', '#'], ['B', ''],
];
const FLAT: readonly (readonly [NoteLetter, NoteAccidental])[] = [
  ['C', ''], ['D', 'b'], ['D', ''], ['E', 'b'], ['E', ''], ['F', ''], ['G', 'b'], ['G', ''], ['A', 'b'], ['A', ''], ['B', 'b'], ['B', ''],
];

export const VI_NOTE_NAME: Record<NoteLetter, string> = { C: 'Đô', D: 'Rê', E: 'Mi', F: 'Fa', G: 'Sol', A: 'La', B: 'Si' };

export function spellMidi(midi: number, spelling: Spelling = 'sharp'): SpelledNote {
  const [letter, accidental] = (spelling === 'flat' ? FLAT : SHARP)[midiToPitchClass(midi)];
  return { letter, accidental, octave: midiToOctave(midi) };
}

/** "C#4", "Bb3" — định dạng ký hiệu gọn của dự án. */
export function pitchName(n: SpelledNote): string {
  return `${n.letter}${n.accidental}${n.octave}`;
}

const SIGN: Record<NoteAccidental, string> = { '': '', '#': '♯', b: '♭' };

/** "Đô" / "Fa♯". */
export function viName(n: SpelledNote): string {
  return `${VI_NOTE_NAME[n.letter]}${SIGN[n.accidental]}`;
}

/** "C" / "F♯". */
export function intlName(n: SpelledNote): string {
  return `${n.letter}${SIGN[n.accidental]}`;
}

export function clampMidi(midi: number): number {
  return Math.min(PIANO_MAX_MIDI, Math.max(PIANO_MIN_MIDI, midi));
}

/**
 * Đi một bậc. `natural`: tới phím trắng kế tiếp (đang ở phím đen cũng về phím trắng gần nhất theo chiều đi);
 * `semitone`: từng bán âm. Không vượt dải 88 phím: tới biên trả lại nốt cũ.
 */
export function stepPitch(midi: number, dir: 1 | -1, mode: StepMode = 'natural'): number {
  let next = midi + dir;
  if (mode === 'natural') while (isBlackKey(next)) next += dir;
  return next < PIANO_MIN_MIDI || next > PIANO_MAX_MIDI ? midi : next;
}

/** Bậc của dòng kẻ dưới cùng, tính theo `octave * 7 + chỉ số chữ`: Sol = Mi4, Fa = Sol2. */
const BOTTOM_LINE: Record<Clef, number> = { treble: 4 * 7 + 2, bass: 2 * 7 + 4 };

/**
 * Vị trí trên khuông theo số bậc so với dòng 1 (0 = dòng 1, 1 = khe 1, 2 = dòng 2 … 8 = dòng 5).
 * Dấu hoá không đổi vị trí: Đô♯4 cùng chỗ với Đô4.
 */
export function staffStep(n: SpelledNote, clef: Clef): number {
  return n.octave * 7 + LETTERS.indexOf(n.letter) - BOTTOM_LINE[clef];
}

/** Phím trắng ứng với một vị trí trên khuông (kéo nốt lên xuống khuông). */
export function midiAtStep(step: number, clef: Clef): number {
  const index = step + BOTTOM_LINE[clef];
  const octave = Math.floor(index / 7);
  const semitone = [0, 2, 4, 5, 7, 9, 11][index - octave * 7];
  return (octave + 1) * 12 + semitone;
}

/** Bậc (so với dòng 1) của các dòng kẻ phụ cần vẽ cho nốt ở `step`. */
export function ledgerLines(step: number): number[] {
  const out: number[] = [];
  for (let s = -2; s >= step; s -= 2) out.push(s);
  for (let s = 10; s <= step; s += 2) out.push(s);
  return out;
}

export type StaffPlace =
  | { kind: 'line'; number: number }
  | { kind: 'space'; number: number }
  | { kind: 'above-staff' }
  | { kind: 'below-staff' }
  | { kind: 'ledger'; side: 'above' | 'below'; number: number }
  | { kind: 'ledger-space'; side: 'above' | 'below'; number: number };

export function staffPlace(step: number): StaffPlace {
  if (step >= 0 && step <= 8) return step % 2 === 0 ? { kind: 'line', number: step / 2 + 1 } : { kind: 'space', number: (step + 1) / 2 };
  if (step === -1) return { kind: 'below-staff' };
  if (step === 9) return { kind: 'above-staff' };
  const side = step < 0 ? 'below' : 'above';
  const beyond = side === 'below' ? -step : step - 8;
  return beyond % 2 === 0 ? { kind: 'ledger', side, number: beyond / 2 } : { kind: 'ledger-space', side, number: (beyond - 1) / 2 };
}

export function placeLabel(p: StaffPlace): string {
  switch (p.kind) {
    case 'line':
      return `Dòng ${p.number}`;
    case 'space':
      return `Khe ${p.number}`;
    case 'above-staff':
      return 'Sát trên dòng 5';
    case 'below-staff':
      return 'Sát dưới dòng 1';
    case 'ledger':
      return `Dòng kẻ phụ ${p.number} ${p.side === 'above' ? 'trên' : 'dưới'} khuông`;
    case 'ledger-space':
      return `${p.side === 'above' ? 'Trên' : 'Dưới'} dòng kẻ phụ ${p.number}`;
  }
}
