/** Luyện nghe ngược: sinh câu hỏi (đáp án không nằm trong phần hiển thị), chấm riêng cao độ / trường độ, thống kê và gợi ý. */
import { DURATION_BEATS } from '../lessons/types';
import type { Random } from '../games/random';
import { midiToName } from '../music/notes';
import type { BasicDuration, ToolNote } from './note';
import type { TimelineEvent } from './playback';

export type EarMode = 'pitch' | 'duration' | 'combined' | 'sequence';
export type EarLevel = 'easy' | 'medium' | 'hard';

export const EAR_MODE_LABEL: Record<EarMode, string> = { pitch: 'Cao độ', duration: 'Trường độ', combined: 'Kết hợp', sequence: 'Chuỗi nốt' };
export const EAR_LEVEL_LABEL: Record<EarLevel, string> = { easy: 'Dễ', medium: 'Trung bình', hard: 'Khó' };

export interface EarLevelSpec {
  pool: readonly number[];
  durations: readonly BasicDuration[];
  showNames: boolean;
  /** Mặc định bật tiếng đếm phách. */
  clicks: boolean;
  /** Số gợi ý được xem mỗi câu. */
  hints: number;
  sequence: readonly [number, number];
}

export const EAR_LEVELS: Record<EarLevel, EarLevelSpec> = {
  easy: { pool: [60, 64, 67, 72], durations: ['q', 'h', 'w'], showNames: true, clicks: true, hints: 2, sequence: [2, 2] },
  medium: { pool: [60, 62, 64, 65, 67, 69, 71, 72], durations: ['8', 'q', 'h', 'w'], showNames: false, clicks: true, hints: 1, sequence: [2, 3] },
  hard: { pool: [55, 57, 59, 60, 62, 64, 65, 67, 69, 71, 72, 74, 76, 77, 79], durations: ['16', '8', 'q', 'h', 'w'], showNames: false, clicks: false, hints: 0, sequence: [2, 4] },
};

export interface EarQuestion {
  mode: EarMode;
  level: EarLevel;
  /** Đáp án — UI chỉ dùng để phát tiếng và chấm, không được vẽ trước khi có kết quả. */
  target: ToolNote[];
  /** Nốt khởi đầu hiển thị (khác đáp án ở phần được hỏi). */
  start: ToolNote;
}

function pick<T>(xs: readonly T[], rng: Random): T {
  return xs[Math.floor(rng() * xs.length)];
}

const toNote = (midi: number, duration: BasicDuration): ToolNote => ({ midi, duration, spelling: 'sharp' });

export function makeEarQuestion(mode: EarMode, level: EarLevel, rng: Random): EarQuestion {
  const spec = EAR_LEVELS[level];
  const midi = pick(spec.pool, rng);
  const duration = pick(spec.durations, rng);
  const otherMidi = () => pick(spec.pool.filter((m) => m !== midi), rng);
  const otherDur = () => pick(spec.durations.filter((d) => d !== duration), rng);
  switch (mode) {
    case 'pitch':
      return { mode, level, target: [toNote(midi, 'q')], start: toNote(otherMidi(), 'q') };
    case 'duration':
      // Cùng cao độ: câu hỏi chỉ khác ở độ dài.
      return { mode, level, target: [toNote(midi, duration)], start: toNote(midi, otherDur()) };
    case 'combined':
      return { mode, level, target: [toNote(midi, duration)], start: toNote(otherMidi(), otherDur()) };
    case 'sequence': {
      const [min, max] = spec.sequence;
      const n = min + Math.floor(rng() * (max - min + 1));
      const target = Array.from({ length: n }, () => toNote(pick(spec.pool, rng), pick(spec.durations, rng)));
      return { mode, level, target, start: toNote(spec.pool[0], 'q') };
    }
  }
}

/** Khoảng nghỉ giữa các nốt của chuỗi mẫu: mỗi nốt có điểm kết thúc rõ, không lẫn với đuôi ngân. */
export const EAR_GAP_BEATS = 0.25;

export function earTimeline(q: EarQuestion): TimelineEvent[] {
  let beat = 0;
  return q.target.map((n, index) => {
    const e: TimelineEvent = { index, midi: n.midi, startBeat: beat, beats: DURATION_BEATS[n.duration] };
    beat += e.beats + EAR_GAP_BEATS;
    return e;
  });
}

export interface EarGrade {
  correct: boolean;
  /** null = câu này không hỏi tiêu chí đó. */
  pitchCorrect: boolean | null;
  durationCorrect: boolean | null;
  pitchHits: number;
  durationHits: number;
  total: number;
  /** Cặp [đáp án, đã chọn] sai cao độ. */
  confusions: [number, number][];
}

