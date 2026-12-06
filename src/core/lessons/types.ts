import type { DynamicMark } from '../music/dynamics';
import type { KeySignature } from '../music/keySignature';

export type Clef = 'treble' | 'bass';

/** Trường độ theo ký hiệu VexFlow: w=tròn, h=trắng, q=đen, 8=móc đơn, 16=móc kép; hậu tố d = có chấm. */
export type Duration = 'w' | 'hd' | 'h' | 'qd' | 'q' | '8d' | '8' | '16';

export const DURATION_BEATS: Record<Duration, number> = {
  w: 4,
  hd: 3,
  h: 2,
  qd: 1.5,
  q: 1,
  '8d': 0.75,
  '8': 0.5,
  '16': 0.25,
};

export type LessonCategory = 'notes' | 'scale' | 'right-hand' | 'left-hand' | 'both-hands' | 'kids' | 'song';

export type Hand = 'right' | 'left';
/** Tay chơi cả bài; 'both' = bài hai tay (mỗi nốt ghi tay riêng, vẽ trên khuông đôi). */
export type LessonHand = Hand | 'both';
/** Khoá của bài; 'grand' = khuông đôi (Sol trên cho tay phải, Fa dưới cho tay trái). */
export type LessonClef = Clef | 'grand';

export const HAND_LABEL: Record<LessonHand, string> = { right: 'Tay phải', left: 'Tay trái', both: 'Hai tay' };
export const CLEF_LABEL: Record<LessonClef, string> = { treble: 'Khoá Sol', bass: 'Khoá Fa', grand: 'Khuông đôi' };

/** Số ngón tay: 1 = ngón cái, 2 = trỏ, 3 = giữa, 4 = áp út, 5 = út (cả hai tay). */
export type Finger = 1 | 2 | 3 | 4 | 5;

/**
 * Nốt tay phải đánh CÙNG LÚC với nốt giai điệu (quãng 3, quãng 6, quãng 8… — ký hiệu "E4+C5/h:1+5"),
 * luôn thấp hơn nốt giai điệu (nốt giai điệu là nốt cao nhất của chùm), cùng trường độ.
 * Micro chỉ nhận một nốt mỗi lúc → chỉ chấm nốt giai điệu; đàn MIDI / bàn phím ảo chấm đủ cả chùm.
 */
export interface HarmonyNote {
  pitch: string;
  midi: number;
  finger?: Finger;
  fingerCircled?: boolean;
}

export interface LessonNote {
  /** Tên nốt khoa học, vd "C4", "F#3". Chùm nốt tay phải: nốt cao nhất (giai điệu). */
  pitch: string;
  midi: number;
  duration: Duration;
  /** Ngón tay gợi ý (vẽ trên khuông nhạc). */
  finger?: Finger;
  /** Số ngón vẽ khoanh tròn (③) như bản in — thường đánh dấu ngón 3 trên phím đen. */
  fingerCircled?: boolean;
  /** Nốt hoà âm tay phải đánh cùng nốt giai điệu, thấp → cao (bài khuông đôi có phần đệm). */
  harmony?: HarmonyNote[];
  /** Tay chơi nốt này — chỉ có ở bài hai tay. */
  hand?: Hand;
  /** Nối (dấu nối) sang nốt ngay sau — cùng cao độ, kêu một lần (giai điệu tự tạo: nốt vắt qua vạch nhịp). */
  tie?: boolean;
  /** Dấu lặng (ký hiệu "R", `pitch` = "R", `midi` = -1), giữ phách trên khuông nhưng không chờ nhấn phím. */
  rest?: boolean;
}

export const REST_PITCH = 'R';

/**
 * Một nốt hoặc hợp âm của phần đệm tay trái, vẽ trên khuông Fa CÙNG LÚC với giai điệu.
 * Micro: app không chấm phần đệm (chỉ nhận một nốt mỗi lúc) — người học đánh kèm, app chấm giai điệu tay phải.
 * Đàn MIDI / bàn phím ảo (chế độ Chờ/Đếm nốt): chấm cả hai tay theo `accompanimentByNote`.
 */
