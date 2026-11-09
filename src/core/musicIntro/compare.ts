/** So sánh hai nốt + câu hỏi luyện tập. Thuần: nhận RNG để test lặp lại được. */
import { DURATION_BEATS } from '../lessons/types';
import type { Random } from '../games/random';
import { DURATION_LADDER, type BasicDuration, type ToolNote } from './note';
import type { TimelineEvent } from './playback';

export type PitchRelation = 'a-higher' | 'b-higher' | 'same';
export type DurationRelation = 'a-longer' | 'b-longer' | 'same';

export interface Comparison {
  pitch: PitchRelation;
  semitones: number;
  duration: DurationRelation;
  /** Nốt dài hơn gấp bao nhiêu lần nốt ngắn (1 = bằng nhau). */
  ratio: number;
  aBeats: number;
  bBeats: number;
}

export function compareNotes(a: ToolNote, b: ToolNote): Comparison {
  const aBeats = DURATION_BEATS[a.duration];
  const bBeats = DURATION_BEATS[b.duration];
  return {
    pitch: a.midi === b.midi ? 'same' : a.midi > b.midi ? 'a-higher' : 'b-higher',
    semitones: Math.abs(a.midi - b.midi),
    duration: aBeats === bBeats ? 'same' : aBeats > bBeats ? 'a-longer' : 'b-longer',
    ratio: Math.max(aBeats, bBeats) / Math.min(aBeats, bBeats),
    aBeats,
    bBeats,
  };
}

const beatText = (b: number) => String(b).replace('.', ',');
const times = (r: number) => (r === 2 ? 'gấp đôi' : `gấp ${r} lần`);

export function pitchVerdict(c: Comparison): string {
  if (c.pitch === 'same') return 'Hai nốt cùng cao độ.';
  return c.pitch === 'a-higher' ? 'A cao hơn B.' : 'B cao hơn A.';
}

export function durationVerdict(c: Comparison): string {
  const beats = `A = ${beatText(c.aBeats)} phách, B = ${beatText(c.bBeats)} phách.`;
  if (c.duration === 'same') return `${beats} Hai nốt dài bằng nhau.`;
  return `${beats} ${c.duration === 'a-longer' ? 'A' : 'B'} dài ${times(c.ratio)} ${c.duration === 'a-longer' ? 'B' : 'A'}.`;
}

export type CompareTarget = 'a' | 'b' | 'a-then-b' | 'together';

/** Khoảng nghỉ giữa A và B khi nghe lần lượt (phách) để không dính vào nhau. */
export const COMPARE_GAP_BEATS = 0.5;

/** Chỉ số sự kiện: 0 = A, 1 = B. */
export function compareTimeline(a: ToolNote, b: ToolNote, target: CompareTarget): TimelineEvent[] {
  const ea = (startBeat: number): TimelineEvent => ({ index: 0, midi: a.midi, startBeat, beats: DURATION_BEATS[a.duration] });
  const eb = (startBeat: number): TimelineEvent => ({ index: 1, midi: b.midi, startBeat, beats: DURATION_BEATS[b.duration] });
  switch (target) {
    case 'a':
      return [ea(0)];
    case 'b':
      return [eb(0)];
    case 'a-then-b':
      return [ea(0), eb(DURATION_BEATS[a.duration] + COMPARE_GAP_BEATS)];
    case 'together':
      return [ea(0), eb(0)];
  }
}

export type CompareQuestionKind = 'higher' | 'lower' | 'longer' | 'same-pitch' | 'same-duration' | 'adjust-same-pitch' | 'adjust-double';

export const COMPARE_KINDS: readonly CompareQuestionKind[] = ['higher', 'lower', 'longer', 'same-pitch', 'same-duration', 'adjust-same-pitch', 'adjust-double'];

export interface CompareQuestion {
  kind: CompareQuestionKind;
  a: ToolNote;
  b: ToolNote;
  prompt: string;
  /** Trắc nghiệm; không có = câu điều chỉnh nốt B bằng mũi tên. */
  options?: string[];
  answer?: number;
}

const PITCHES = [60, 62, 64, 65, 67, 69, 71, 72];

function pick<T>(xs: readonly T[], rng: Random): T {
  return xs[Math.floor(rng() * xs.length)];
}

