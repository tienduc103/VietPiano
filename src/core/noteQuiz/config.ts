/**
 * Cài đặt của "Đố bé nốt gì?" (phụ huynh / giáo viên chọn trong bảng ⚙ trên màn chơi) + kiểm tra dữ liệu lưu.
 */
import { LETTERS, QUIZ_CLEFS, QUIZ_DURATIONS, type Letter, type QuizClef, type QuizDuration } from './staff';

/** Cao độ: tìm nốt theo tên · Trường độ: tìm nốt theo hình trường độ · Kết hợp: cả hai ("nốt Đô Tròn"). */
export type QuizMode = 'pitch' | 'duration' | 'both';
export const QUIZ_MODES: readonly QuizMode[] = ['pitch', 'duration', 'both'];
export const MODE_LABEL: Record<QuizMode, string> = { pitch: 'Cao độ', duration: 'Trường độ', both: 'Kết hợp' };

/** Khoá của ván: một khoá, hoặc Hỗn hợp (mỗi câu một khoá, mọi ô của câu cùng khoá). */
export type ClefChoice = QuizClef | 'mixed';
export const CLEF_CHOICES: readonly ClefChoice[] = [...QUIZ_CLEFS, 'mixed'];

export type ChoiceCount = 2 | 3 | 4 | 6;
export const CHOICE_COUNTS: readonly ChoiceCount[] = [2, 3, 4, 6];
export const QUESTION_COUNTS: readonly number[] = [5, 10, 15, 20];

/**
 * Tốc độ chơi: nhịp sau khi bé chạm đúng (tiếng đàn của nốt → lời khen → sang câu sau). Không phải giới hạn thời gian
 * trả lời — bé vẫn nghĩ bao lâu cũng được. Rất nhanh: cô không đọc lời khen (vẫn hiện chữ + tiếng đàn) để sang câu ngay.
 */
export type QuizPace = 'normal' | 'fast' | 'turbo';
export const QUIZ_PACES: readonly QuizPace[] = ['normal', 'fast', 'turbo'];
export const PACE_LABEL: Record<QuizPace, string> = { normal: 'Thong thả', fast: 'Nhanh', turbo: 'Rất nhanh' };

export interface PaceTiming {
  /** Tiếng đàn của nốt đúng: giây mỗi phách, tối thiểu / tối đa (giây). */
  toneSecPerBeat: number;
  toneMin: number;
  toneMax: number;
  /** Cô đọc lời khen bằng giọng. */
  praiseVoice: boolean;
  /** Sang câu sau khi đã yên lặng (hết tiếng đàn + lời cô) chừng này ms, và không sớm hơn `minAnsweredMs` kể từ lúc đúng. */
  quietMs: number;
  minAnsweredMs: number;
  /** Chờ tối đa (ms) phòng khi giọng đọc không báo xong. */
  maxWaitMs: number;
}

export const PACE_TIMING: Record<QuizPace, PaceTiming> = {
  // Như bản đầu: nốt tròn ngân 2 giây, cô khen xong chờ thêm 1,2 giây cho bé nhìn tên nốt + giải thích.
  normal: { toneSecPerBeat: 0.5, toneMin: 0.3, toneMax: 2, praiseVoice: true, quietMs: 1200, minAnsweredMs: 1500, maxWaitMs: 12000 },
  fast: { toneSecPerBeat: 0.3, toneMin: 0.25, toneMax: 1, praiseVoice: true, quietMs: 400, minAnsweredMs: 700, maxWaitMs: 8000 },
  turbo: { toneSecPerBeat: 0.2, toneMin: 0.2, toneMax: 0.6, praiseVoice: false, quietMs: 150, minAnsweredMs: 450, maxWaitMs: 3000 },
};

/** Thời lượng tiếng đàn (giây) của nốt có `beats` phách ở tốc độ chơi `pace`. */
export function toneSeconds(beats: number, pace: QuizPace): number {
  const t = PACE_TIMING[pace];
  return Math.min(t.toneMax, Math.max(t.toneMin, beats * t.toneSecPerBeat));
}

/** Tốc độ cô đọc: nhân với tốc độ đọc chung (Cài đặt → Cô giáo), chỉ trong trò này. */
export const VOICE_SPEEDS: readonly number[] = [0.85, 1, 1.2, 1.4];
export const VOICE_SPEED_LABEL: Record<number, string> = { 0.85: 'Chậm', 1: 'Vừa', 1.2: 'Nhanh', 1.4: 'Rất nhanh' };