export interface AccompanimentNote {
  /** Các nốt của hợp âm, từ thấp lên cao; rỗng = dấu lặng tay trái. */
  pitches: string[];
  midis: number[];
  duration: Duration;
  /** Ngón tay cho từng nốt (cùng thứ tự `pitches`). */
  fingers: (Finger | undefined)[];
  /** Số ngón nào vẽ khoanh tròn (cùng thứ tự `pitches`). */
  fingersCircled: boolean[];
}

/** Chữ đánh dấu đoạn (A, B…) vẽ trong khung vuông ở đầu ô nhịp. */
export interface LessonSection {
  /** Số ô nhịp như trên bản nhạc (bắt đầu từ 1, ô lấy đà không đánh số). */
  measure: number;
  label: string;
}

/** Ký hiệu hợp âm ("C", "G7/B", "Fm/Ab") vẽ phía trên khuông Sol, ở nốt giai điệu `index`. */
export interface ChordSymbol {
  index: number;
  symbol: string;
}

/** Dấu to dần / nhỏ dần (cresc. / dim.) từ nốt giai điệu `from` tới hết nốt `to`. */
export interface Hairpin {
  from: number;
  to: number;
  type: 'cresc' | 'dim';
}

/**
 * Ký hiệu pedal vang: đạp từ đầu ô `from` tới hết ô `to` (chỉ số ô từ 0, gồm cả ô lấy đà).
 * Đổi pedal giữa ô nhịp (theo hợp âm): `fromBeat` = đạp muộn hơn đầu ô `from` bấy nhiêu phách (nốt đen),
 * `toBeat` = nhả ở phách này của ô `to` (không có = hết ô).
 */
export interface PedalMark {
  from: number;
  to: number;
  fromBeat?: number;
  toBeat?: number;
}

/** Cấp độ bản phối của một bài có nhiều bản (Cơ bản / Trung cấp / Nâng cao). */
export type ArrangementLevel = 1 | 2 | 3;

export const ARRANGEMENT_LEVEL_LABEL: Record<ArrangementLevel, string> = { 1: 'Cơ bản', 2: 'Trung cấp', 3: 'Nâng cao' };

export interface Lesson {
  id: string;
  title: string;
  description: string;
  category: LessonCategory;
  clef: LessonClef;
  /** [số phách mỗi ô nhịp, giá trị phách] — mẫu số 4 hoặc 8. */
  timeSignature: [number, 4 | 8];
  /** Hoá biểu đầu khuông; mặc định Đô trưởng (không dấu hoá). */
  keySignature?: KeySignature;
  /** Nhịp lấy đà: độ dài (tính bằng nốt đen) của ô nhịp đầu chưa đủ phách. */
  pickup?: number;
  difficulty: 1 | 2 | 3;
  hand: LessonHand;
  notes: LessonNote[];
  /** Phần đệm tay trái đánh cùng lúc với `notes` (chỉ ở bài khuông đôi); có phần đệm thì `notes` là giai điệu tay phải. */
  accompaniment?: AccompanimentNote[];
  /** Chữ đánh dấu đoạn (A, B…) như bản in. */
  sections?: LessonSection[];
  /** Dấu sắc thái (p, f…) đặt ở nốt `index` của `notes`, có hiệu lực tới dấu sau. */
  dynamics?: { index: number; mark: DynamicMark }[];
  /** To dần / nhỏ dần giữa hai dấu sắc thái (vẽ hình nêm, nghe mẫu tăng / giảm lực gõ dần). */
  hairpins?: Hairpin[];
  /** Ký hiệu pedal vang (xem `PedalMark`). */
  pedal?: PedalMark[];
  /** Pedal chỉ là gợi ý (bản Cơ bản): vẫn vẽ + nghe mẫu có ngân, nhưng không chấm pedal. */
  pedalOptional?: boolean;
  /** Ký hiệu hợp âm phía trên khuông (bật / tắt ở màn Luyện tập). */
  chordSymbols?: ChordSymbol[];
  /** Bản phối thuộc một bài nhiều cấp độ (`family` = mã bài chung, xem `lessons/arrangements`). */
  arrangement?: { family: string; level: ArrangementLevel };
  /** Khoảng nhịp độ tham khảo (♩/phút). */
  tempoRange?: [number, number];
  /** Bài là một đoạn cắt ra để luyện (ô `from`…`to` theo số in của bài gốc, ô lấy đà = 0). */
  slice?: { from: number; to: number };
  /** Tuyển tập khuông đôi: chỉ hiện ở trang Thư viện bài hát, không hiện trong Thư viện bài ở trang chủ. */
  repertoire?: boolean;
  /** Ghi chú nguồn gốc bản nhạc (bản quyền). */
  source?: string;
  /** Nhịp độ gợi ý cho chế độ chạy theo nhịp (nốt đen/phút); mặc định DEFAULT_TEMPO_BPM. */
  tempo?: number;
  /** Màu chữ đánh dấu tên bài khác biệt trong thư viện (lớp Tailwind hoặc mã màu CSS). */
  titleColor?: string;
}