export function gradeEar(q: EarQuestion, answer: readonly ToolNote[]): EarGrade {
  const askPitch = q.mode !== 'duration';
  const askDuration = q.mode !== 'pitch';
  let pitchHits = 0;
  let durationHits = 0;
  const confusions: [number, number][] = [];
  q.target.forEach((t, i) => {
    const a = answer[i];
    if (a?.midi === t.midi) pitchHits++;
    else if (a && askPitch) confusions.push([t.midi, a.midi]);
    if (a?.duration === t.duration) durationHits++;
  });
  const total = q.target.length;
  const pitchCorrect = askPitch ? pitchHits === total : null;
  const durationCorrect = askDuration ? durationHits === total : null;
  return { correct: answer.length === total && pitchCorrect !== false && durationCorrect !== false, pitchCorrect, durationCorrect, pitchHits, durationHits, total, confusions };
}

/** Chỉ được kiểm tra sau khi đã nghe được mẫu ít nhất một lần. Không phát được âm thanh → câu không tính. */
export function canCheckEar(plays: number, audioOk: boolean): boolean {
  return audioOk && plays > 0;
}

export function earHint(q: EarQuestion, level: number): string {
  const t = q.target[0];
  if (q.mode === 'duration') return level === 0 ? 'Đếm số tiếng gõ trong lúc nốt kêu.' : `Nốt dài ${String(DURATION_BEATS[t.duration]).replace('.', ',')} phách.`;
  const dir = t.midi > q.start.midi ? 'cao hơn' : t.midi < q.start.midi ? 'thấp hơn' : 'bằng';
  return level === 0 ? `Âm mẫu ${dir} nốt khởi đầu.` : `Âm mẫu là ${midiToName(t.midi)}.`;
}

export interface EarHistoryPoint {
  at: number;
  correct: boolean;
}

export interface EarStats {
  questions: number;
  correct: number;
  replays: number;
  attempts: number;
  pitchRight: number;
  pitchTotal: number;
  durationRight: number;
  durationTotal: number;
  /** "G4>A4" (đáp án > đã chọn) → số lần. */
  confusions: Record<string, number>;
  history: EarHistoryPoint[];
}

export const EMPTY_EAR_STATS: EarStats = { questions: 0, correct: 0, replays: 0, attempts: 0, pitchRight: 0, pitchTotal: 0, durationRight: 0, durationTotal: 0, confusions: {}, history: [] };

const MAX_EAR_HISTORY = 100;

export function recordEar(s: EarStats, g: EarGrade, extra: { replays: number; attempts: number; at: number }): EarStats {
  const confusions = { ...s.confusions };
  for (const [t, a] of g.confusions) {
    const k = `${midiToName(t)}>${midiToName(a)}`;
    confusions[k] = (confusions[k] ?? 0) + 1;
  }
  return {
    questions: s.questions + 1,
    correct: s.correct + (g.correct ? 1 : 0),
    replays: s.replays + extra.replays,
    attempts: s.attempts + extra.attempts,
    pitchRight: s.pitchRight + (g.pitchCorrect === null ? 0 : g.pitchHits),
    pitchTotal: s.pitchTotal + (g.pitchCorrect === null ? 0 : g.total),
    durationRight: s.durationRight + (g.durationCorrect === null ? 0 : g.durationHits),
    durationTotal: s.durationTotal + (g.durationCorrect === null ? 0 : g.total),
    confusions,
    history: [...s.history, { at: extra.at, correct: g.correct }].slice(-MAX_EAR_HISTORY),
  };
}

/** Tự chọn độ khó theo 10 câu gần nhất: ≥ 80% lên, < 50% xuống. Chưa đủ 5 câu thì giữ mức hiện tại. */
export function recommendEarLevel(s: EarStats, current: EarLevel): EarLevel {
  const recent = s.history.slice(-10);
  if (recent.length < 5) return current;
  const rate = recent.filter((h) => h.correct).length / recent.length;
  const order: EarLevel[] = ['easy', 'medium', 'hard'];
  const i = order.indexOf(current);
  if (rate >= 0.8) return order[Math.min(2, i + 1)];
  if (rate < 0.5) return order[Math.max(0, i - 1)];
  return current;
}

export function topConfusions(s: EarStats, n = 3): { pair: string; count: number }[] {
  return Object.entries(s.confusions)
    .sort((a, b) => b[1] - a[1])
    .slice(0, n)
    .map(([pair, count]) => ({ pair, count }));
}

/** Nhận xét thân thiện + bài nên ôn; không chê. */
export function earAdvice(s: EarStats): string {
  if (s.questions === 0) return 'Bấm Nghe mẫu rồi tìm nốt bằng các phím mũi tên nhé.';
  const p = s.pitchTotal ? s.pitchRight / s.pitchTotal : 1;
  const d = s.durationTotal ? s.durationRight / s.durationTotal : 1;
  if (p >= 0.8 && d >= 0.8) return 'Tai nghe của bạn đang tiến bộ rất tốt! Thử mức khó hơn nhé.';
  if (p <= d) return 'Hãy ôn thêm bài "Khám phá cao độ" và nghe mẫu nhiều lần trước khi trả lời.';
  return 'Hãy ôn thêm bài "Khám phá trường độ" và bật tiếng đếm phách để dễ nhận biết.';
}