function note(midi: number, duration: BasicDuration): ToolNote {
  return { midi, duration, spelling: 'sharp' };
}

function distinctPair(rng: Random): [number, number] {
  const a = pick(PITCHES, rng);
  return [a, pick(PITCHES.filter((m) => m !== a), rng)];
}

const YES_NO = ['Có', 'Không'];

export function makeCompareQuestion(kind: CompareQuestionKind, rng: Random): CompareQuestion {
  const dur = () => pick(DURATION_LADDER, rng);
  switch (kind) {
    case 'higher':
    case 'lower': {
      const [x, y] = distinctPair(rng);
      const a = note(x, 'q');
      const b = note(y, 'q');
      const aWins = kind === 'higher' ? x > y : x < y;
      return { kind, a, b, prompt: kind === 'higher' ? 'Nốt nào cao hơn?' : 'Nốt nào thấp hơn?', options: ['Nốt A', 'Nốt B'], answer: aWins ? 0 : 1 };
    }
    case 'longer': {
      const d1 = dur();
      const d2 = pick(DURATION_LADDER.filter((d) => d !== d1), rng);
      const m = pick(PITCHES, rng);
      return { kind, a: note(m, d1), b: note(m, d2), prompt: 'Nốt nào dài hơn?', options: ['Nốt A', 'Nốt B'], answer: DURATION_BEATS[d1] > DURATION_BEATS[d2] ? 0 : 1 };
    }
    case 'same-pitch': {
      const same = rng() < 0.5;
      const [x, y] = distinctPair(rng);
      return { kind, a: note(x, 'q'), b: note(same ? x : y, 'h'), prompt: 'Hai nốt có cùng cao độ không?', options: YES_NO, answer: same ? 0 : 1 };
    }
    case 'same-duration': {
      const same = rng() < 0.5;
      const d1 = dur();
      const d2 = same ? d1 : pick(DURATION_LADDER.filter((d) => d !== d1), rng);
      const [x, y] = distinctPair(rng);
      return { kind, a: note(x, d1), b: note(y, d2), prompt: 'Hai nốt có cùng trường độ không?', options: YES_NO, answer: same ? 0 : 1 };
    }
    case 'adjust-same-pitch': {
      const [x, y] = distinctPair(rng);
      return { kind, a: note(x, 'q'), b: note(y, 'q'), prompt: 'Hãy điều chỉnh B để hai nốt có cùng cao độ.' };
    }
    case 'adjust-double': {
      // Nốt A phải có nốt gấp đôi trong năm hình nốt → không chọn nốt tròn.
      const d = pick(DURATION_LADDER.slice(0, -1), rng);
      const others = DURATION_LADDER.filter((x) => DURATION_BEATS[x] !== 2 * DURATION_BEATS[d]);
      return { kind, a: note(pick(PITCHES, rng), d), b: note(pick(PITCHES, rng), pick(others, rng)), prompt: 'Hãy điều chỉnh B dài gấp đôi A.' };
    }
  }
}

export function checkCompareChoice(q: CompareQuestion, choice: number): boolean {
  return q.answer === choice;
}

export function checkCompareAdjust(q: CompareQuestion, b: ToolNote): boolean {
  if (q.kind === 'adjust-same-pitch') return b.midi === q.a.midi;
  if (q.kind === 'adjust-double') return DURATION_BEATS[b.duration] === 2 * DURATION_BEATS[q.a.duration];
  return false;
}

export function compareHint(q: CompareQuestion, level: number): string {
  const c = compareNotes(q.a, q.b);
  switch (q.kind) {
    case 'higher':
    case 'lower':
    case 'same-pitch':
    case 'adjust-same-pitch':
      return level <= 0 ? 'Nghe lại hai nốt rồi nhìn: nốt nào nằm cao hơn trên khuông?' : pitchVerdict(c);
    case 'longer':
    case 'same-duration':
      return level <= 0 ? 'Đếm số phách của từng hình nốt.' : durationVerdict(c);
    case 'adjust-double':
      return level <= 0 ? 'Bấm → để nốt B dài hơn, ← để ngắn lại.' : `A dài ${beatText(c.aBeats)} phách, vậy B cần ${beatText(c.aBeats * 2)} phách.`;
  }
}