/** Số lần nhấn phím của dòng giai điệu, bỏ dấu lặng và phần ngân của nốt nối. */
export function melodyNoteCount(notes: readonly LessonNote[]): number {
  return notes.filter((note, i) => !note.rest && !notes[i - 1]?.tie).length;
}

/** Tay chơi một nốt của bài. */
export function noteHand(lesson: Pick<Lesson, 'hand'>, note: Pick<LessonNote, 'hand'>): Hand {
  return note.hand ?? (lesson.hand === 'left' ? 'left' : 'right');
}

/** Nốt hoà âm tay phải của một nốt (rỗng nếu đánh một nốt). */
export function harmonyMidis(note: Pick<LessonNote, 'harmony'>): number[] {
  return note.harmony?.map((h) => h.midi) ?? [];
}

/** Mọi phím của nốt / chùm nốt tay phải, thấp → cao (nốt giai điệu cuối cùng). */
export function chordMidis(note: Pick<LessonNote, 'harmony' | 'midi'>): number[] {
  return [...harmonyMidis(note), note.midi];
}

/** Bài có nốt hoà âm tay phải (chùm nốt). */
export function hasRightHarmony(lesson: Pick<Lesson, 'notes'>): boolean {
  return lesson.notes.some((n) => (n.harmony?.length ?? 0) > 0);
}

/**
 * Nốt thuộc phần đệm (thấp hơn mọi nốt giai điệu) ở bài có phần đệm → bỏ qua, không chấm sai:
 * đàn MIDI gửi cả nốt hợp âm tay trái, micro có thể nghe ra nốt trầm.
 *
 * Bài Thư viện mà tay trái (đúng bản in) lên cao hơn nốt thấp nhất của tay phải ở chỗ khác trong bài
 * (vd Canon in D trung cấp: tay trái ô 1–12 lên Rê4, tay phải ô 15 xuống Si3): truyền `atBeat` (phách đang tập,
 * tính từ đầu bài) → ngưỡng là nốt tay phải thấp nhất trong ô đó và hai ô kề (`melodyFloorNear`).
 * Bài thường (tay trái luôn thấp hơn mọi nốt tay phải) không đổi gì; giáo trình vẫn ép quy tắc toàn bài (`validate`).
 */
export function isAccompanimentMidi(lesson: SplitLesson, midi: number, atBeat?: number): boolean {
  if (!lesson.accompaniment?.length) return false;
  return midi < (melodyFloorNear(lesson, atBeat) ?? globalMelodyMin(lesson));
}