export interface NoteQuizSettings {
  mode: QuizMode;
  clef: ClefChoice;
  choices: ChoiceCount;
  /** Nốt cần học (tên). */
  letters: Letter[];
  /** Phạm vi: một hay hai quãng tám quanh khoá (`clefRange`). */
  octaves: 1 | 2;
  /** Trường độ cần học. */
  durations: QuizDuration[];
  questions: number;
  /** Cô giáo gợi ý thông minh (tăng dần, theo nguyên nhân sai — `hints.ts`). Tắt: chỉ "thử lại nhé". */
  smartHints: boolean;
  /** Bắt đầu gợi ý sau 1 hay 2 lần chọn sai. */
  hintAfter: 1 | 2;
  /** Cô đọc gợi ý thành tiếng (tắt: chỉ hiện chữ). */
  hintVoice: boolean;
  /** Minh hoạ trực quan: khuông tô dòng / khe, hình mẫu trường độ. */
  hintVisual: boolean;
  /** Hỗ trợ tối đa cho bé nhỏ: gợi ý trực quan ngay lần sai đầu, cất ô sai nhanh hơn. */
  maxSupport: boolean;
  /** Cô tự đọc câu hỏi khi hiện câu mới (tắt: bấm 🔊 để nghe). */
  autoRead: boolean;
  /** Tốc độ chơi (nhịp sau khi trả lời đúng). */
  pace: QuizPace;
  /** Tốc độ cô đọc (× tốc độ đọc chung), một trong `VOICE_SPEEDS`. */
  voiceSpeed: number;
}

/**
 * Mặc định cho bé 4 tuổi: khoá Sol, Cao độ, 2 đáp án, Đô–Rê–Mi, 10 câu, cô tự đọc, gợi ý thông minh từ lần sai đầu tiên
 * (đọc + minh hoạ). Không giới hạn thời gian, không trừ điểm.
 */
export const DEFAULT_QUIZ_SETTINGS: NoteQuizSettings = {
  mode: 'pitch',
  clef: 'treble',
  choices: 2,
  letters: ['C', 'D', 'E'],
  octaves: 1,
  durations: ['w', 'h', 'q'],
  questions: 10,
  smartHints: true,
  hintAfter: 1,
  hintVoice: true,
  hintVisual: true,
  maxSupport: false,
  autoRead: true,
  pace: 'normal',
  voiceSpeed: 1,
};

export function sanitizeQuizSettings(raw: unknown): NoteQuizSettings {
  const d = DEFAULT_QUIZ_SETTINGS;
  if (!raw || typeof raw !== 'object') return { ...d, letters: [...d.letters], durations: [...d.durations] };
  const s = raw as Record<string, unknown>;
  const pick = <T>(list: readonly T[], v: unknown, fallback: T): T => (list.includes(v as T) ? (v as T) : fallback);
  const letters = Array.isArray(s.letters) ? LETTERS.filter((l) => (s.letters as unknown[]).includes(l)) : [];
  const durations = Array.isArray(s.durations) ? QUIZ_DURATIONS.filter((x) => (s.durations as unknown[]).includes(x)) : [];
  return {
    mode: pick(QUIZ_MODES, s.mode, d.mode),
    clef: pick(CLEF_CHOICES, s.clef, d.clef),
    choices: pick(CHOICE_COUNTS, s.choices, d.choices),
    letters: letters.length > 0 ? letters : [...d.letters],
    octaves: s.octaves === 2 ? 2 : 1,
    durations: durations.length > 0 ? durations : [...d.durations],
    questions: pick(QUESTION_COUNTS, s.questions, d.questions),
    // Bản đầu lưu `hints` (sai 2 lần → sáng ô đúng) → coi là bật / tắt gợi ý thông minh.
    smartHints: typeof s.smartHints === 'boolean' ? s.smartHints : typeof s.hints === 'boolean' ? s.hints : d.smartHints,
    hintAfter: s.hintAfter === 2 ? 2 : 1,
    hintVoice: typeof s.hintVoice === 'boolean' ? s.hintVoice : d.hintVoice,
    hintVisual: typeof s.hintVisual === 'boolean' ? s.hintVisual : d.hintVisual,
    maxSupport: typeof s.maxSupport === 'boolean' ? s.maxSupport : d.maxSupport,
    autoRead: typeof s.autoRead === 'boolean' ? s.autoRead : d.autoRead,
    pace: pick(QUIZ_PACES, s.pace, d.pace),
    voiceSpeed: pick(VOICE_SPEEDS, s.voiceSpeed, d.voiceSpeed),
  };
}

/** Số ô thật sự dùng: chế độ Trường độ chỉ có 5 hình trường độ khác nhau → tối đa 5 ô. */
export function effectiveChoices(s: Pick<NoteQuizSettings, 'mode' | 'choices'>): number {
  return s.mode === 'duration' ? Math.min(s.choices, QUIZ_DURATIONS.length) : s.choices;
}

/** Khoá kỷ lục: nội dung của ván (gợi ý không đổi điểm của câu đúng ngay → không tách kỷ lục). */
export function quizRecordKey(s: NoteQuizSettings): string {
  return [s.mode, s.clef, s.choices, s.letters.join(''), s.octaves, s.durations.join('.'), s.questions].join(':');
}