type SplitLesson = Pick<Lesson, 'notes' | 'accompaniment' | 'timeSignature' | 'pickup'>;

function globalMelodyMin(lesson: Pick<Lesson, 'notes'>): number {
  return Math.min(...lesson.notes.filter((n) => !n.rest).map((n) => n.midi));
}

/** Ô nhịp (từ 0) chứa phách `beat` (tính từ nốt đầu bài; ô lấy đà dài `pickup` phách). */
function measureAtBeat(lesson: Pick<Lesson, 'timeSignature' | 'pickup'>, beat: number): number {
  const full = measureLength(lesson.timeSignature);
  return Math.floor((beat + (lesson.pickup ? full - lesson.pickup : 0)) / full + 1e-9);
}

/** Bài có tay trái lên tới / quá nốt tay phải thấp nhất của cả bài (chỉ bài Thư viện theo bản in, vd Canon in D trung cấp). */
export function accompanimentCrossesMelody(lesson: Pick<Lesson, 'notes' | 'accompaniment'>): boolean {
  const acc = (lesson.accompaniment ?? []).flatMap((c) => c.midis);
  return acc.length > 0 && Math.max(...acc) >= globalMelodyMin(lesson);
}

/** Nốt tay phải (giai điệu + hoà âm) thấp nhất của từng ô — chỉ tính cho bài `accompanimentCrossesMelody`. */
const floorCache = new WeakMap<readonly LessonNote[], number[] | null>();

/**
 * Ngưỡng tách tay theo vị trí: nốt tay phải thấp nhất trong ô chứa `atBeat` cùng ô trước / sau (người học có thể
 * đánh chậm hoặc sớm một chút). `undefined` = dùng ngưỡng toàn bài (không có `atBeat`, hoặc bài thường).
 */
export function melodyFloorNear(lesson: SplitLesson, atBeat?: number): number | undefined {
  if (atBeat === undefined) return undefined;
  let perMeasure = floorCache.get(lesson.notes);
  if (perMeasure === undefined) {
    perMeasure = null;
    if (accompanimentCrossesMelody(lesson)) {
      const floors: number[] = [];
      let beat = 0;
      for (const n of lesson.notes) {
        const m = measureAtBeat(lesson, beat);
        if (!n.rest) floors[m] = Math.min(floors[m] ?? Infinity, n.midi, ...harmonyMidis(n));
        beat += DURATION_BEATS[n.duration];
      }
      perMeasure = floors;
    }
    floorCache.set(lesson.notes, perMeasure);
  }
  if (!perMeasure) return undefined;
  const m = measureAtBeat(lesson, Math.max(0, atBeat));
  const local = Math.min(perMeasure[m - 1] ?? Infinity, perMeasure[m] ?? Infinity, perMeasure[m + 1] ?? Infinity);
  if (Number.isFinite(local)) return local;
  // Đoạn chỉ tay trái (dạo đầu): theo ô tay phải vào tiếp theo.
  const next = perMeasure.findIndex((f, i) => i > m && f !== undefined);
  return next >= 0 ? perMeasure[next] : undefined;
}

/** Tay trái ở một bước (một nốt giai điệu) của bài có phần đệm. */
export interface LeftHandStep {
  /** Nốt cần đánh ở bước này (thấp → cao); rỗng nếu tay trái không đánh nốt mới. */
  pitches: string[];
  midis: number[];
  fingers: (Finger | undefined)[];
  /** Bước không đánh nốt mới: nốt/hợp âm tay trái đang giữ (ngân từ bước trước), rỗng nếu tay trái nghỉ. */
  held: string[];
}

/**
 * Tay trái ứng với từng nốt giai điệu (hướng dẫn hai tay + chấm hai tay): nốt/hợp âm đệm bắt đầu trong
 * khoảng [đầu nốt giai điệu i, đầu nốt i+1) thuộc về nốt i — hợp âm ngân qua nhiều nốt giai điệu chỉ đánh một lần.
 * Đệm bắt đầu lúc giai điệu đang ở dấu lặng → gộp vào nốt giai điệu kế tiếp (Wait Mode không chờ dấu lặng).
 * Riêng đoạn dạo đầu (đệm bắt đầu TRƯỚC nốt giai điệu đầu tiên, vd 4 ô tay trái mở đầu Canon) → không gán cho bước nào:
 * Wait Mode bắt đầu chờ từ nốt giai điệu đầu tiên, không bắt đánh cả đoạn dạo đầu ở bước 1.
 * Bài không có phần đệm → `undefined`.
 */
export function accompanimentByNote(lesson: Pick<Lesson, 'notes' | 'accompaniment'>): LeftHandStep[] | undefined {
  if (!lesson.accompaniment?.length) return undefined;
  const EPS = 1e-9;
  const starts: number[] = [];
  let t = 0;
  for (const n of lesson.notes) {
    starts.push(t);
    t += DURATION_BEATS[n.duration];
  }
  const steps: LeftHandStep[] = lesson.notes.map(() => ({ pitches: [], midis: [], fingers: [], held: [] }));
  const chords: { start: number; end: number; chord: AccompanimentNote }[] = [];
  const firstPlayed = lesson.notes.findIndex((n) => !n.rest);
  const leadInEnd = firstPlayed > 0 ? starts[firstPlayed] : 0;
  let at = 0;
  for (const chord of lesson.accompaniment) {
    const end = at + DURATION_BEATS[chord.duration];
    chords.push({ start: at, end, chord });
    if (at < leadInEnd - EPS) {
      at = end;
      continue;
    }
    // Bước đầu tiên bắt đầu sau hợp âm, không phải dấu lặng (hết bài thì lùi về nốt cuối không phải dấu lặng).
    let i = 0;
    while (i + 1 < starts.length && starts[i + 1] <= at + EPS) i++;
    let k = i;
    while (k < steps.length && lesson.notes[k].rest) k++;
    if (k >= steps.length) for (k = i; k > 0 && lesson.notes[k].rest; k--);
    steps[k].pitches.push(...chord.pitches);
    steps[k].midis.push(...chord.midis);
    steps[k].fingers.push(...chord.fingers);
    at = end;
  }
  steps.forEach((step, i) => {
    if (step.midis.length > 0) return;
    const sounding = chords.find((c) => c.start < starts[i] - EPS && c.end > starts[i] + EPS);
    if (sounding) step.held = [...sounding.chord.pitches];
  });
  return steps;
}

const CIRCLED_DIGITS = ['①', '②', '③', '④', '⑤'];

/** Chữ hiển thị số ngón tay: "3" hoặc "③". */
export function fingerText(finger: Finger, circled = false): string {
  return circled ? CIRCLED_DIGITS[finger - 1] : String(finger);
}

/** Chữ đánh dấu đoạn ở ô nhịp thứ `measureIndex` (chỉ số từ 0, gồm cả ô lấy đà). */
export function sectionAt(lesson: Pick<Lesson, 'sections' | 'pickup'>, measureIndex: number): string | undefined {
  const number = lesson.pickup ? measureIndex : measureIndex + 1;
  return lesson.sections?.find((s) => s.measure === number)?.label;
}

/** Nhịp độ chậm, vừa sức người mới học. */
export const DEFAULT_TEMPO_BPM = 72;

export function lessonTempo(lesson: Pick<Lesson, 'tempo'>): number {
  return lesson.tempo ?? DEFAULT_TEMPO_BPM;
}

/** Độ dài một ô nhịp đầy đủ, tính bằng nốt đen (3/8 → 1.5). */
export function measureLength([beats, beatValue]: Lesson['timeSignature']): number {
  return (beats * 4) / beatValue;
}
