/// <reference types="vite/client" />
/**
 * Thư viện bài học ban đầu.
 * Gồm các bài dân gian, bài thuộc phạm vi công cộng và bản chép có quyền đăng.
 * Mỗi bài ghi nguồn ở trường `source`.
 */
import { parseAccompaniment, parseNotes } from './notation';
import { buildAccompaniment, REPERTOIRE_DEFS } from './repertoire';
import { HAPPY_BIRTHDAY_LESSONS } from './arrangements/happyBirthday';
import type { Lesson } from './types';

export type LessonDef = Omit<Lesson, 'notes' | 'accompaniment'> & { notation: string; accompanimentNotation?: string };

/** Giai điệu tay phải Romance d'Amour bản piano dễ Rê thứ (16 ô nhịp, có số ngón tay). */
export const ROMANCE_MELODY =
  'A4:5 A4 A4 | A4 G4 F4 | F4 E4 D4 | D4:1 F4:2 A4:3 | D5:5 D5 D5 | D5 C5:4 Bb4:(3) | Bb4:(3) A4:2 G4:1 | G4 A4 Bb4:(3) | ' +
  'A4 Bb4:(3) A4 | C#5:4 Bb4:(3) A4:2 | A4:3 G4 F4:1 | F4:3 E4 D4 | E4 E4 E4 | E4 F4 E4 | D4 D4 D4 | D4/hd';

/** Tay trái Romance hai tay (32 ô): đoạn A hợp âm giữ cả ô, đoạn B rải hợp âm (giai điệu = ROMANCE_MELODY hai lần). */
export const ROMANCE_ACCOMPANIMENT =
  // Đoạn A: hợp âm giữ cả ô nhịp.
  'D3+F3+A3/hd:5+3+1 | D3+F3+A3/hd | D3+F3+A3/hd | D3+F3+A3/hd | D3+F3+A3/hd | D3+F3+A3/hd | ' +
  'G2+Bb2+D3/hd:5+(3)+1 | G2+Bb2+D3/hd | A2+C#3+E3/hd:5+(3)+1 | A2+C#3+E3/hd | D3+F3+A3/hd:5+3+1 | D3+F3+A3/hd | ' +
  'A2+C#3+E3/hd | A2+C#3+E3/hd | D3+F3+A3/hd | D3+F3+A3/hd | ' +
  // Đoạn B: rải hợp âm từng nốt đen.
  'D3:5 F3:3 A3:1 | D3 F3 A3 | D3 F3 A3 | D3 F3 A3 | D3 F3 A3 | D3 F3 A3 | ' +
  'G2:5 Bb2:(3) D3:1 | G2 Bb2 D3 | A2:5 C#3:(3) E3:1 | A2 C#3 E3 | D3 F3 A3 | D3 F3 A3 | ' +
  'A2 C#3 E3 | A2 C#3 E3 | D3 F3 A3 | D3/hd';

/** Für Elise hai tay, ô 1–7 của chủ đề (tay phải, có số ngón): bài thư viện không có dấu lặng → nốt trước nghỉ kéo dài (A4/8d). */
const ELISE_THEME_RH =
  'E5/16:5 D#5/16:4 E5/16:5 B4/16:2 D5/16:4 C5/16:3 | A4/8d:1 C4/16:1 E4/16:2 A4/16:3 | B4/8d:4 E4/16:1 G#4/16:3 B4/16:4 | ' +
  'C5/8d:5 E4/16:1 E5/16:5 D#5/16:4 | E5/16:5 D#5/16:4 E5/16:5 B4/16:2 D5/16:4 C5/16:3 | A4/8d:1 C4/16:1 E4/16:2 A4/16:3 | ' +
  'B4/8d:4 E4/16:1 C5/16:4 B4/16:3';

/** Tay trái ô 1–7: rải hợp âm La thứ / Mi trưởng ba móc kép rồi nghỉ; ô chỉ có tay phải → lặng cả ô. */
const ELISE_THEME_LH =
  'R/qd | A2/16:5 E3/16:2 A3/16:1 R/16 R/8 | E2/16:5 E3/16:2 G#3/16:1 R/16 R/8 | A2/16 E3/16 A3/16 R/16 R/8 | ' +
  'R/qd | A2/16:5 E3/16:2 A3/16:1 R/16 R/8 | E2/16:5 E3/16:2 G#3/16:1 R/16 R/8';

/** Ode to Joy hai tay, giai điệu 8 ô (thế Đô, có số ngón) — chơi hai lần: đoạn A rồi đoạn B. */
const ODE_MELODY =
  'E4:3 E4 F4:4 G4:5 | G4 F4 E4 D4:2 | C4:1 C4 D4 E4 | E4/qd:3 D4/8 D4/h | ' +
  'E4:3 E4 F4:4 G4:5 | G4 F4 E4 D4:2 | C4:1 C4 D4 E4 | D4/qd:2 C4/8:1 C4/h';

/** Auld Lang Syne hai tay, ô 1–7 của giai điệu (ô 8 khác nhau giữa hai lần: lần 1 có nốt lấy đà cho lần 2). */
const AULD_RH =
  'F4/qd F4/8 F4 A4 | G4/qd F4/8 G4 A4 | F4/qd F4/8 A4 C5 | D5/hd D5 | ' +
  'C5/qd A4/8 A4 F4 | G4/qd F4/8 G4 A4 | F4/qd D4/8 D4 C4';

/**
 * Canon in D (trung cấp): tay trái rải hợp âm móc đơn 4 ô theo vòng bè trầm, đúng bản in (nốt thứ tư lên Rê4 / Si3).
 * Tay phải ở đoạn sau xuống tới Si3 nên bài này tách tay theo ô đang tập (`melodyFloorNear`), không theo cả bài.
 */
const CANON_LH_ARPEGGIO =
  'D3/8 F#3/8 A3/8 D4/8 A2/8 C#3/8 E3/8 A3/8 | B2/8 D3/8 F#3/8 B3/8 F#2/8 A2/8 C#3/8 F#3/8 | ' +
  'G2/8 B2/8 D3/8 G3/8 D2/8 F#2/8 A2/8 D3/8 | G2/8 B2/8 D3/8 G3/8 A2/8 C#3/8 E3/8 A3/8';

/** Canon in D (trung cấp): 4 ô đoạn nhắc lại cuối bài (bản in có dấu nhắc lại). */
const CANON_INTERMEDIATE_ENDING =
  'D5/qd A5/8:4 A5/8 B5/8 A5/8 G5/8 | F#5/qd F#5/8:3 F#5/8 G5/8 F#5/8 E5/8 | D5/qd D5/8:4 D5 A4 | D5/8 C5/8 B4/8 C5/8 C#5/h:4';

/** Pedal thay mỗi ô nhịp từ ô `first` tới ô `last` (chỉ số ô gồm cả ô lấy đà). */
const pedalEachMeasure = (first: number, last: number) =>
  Array.from({ length: last - first + 1 }, (_, i) => ({ from: first + i, to: first + i }));

/** Năm đoạn của các bài bé ba ngón dài (1 – 2 – 3, 3 – 4 – 5): tròn/trắng → trắng chấm → đen → đen chấm + móc đơn → tổng hợp. */
const KIDS_123_SECTIONS = [
  { measure: 1, label: 'A' },
  { measure: 9, label: 'B' },
  { measure: 17, label: 'C' },
  { measure: 25, label: 'D' },
  { measure: 33, label: 'E' },
];

// Bốn ô đầu của "Long, long Ago" dùng chung cho cả hai lượt.
const LONG_LONG_AGO_OPENING = 'C4/h C4 D4 | E4/h E4 F4 | G4/h A4 G4 | E4/hd R';

const defs: LessonDef[] = [
  // ── Nhận biết nốt ────────────────────────────────────────────────
  // Xếp theo thứ tự khoá học "Nốt nhạc cơ bản" (courses.ts): mỗi bài thêm một vài nốt mới.
  {
    id: 'notes-middle-c',
    title: 'Đô giữa',
    description: 'Nốt đầu tiên: Đô giữa (Đô4), ngón cái tay phải — giữ đủ trường độ.',
    category: 'notes',
    clef: 'treble',
    timeSignature: [4, 4],
    difficulty: 1,
    hand: 'right',
    tempo: 60,
    notation: 'C4/w:1 | C4/h:1 C4/h:1 | C4:1 C4:1 C4:1 C4:1 | C4/w:1',
  },
  {
    id: 'notes-c-d',
    title: 'Đô và Rê',
    description: 'Thêm nốt Rê ngay trên Đô — ngón 1 và ngón 2.',
    category: 'notes',
    clef: 'treble',
    timeSignature: [4, 4],
    difficulty: 1,
    hand: 'right',
    tempo: 60,
    notation: 'C4:1 D4:2 C4/h:1 | D4:2 C4:1 D4/h:2 | C4:1 C4:1 D4:2 D4:2 | C4/w:1',
  },
  {
    id: 'notes-c-d-e',
    title: 'Đô – Rê – Mi',
    description: 'Ba nốt liền nhau, ngón 1 – 2 – 3.',
    category: 'notes',
    clef: 'treble',
    timeSignature: [4, 4],
    difficulty: 1,
    hand: 'right',
    tempo: 60,
    notation: 'C4:1 D4:2 E4/h:3 | E4:3 D4:2 C4/h:1 | E4:3 C4:1 D4:2 E4:3 | D4:2 E4:3 C4/h:1',
  },
  {
    id: 'notes-f-g',
    title: 'Thêm Fa và Sol',
    description: 'Đủ năm nốt Đô – Rê – Mi – Fa – Sol, mỗi ngón một phím.',
    category: 'notes',
    clef: 'treble',
    timeSignature: [4, 4],
    difficulty: 1,
    hand: 'right',
    notation: 'C4:1 D4:2 E4:3 F4:4 | G4/w:5 | G4:5 F4:4 E4:3 D4:2 | C4/w:1 | E4:3 F4:4 G4/h:5 | G4:5 E4:3 C4/h:1',
  },
  {
    id: 'notes-a-b-c',
    title: 'La – Si – Đô cao',
    description: 'Dời ngón cái lên Sol4 để chơi La, Si và Đô5.',
    category: 'notes',
    clef: 'treble',
    timeSignature: [4, 4],
    difficulty: 1,
    hand: 'right',
    notation: 'G4:1 A4:2 B4:3 C5:4 | C5/w:4 | C5:4 B4:3 A4:2 G4:1 | G4/w:1 | G4:1 B4:3 A4:2 C5:4 | B4:3 A4:2 G4/h:1',
  },
  {
    id: 'notes-seven',
    title: '7 nốt cơ bản',
    description: 'Đô Rê Mi Fa Sol La Si — đi lên rồi đi xuống quanh Đô giữa.',
    category: 'notes',
    clef: 'treble',
    timeSignature: [4, 4],
    difficulty: 1,
    hand: 'right',
    notation: 'C4 D4 E4 F4 | G4 A4 B4/h | B4 A4 G4 F4 | E4 D4 C4/h',
  },
  {
    id: 'notes-lines',
    title: 'Nốt trên dòng kẻ',
    description: 'Mi – Sol – Si – Rê – Fa: năm nốt nằm trên năm dòng kẻ khoá Sol.',
    category: 'notes',
    clef: 'treble',
    timeSignature: [4, 4],
    difficulty: 1,
    hand: 'right',
    notation: 'E4 G4 B4 D5 | F5/w | F5 D5 B4 G4 | E4/w | E4 B4 G4 D5 | B4 F5 D5 G4 | E4/w',
  },
  {
    id: 'notes-spaces',
    title: 'Nốt trong khe',
    description: 'Fa – La – Đô – Mi: bốn nốt nằm trong bốn khe giữa các dòng kẻ khoá Sol.',
    category: 'notes',
    clef: 'treble',
    timeSignature: [4, 4],
    difficulty: 1,
    hand: 'right',
    notation: 'F4 A4 C5 E5 | E5 C5 A4 F4 | F4 C5 A4 E5 | C5 A4 F4/h',
  },
  {
    id: 'notes-mixed',
    title: 'Nhận biết nốt xáo trộn',
    description: 'Bảy nốt theo thứ tự ngẫu nhiên để luyện đọc nhanh.',
    category: 'notes',
    clef: 'treble',
    timeSignature: [4, 4],
    difficulty: 1,
    hand: 'right',
    notation: 'E4 C4 G4 D4 | A4 F4 B4 E4 | D4 G4 C4 A4 | F4 B4 C4/h',
  },
  {
    id: 'notes-bass',
    title: 'Nốt khoá Fa',
    description: 'Làm quen khoá Fa: các nốt từ Đô3 tới Si3.',
    category: 'notes',
    clef: 'bass',
    timeSignature: [4, 4],
    difficulty: 1,
    hand: 'left',
    notation: 'C3 D3 E3 F3 | G3 A3 B3/h | B3 A3 G3 F3 | E3 D3 C3/h',
  },
  {
    id: 'notes-bass-mixed',
    title: 'Khoá Fa xáo trộn',
    description: 'Các nốt Đô3 tới Si3 theo thứ tự ngẫu nhiên, tay trái.',
    category: 'notes',
    clef: 'bass',
    timeSignature: [4, 4],
    difficulty: 1,
    hand: 'left',
    notation: 'C3 E3 D3 F3 | G3 B3 A3 C3 | F3 D3 B3 G3 | E3 A3 C3/h',
  },
  // ── Gam ──────────────────────────────────────────────────────────
  {
    id: 'scale-c-major',
    title: 'Gam Đô trưởng (tay phải)',
    description: 'Gam C trưởng một quãng tám, đi lên và đi xuống.',
    category: 'scale',
    clef: 'treble',
    timeSignature: [4, 4],
    difficulty: 1,
    hand: 'right',
    notation: 'C4 D4 E4 F4 | G4 A4 B4 C5 | C5 B4 A4 G4 | F4 E4 D4 C4',
  },
  {
    id: 'scale-c-major-left',
    title: 'Gam Đô trưởng (tay trái)',
    description: 'Gam C trưởng quãng tám dưới, khoá Fa.',
    category: 'scale',
    clef: 'bass',
    timeSignature: [4, 4],
    difficulty: 2,
    hand: 'left',
    notation: 'C3 D3 E3 F3 | G3 A3 B3 C4 | C4 B3 A3 G3 | F3 E3 D3 C3',
  },
  // ── Bài tập tay phải ────────────────────────────────────────────
  {
    id: 'rh-five-finger',
    title: 'Tay phải: 5 ngón thế Đô',
    description: 'Ngón 1 đặt ở Đô4, mỗi ngón một phím từ Đô tới Sol.',
    category: 'right-hand',
    clef: 'treble',
    timeSignature: [4, 4],
    difficulty: 1,
    hand: 'right',
    notation: 'C4 D4 E4 F4 | G4/w | G4 F4 E4 D4 | C4/w | C4 E4 D4 F4 | E4 G4 F4 D4 | C4 E4 G4 E4 | C4/w',
  },
  {
    id: 'rh-skips',
    title: 'Tay phải: nhảy quãng 3',
    description: 'Luyện bước nhảy cách một phím và nốt lặp lại.',
    category: 'right-hand',
    clef: 'treble',
    timeSignature: [4, 4],
    difficulty: 2,
    hand: 'right',
    notation: 'C4 E4 D4 F4 | E4 G4 F4 A4 | G4 G4 A4 A4 | G4/w | A4 F4 G4 E4 | F4 D4 E4 C4 | D4 D4 C4 C4 | C4/w',
  },
  // ── Bài tập tay trái ────────────────────────────────────────────
  {
    id: 'lh-five-finger',
    title: 'Tay trái: 5 ngón thế Đô',
    description: 'Ngón 5 đặt ở Đô3, đi từ Đô3 tới Sol3 (khoá Fa).',
    category: 'left-hand',
    clef: 'bass',
    timeSignature: [4, 4],
    difficulty: 1,
    hand: 'left',
    notation: 'C3 D3 E3 F3 | G3/w | G3 F3 E3 D3 | C3/w | C3 E3 G3 E3 | C3 E3 G3/h | G3 F3 E3 D3 | C3/w',
  },
  {
    id: 'lh-bass-line',
    title: 'Tay trái: bè trầm đơn giản',
    description: 'Các nốt trụ Đô – Fa – Sol thường gặp trong đệm hát.',
    category: 'left-hand',
    clef: 'bass',
    timeSignature: [4, 4],
    difficulty: 2,
    hand: 'left',
    notation: 'C3/h G3/h | F3/h C3/h | G3/h D3/h | C3/w | C3 E3 G3 E3 | F3 A3 C4 A3 | G3 B3 D3 G3 | C3/w',
  },
  // ── Bài tập hai tay ─────────────────────────────────────────────
  // Hai tay THAY PHIÊN (app chỉ nhận một nốt mỗi lúc), vẽ trên khuông đôi. "RH"/"LH" đổi tay cho các nốt sau.
  // Thế Đô: tay phải ngón 1 ở Đô4, tay trái ngón 5 ở Đô3.
  {
    id: 'bh-echo',
    title: 'Hai tay: hỏi – đáp',
    description: 'Tay phải chơi một ô nhịp, tay trái nhắc lại thấp hơn một quãng tám; pedal thay mỗi ô.',
    category: 'both-hands',
    clef: 'grand',
    timeSignature: [4, 4],
    difficulty: 1,
    hand: 'both',
    tempo: 60,
    notation:
      'RH C4:1 D4:2 E4/h:3 | LH C3:5 D3:4 E3/h:3 | RH E4:3 D4:2 C4/h:1 | LH E3:3 D3:4 C3/h:5 | ' +
      'RH C4:1 E4:3 G4/h:5 | LH C3:5 E3:3 G3/h:1 | RH G4:5 E4:3 C4/h:1 | LH G3:1 E3:3 C3/h:5',
    pedal: pedalEachMeasure(0, 7),
  },
  {
    id: 'bh-parallel',
    title: 'Hai tay: đi song song',
    description: 'Mỗi phím chơi tay trái trước rồi tay phải, cùng tên nốt, từ Đô lên Sol rồi về; pedal thay mỗi ô.',
    category: 'both-hands',
    clef: 'grand',
    timeSignature: [4, 4],
    difficulty: 1,
    hand: 'both',
    tempo: 60,
    notation:
      'LH C3/h:5 RH C4/h:1 | LH D3/h:4 RH D4/h:2 | LH E3/h:3 RH E4/h:3 | LH F3/h:2 RH F4/h:4 | ' +
      'LH G3/h:1 RH G4/h:5 | LH F3/h:2 RH F4/h:4 | LH E3/h:3 RH E4/h:3 | LH C3/h:5 RH C4/h:1',
    pedal: pedalEachMeasure(0, 7),
  },
  {
    id: 'bh-hot-cross-buns',
    title: 'Hai tay: Hot Cross Buns',
    description: 'Bài hát quen thuộc, tay phải hát trước, tay trái đáp lại; pedal thay mỗi ô.',
    category: 'both-hands',
    clef: 'grand',
    timeSignature: [4, 4],
    difficulty: 1,
    hand: 'both',
    tempo: 60,
    source: 'Đồng dao Anh "Hot Cross Buns" (thế kỷ 18) — phạm vi công cộng',
    notation:
      'RH E4:3 D4:2 C4/h:1 | LH E3:3 D3:4 C3/h:5 | RH C4:1 C4:1 C4:1 C4:1 | LH D3:4 D3:4 D3:4 D3:4 | ' +
      'RH E4:3 D4:2 C4/h:1 | LH E3:3 D3:4 C3/h:5',
    pedal: pedalEachMeasure(0, 5),
  },
  {
    id: 'bh-relay',
    title: 'Hai tay: tiếp sức',
    description: 'Tay trái đi lên tới ngón cái rồi chuyền cho tay phải đi tiếp, sau đó quay về; pedal thay mỗi ô.',
    category: 'both-hands',
    clef: 'grand',
    timeSignature: [4, 4],
    difficulty: 2,
    hand: 'both',
    tempo: 60,
    notation:
      'LH C3:5 D3:4 E3:3 F3:2 | G3/h:1 RH C4/h:1 | D4:2 E4:3 F4:4 G4:5 | G4/w:5 | G4:5 F4:4 E4:3 D4:2 | ' +
      'C4/h:1 LH G3/h:1 | F3:2 E3:3 D3:4 E3:3 | C3/w:5',
    pedal: pedalEachMeasure(0, 7),
  },
  {
    id: 'bh-ode-to-joy',
    title: 'Hai tay: Ode to Joy',
    description: 'Câu đầu tay phải, câu sau tay trái chơi thấp hơn một quãng tám; pedal thay mỗi ô.',
    category: 'both-hands',
    clef: 'grand',
    timeSignature: [4, 4],
    difficulty: 2,
    hand: 'both',
    tempo: 60,
    source: 'L. v. Beethoven (1824) — phạm vi công cộng',
    notation:
      'RH E4:3 E4:3 F4:4 G4:5 | G4:5 F4:4 E4:3 D4:2 | C4:1 C4:1 D4:2 E4:3 | E4/qd:3 D4/8:2 D4/h:2 | ' +
      'LH E3:3 E3:3 F3:2 G3:1 | G3:1 F3:2 E3:3 D3:4 | C3:5 C3:5 D3:4 E3:3 | D3/qd:4 C3/8:5 C3/h:5',
    pedal: pedalEachMeasure(0, 7),
  },
  // ── Bé tự học theo số ngón tay ─────────────────────────────────
  // Số trên khuông là ngón tay: 1 = ngón cái, 2 = trỏ, 3 = giữa, 4 = áp út, 5 = út.
  // Tay đặt cố định ở thế Đô, mỗi ngón một phím (test kiểm tra ngón ↔ phím nhất quán).
  {
    id: 'kid-rh-123',
    title: 'Bé tay phải: ngón 1 – 2 – 3',
    description: 'Ngón cái (1) đặt ở Đô giữa. Ngón 1 Đô, ngón 2 Rê, ngón 3 Mi.',
    category: 'kids',
    clef: 'treble',
    timeSignature: [4, 4],
    difficulty: 1,
    hand: 'right',
    tempo: 60,
    notation:
      'C4/h:1 D4/h:2 | E4/w:3 | E4/h:3 D4/h:2 | C4/w:1 | ' +
      'C4:1 D4:2 E4:3 D4:2 | C4:1 D4:2 E4/h:3 | E4:3 D4:2 C4:1 D4:2 | C4/w:1',
  },
  {
    id: 'kid-rh-123-long',
    title: 'Bé tay phải: 1 – 2 – 3 đủ trường độ',
    description:
      'Bài dài 40 ô nhịp với ngón 1 (Đô), 2 (Rê), 3 (Mi): nốt tròn, trắng, trắng chấm, đen, đen chấm và móc đơn — giữ đủ phách từng nốt.',
    category: 'kids',
    clef: 'treble',
    timeSignature: [4, 4],
    difficulty: 2,
    hand: 'right',
    tempo: 60,
    sections: KIDS_123_SECTIONS,
    notation:
      'C4/w:1 | D4/w:2 | E4/w:3 | D4/h:2 C4/h:1 | C4/h:1 E4/h:3 | D4/w:2 | E4/h:3 D4/h:2 | C4/w:1 | ' +
      'C4/hd:1 D4:2 | E4/hd:3 D4:2 | C4/hd:1 E4:3 | D4/w:2 | E4:3 D4/hd:2 | C4:1 E4/hd:3 | D4/hd:2 C4:1 | C4/w:1 | ' +
      'C4:1 D4:2 E4:3 D4:2 | C4:1 C4:1 C4/h:1 | E4:3 D4:2 C4:1 D4:2 | E4:3 E4:3 E4/h:3 | ' +
      'D4:2 E4:3 D4:2 C4:1 | D4:2 D4:2 D4/h:2 | E4:3 D4:2 C4:1 E4:3 | C4/w:1 | ' +
      'C4/qd:1 D4/8:2 E4/h:3 | E4/qd:3 D4/8:2 C4/h:1 | C4/8:1 D4/8:2 E4/8:3 D4/8:2 C4/h:1 | E4/8:3 D4/8:2 C4/8:1 D4/8:2 E4/h:3 | ' +
      'D4/qd:2 E4/8:3 D4:2 C4:1 | C4/8:1 D4/8:2 E4:3 E4/8:3 D4/8:2 C4:1 | E4/qd:3 D4/8:2 C4/qd:1 D4/8:2 | E4/w:3 | ' +
      'C4:1 E4:3 D4/h:2 | E4/hd:3 C4:1 | D4/8:2 E4/8:3 D4/8:2 C4/8:1 D4/h:2 | E4/w:3 | ' +
      'E4:3 D4:2 C4:1 D4:2 | E4/qd:3 D4/8:2 C4/h:1 | D4/h:2 E4/h:3 | C4/w:1',
  },
  {
    id: 'kid-rh-five',
    title: 'Bé tay phải: đủ 5 ngón',
    description: 'Năm ngón trên năm phím Đô Rê Mi Fa Sol — lên rồi xuống như cầu thang.',
    category: 'kids',
    clef: 'treble',
    timeSignature: [4, 4],
    difficulty: 1,
    hand: 'right',
    tempo: 60,
    notation:
      'C4/h:1 D4/h:2 | E4/h:3 F4/h:4 | G4/w:5 | G4/h:5 F4/h:4 | E4/h:3 D4/h:2 | ' +
      'C4/w:1 | C4:1 D4:2 E4:3 F4:4 | G4:5 F4:4 E4:3 D4:2 | C4/w:1',
  },
  {
    id: 'kid-rh-45',
    title: 'Bé tay phải: ngón 4 và 5',
    description: 'Luyện ngón áp út (4) và ngón út (5) — hai ngón yếu nhất.',
    category: 'kids',
    clef: 'treble',
    timeSignature: [4, 4],
    difficulty: 1,
    hand: 'right',
    tempo: 60,
    notation:
      'E4:3 F4:4 G4/h:5 | G4:5 F4:4 E4/h:3 | F4:4 G4:5 F4:4 G4:5 | F4/w:4 | ' +
      'E4:3 F4:4 G4:5 F4:4 | E4:3 D4:2 C4/h:1 | E4:3 G4:5 E4:3 G4:5 | C4/w:1',
  },
  {
    id: 'kid-rh-345',
    title: 'Bé tay phải: 3 – 4 – 5 đủ trường độ',
    description:
      'Bài dài 40 ô nhịp với ngón 3 (Mi), 4 (Fa), 5 (Sol): nốt tròn, trắng, trắng chấm, đen, đen chấm và móc đơn — giữ đủ phách từng nốt.',
    category: 'kids',
    clef: 'treble',
    timeSignature: [4, 4],
    difficulty: 2,
    hand: 'right',
    tempo: 60,
    sections: KIDS_123_SECTIONS,
    notation:
      'E4/w:3 | F4/w:4 | G4/w:5 | F4/h:4 E4/h:3 | E4/h:3 G4/h:5 | F4/w:4 | G4/h:5 F4/h:4 | E4/w:3 | ' +
      'E4/hd:3 F4:4 | G4/hd:5 F4:4 | E4/hd:3 G4:5 | F4/w:4 | G4:5 F4/hd:4 | E4:3 G4/hd:5 | F4/hd:4 E4:3 | E4/w:3 | ' +
      'E4:3 F4:4 G4:5 F4:4 | E4:3 E4:3 E4/h:3 | G4:5 F4:4 E4:3 F4:4 | G4:5 G4:5 G4/h:5 | ' +
      'F4:4 G4:5 F4:4 E4:3 | F4:4 F4:4 F4/h:4 | G4:5 F4:4 E4:3 G4:5 | E4/w:3 | ' +
      'E4/qd:3 F4/8:4 G4/h:5 | G4/qd:5 F4/8:4 E4/h:3 | E4/8:3 F4/8:4 G4/8:5 F4/8:4 E4/h:3 | G4/8:5 F4/8:4 E4/8:3 F4/8:4 G4/h:5 | ' +
      'F4/qd:4 G4/8:5 F4:4 E4:3 | E4/8:3 F4/8:4 G4:5 G4/8:5 F4/8:4 E4:3 | G4/qd:5 F4/8:4 E4/qd:3 F4/8:4 | G4/w:5 | ' +
      'E4:3 G4:5 F4/h:4 | G4/hd:5 E4:3 | F4/8:4 G4/8:5 F4/8:4 E4/8:3 F4/h:4 | G4/w:5 | ' +
      'G4:5 F4:4 E4:3 F4:4 | G4/qd:5 F4/8:4 E4/h:3 | F4/h:4 G4/h:5 | E4/w:3',
  },
  {
    id: 'kid-rh-skip',
    title: 'Bé tay phải: nhảy ngón 1 – 3 – 5',
    description: 'Bỏ cách một ngón: Đô (1), Mi (3), Sol (5).',
    category: 'kids',
    clef: 'treble',
    timeSignature: [4, 4],
    difficulty: 1,
    hand: 'right',
    tempo: 60,
    notation:
      'C4/h:1 E4/h:3 | G4/w:5 | G4/h:5 E4/h:3 | C4/w:1 | ' +
      'C4:1 E4:3 G4:5 E4:3 | C4:1 E4:3 G4/h:5 | G4:5 E4:3 C4:1 E4:3 | C4/w:1',
  },
  {
    id: 'kid-rh-hot-cross-buns',
    title: 'Bé chơi: Bánh nóng giòn – Hot Cross Buns (tay phải)',
    description: 'Bài hát đầu tiên chỉ với ngón 3 – 2 – 1.',
    category: 'kids',
    clef: 'treble',
    timeSignature: [4, 4],
    difficulty: 1,
    hand: 'right',
    tempo: 60,
    source: 'Đồng dao Anh "Hot Cross Buns" (thế kỷ 18) — phạm vi công cộng',
    notation: 'E4:3 D4:2 C4/h:1 | E4:3 D4:2 C4/h:1 | C4:1 C4:1 C4:1 C4:1 | D4:2 D4:2 D4:2 D4:2 | E4:3 D4:2 C4/h:1',
  },
  {
    id: 'kid-rh-mary',
    title: 'Bé chơi: Mary Had a Little Lamb (tay phải)',
    description: 'Bài hát quen thuộc với các ngón 1 – 2 – 3 và ngón 5.',
    category: 'kids',
    clef: 'treble',
    timeSignature: [4, 4],
    difficulty: 2,
    hand: 'right',
    tempo: 60,
    source: 'Lowell Mason (1830s) — phạm vi công cộng',
    notation:
      'E4:3 D4:2 C4:1 D4:2 | E4:3 E4:3 E4/h:3 | D4:2 D4:2 D4/h:2 | E4:3 G4:5 G4/h:5 | ' +
      'E4:3 D4:2 C4:1 D4:2 | E4:3 E4:3 E4:3 E4:3 | D4:2 D4:2 E4:3 D4:2 | C4/w:1',
  },
  {
    id: 'kid-lh-543',
    title: 'Bé tay trái: ngón 5 – 4 – 3',
    description: 'Ngón út (5) đặt ở Đô3. Ngón 5 Đô, ngón 4 Rê, ngón 3 Mi (khoá Fa).',
    category: 'kids',
    clef: 'bass',
    timeSignature: [4, 4],
    difficulty: 1,
    hand: 'left',
    tempo: 60,
    notation:
      'C3/h:5 D3/h:4 | E3/w:3 | E3/h:3 D3/h:4 | C3/w:5 | ' +
      'C3:5 D3:4 E3:3 D3:4 | C3:5 D3:4 E3/h:3 | E3:3 D3:4 C3:5 D3:4 | C3/w:5',
  },
  {
    id: 'kid-lh-345',
    title: 'Bé tay trái: 3 – 4 – 5 đủ trường độ',
    description:
      'Ngón út (5) ở Đô3, ngón 4 Rê3, ngón 3 Mi3 (khoá Fa). Bài dài 40 ô nhịp: nốt tròn, trắng, trắng chấm, đen, đen chấm và móc đơn.',
    category: 'kids',
    clef: 'bass',
    timeSignature: [4, 4],
    difficulty: 2,
    hand: 'left',
    tempo: 60,
    sections: KIDS_123_SECTIONS,
    notation:
      'E3/w:3 | D3/w:4 | C3/w:5 | D3/h:4 E3/h:3 | E3/h:3 C3/h:5 | D3/w:4 | C3/h:5 D3/h:4 | E3/w:3 | ' +
      'E3/hd:3 D3:4 | C3/hd:5 D3:4 | E3/hd:3 C3:5 | D3/w:4 | C3:5 D3/hd:4 | E3:3 C3/hd:5 | D3/hd:4 E3:3 | E3/w:3 | ' +
      'E3:3 D3:4 C3:5 D3:4 | E3:3 E3:3 E3/h:3 | C3:5 D3:4 E3:3 D3:4 | C3:5 C3:5 C3/h:5 | ' +
      'D3:4 C3:5 D3:4 E3:3 | D3:4 D3:4 D3/h:4 | C3:5 D3:4 E3:3 C3:5 | E3/w:3 | ' +
      'E3/qd:3 D3/8:4 C3/h:5 | C3/qd:5 D3/8:4 E3/h:3 | E3/8:3 D3/8:4 C3/8:5 D3/8:4 E3/h:3 | C3/8:5 D3/8:4 E3/8:3 D3/8:4 C3/h:5 | ' +
      'D3/qd:4 C3/8:5 D3:4 E3:3 | E3/8:3 D3/8:4 C3:5 C3/8:5 D3/8:4 E3:3 | C3/qd:5 D3/8:4 E3/qd:3 D3/8:4 | C3/w:5 | ' +
      'E3:3 C3:5 D3/h:4 | C3/hd:5 E3:3 | D3/8:4 C3/8:5 D3/8:4 E3/8:3 D3/h:4 | C3/w:5 | ' +
      'C3:5 D3:4 E3:3 D3:4 | C3/qd:5 D3/8:4 E3/h:3 | D3/h:4 C3/h:5 | E3/w:3',
  },
  {
    id: 'kid-lh-five',
    title: 'Bé tay trái: đủ 5 ngón',
    description: 'Tay trái đi từ ngón 5 (Đô) lên ngón cái (Sol) rồi quay về.',
    category: 'kids',
    clef: 'bass',
    timeSignature: [4, 4],
    difficulty: 1,
    hand: 'left',
    tempo: 60,
    notation:
      'C3/h:5 D3/h:4 | E3/h:3 F3/h:2 | G3/w:1 | G3/h:1 F3/h:2 | E3/h:3 D3/h:4 | ' +
      'C3/w:5 | C3:5 D3:4 E3:3 F3:2 | G3:1 F3:2 E3:3 D3:4 | C3/w:5',
  },
  {
    id: 'kid-lh-12',
    title: 'Bé tay trái: ngón 1 và 2',
    description: 'Ngón cái (1) ở Sol3, ngón trỏ (2) ở Fa3 — tập ngón cái tay trái.',
    category: 'kids',
    clef: 'bass',
    timeSignature: [4, 4],
    difficulty: 1,
    hand: 'left',
    tempo: 60,
    notation:
      'G3/h:1 F3/h:2 | E3/w:3 | G3:1 F3:2 G3:1 F3:2 | G3/w:1 | ' +
      'G3:1 F3:2 E3:3 F3:2 | G3:1 F3:2 E3/h:3 | E3:3 F3:2 G3:1 E3:3 | C3/w:5',
  },
  {
    id: 'kid-lh-123',
    title: 'Bé tay trái: ngón 1 – 2 – 3',
    description:
      'Ngón cái (1) ở Sol3, ngón 2 Fa3, ngón 3 Mi3 (khoá Fa). Bài dài 40 ô nhịp: nốt tròn, trắng, trắng chấm, đen, đen chấm và móc đơn.',
    category: 'kids',
    clef: 'bass',
    timeSignature: [4, 4],
    difficulty: 2,
    hand: 'left',
    tempo: 60,
    sections: KIDS_123_SECTIONS,
    notation:
      'G3/w:1 | F3/w:2 | E3/w:3 | F3/h:2 G3/h:1 | G3/h:1 E3/h:3 | F3/w:2 | E3/h:3 F3/h:2 | G3/w:1 | ' +
      'G3/hd:1 F3:2 | E3/hd:3 F3:2 | G3/hd:1 E3:3 | F3/w:2 | E3:3 F3/hd:2 | G3:1 E3/hd:3 | F3/hd:2 G3:1 | G3/w:1 | ' +
      'G3:1 F3:2 E3:3 F3:2 | G3:1 G3:1 G3/h:1 | E3:3 F3:2 G3:1 F3:2 | E3:3 E3:3 E3/h:3 | ' +
      'F3:2 E3:3 F3:2 G3:1 | F3:2 F3:2 F3/h:2 | E3:3 F3:2 G3:1 E3:3 | G3/w:1 | ' +
      'G3/qd:1 F3/8:2 E3/h:3 | E3/qd:3 F3/8:2 G3/h:1 | G3/8:1 F3/8:2 E3/8:3 F3/8:2 G3/h:1 | E3/8:3 F3/8:2 G3/8:1 F3/8:2 E3/h:3 | ' +
      'F3/qd:2 E3/8:3 F3:2 G3:1 | G3/8:1 F3/8:2 E3:3 E3/8:3 F3/8:2 G3:1 | E3/qd:3 F3/8:2 G3/qd:1 F3/8:2 | E3/w:3 | ' +
      'G3:1 E3:3 F3/h:2 | E3/hd:3 G3:1 | F3/8:2 E3/8:3 F3/8:2 G3/8:1 F3/h:2 | E3/w:3 | ' +
      'E3:3 F3:2 G3:1 F3:2 | E3/qd:3 F3/8:2 G3/h:1 | F3/h:2 E3/h:3 | G3/w:1',
  },
  {
    id: 'kid-lh-skip',
    title: 'Bé tay trái: nhảy ngón 5 – 3 – 1',
    description: 'Bỏ cách một ngón: Đô (5), Mi (3), Sol (1).',
    category: 'kids',
    clef: 'bass',
    timeSignature: [4, 4],
    difficulty: 1,
    hand: 'left',
    tempo: 60,
    notation:
      'C3/h:5 E3/h:3 | G3/w:1 | G3/h:1 E3/h:3 | C3/w:5 | ' +
      'C3:5 E3:3 G3:1 E3:3 | C3:5 E3:3 G3/h:1 | G3:1 E3:3 C3:5 E3:3 | C3/w:5',
  },
  {
    id: 'kid-lh-hot-cross-buns',
    title: 'Bé chơi: Bánh nóng giòn – Hot Cross Buns (tay trái)',
    description: 'Cùng bài hát nhưng bằng tay trái: ngón 3 – 4 – 5.',
    category: 'kids',
    clef: 'bass',
    timeSignature: [4, 4],
    difficulty: 1,
    hand: 'left',
    tempo: 60,
    source: 'Đồng dao Anh "Hot Cross Buns" (thế kỷ 18) — phạm vi công cộng',
    notation: 'E3:3 D3:4 C3/h:5 | E3:3 D3:4 C3/h:5 | C3:5 C3:5 C3:5 C3:5 | D3:4 D3:4 D3:4 D3:4 | E3:3 D3:4 C3/h:5',
  },
  // ── Bài hát ─────────────────────────────────────────────────────
  {
    id: 'song-twinkle',
    title: 'Twinkle Twinkle Little Star',
    description: 'Giai điệu "Ah! vous dirai-je, maman" — bài hát thiếu nhi quen thuộc.',
    category: 'song',
    clef: 'treble',
    timeSignature: [4, 4],
    difficulty: 1,
    hand: 'right',
    source: 'Dân ca Pháp thế kỷ 18 — phạm vi công cộng',
    notation:
      'C4 C4 G4 G4 | A4 A4 G4/h | F4 F4 E4 E4 | D4 D4 C4/h | G4 G4 F4 F4 | E4 E4 D4/h | ' +
      'G4 G4 F4 F4 | E4 E4 D4/h | C4 C4 G4 G4 | A4 A4 G4/h | F4 F4 E4 E4 | D4 D4 C4/h',
  },
  {
    id: 'song-abc-song',
    title: 'A B C Song (Mozart)',
    description: 'Cùng giai điệu "Twinkle Twinkle" nhưng nhịp 2/4, 3 dòng với sắc thái to – nhỏ – to (f – p – f).',
    category: 'song',
    clef: 'treble',
    timeSignature: [2, 4],
    difficulty: 1,
    hand: 'right',
    tempo: 80,
    source: 'Giai điệu "Ah! vous dirai-je, maman" (Pháp, thế kỷ 18; Mozart viết biến tấu) — phạm vi công cộng; chỉ chép giai điệu, tự ghi lại theo sách tập đàn',
    notation:
      'C4 C4 | G4 G4 | A4 A4 | G4/h | F4 F4 | E4 E4 | D4 D4 | C4/h | ' +
      'G4 G4 | F4 F4 | E4 E4 | D4/h | G4 G4 | F4 F4 | E4 E4 | D4/h | ' +
      'C4 C4 | G4 G4 | A4 A4 | G4/h | F4 F4 | E4 E4 | D4 D4 | C4/h',
    dynamics: [
      { index: 0, mark: 'f' },
      { index: 21, mark: 'p' },
      { index: 28, mark: 'f' },
    ],
  },
  {
    id: 'song-mary-lamb',
    title: 'Mary Had a Little Lamb',
    description: 'Bài hát thiếu nhi Mỹ, chỉ dùng 4 nốt Đô Rê Mi Sol.',
    category: 'song',
    clef: 'treble',
    timeSignature: [4, 4],
    difficulty: 1,
    hand: 'right',
    source: 'Lowell Mason (1830s) — phạm vi công cộng',
    notation: 'E4 D4 C4 D4 | E4 E4 E4/h | D4 D4 D4/h | E4 G4 G4/h | E4 D4 C4 D4 | E4 E4 E4 E4 | D4 D4 E4 D4 | C4/w',
  },
  {
    id: 'song-hot-cross-buns',
    title: 'Bánh nóng giòn (Hot Cross Buns)',
    description: 'Bài hát đầu tiên cho bé: nhịp 2/4, chỉ 3 nốt Mi Rê Đô với ngón 3 – 2 – 1.',
    category: 'song',
    clef: 'treble',
    timeSignature: [2, 4],
    difficulty: 1,
    hand: 'right',
    tempo: 60,
    source: 'Đồng dao Anh "Hot Cross Buns" (thế kỷ 18) — phạm vi công cộng',
    // Đúng bản "1. Bánh nóng giòn" (sách PPS): toàn nốt đen, ô 2, 4, 8 là Đô + dấu lặng đen (bài kết bằng dấu lặng như bản in).
    // Số ngón theo số ghi trên trang sách người dùng gửi.
    notation: 'E4:3 D4:2 | C4:1 R | E4:3 D4:2 | C4:1 R | C4:1 C4:1 | D4:2 D4:2 | E4:3 D4:2 | C4:1 R',
  },
  {
    id: 'song-long-long-ago',
    title: 'Long, long Ago',
    description: 'Bài số 3, nhịp 4/4. Chơi bốn ô đầu và kết lần 1, rồi trở lại đầu bài và sang kết lần 2. Giữ nốt Đô cuối đủ tám phách.',
    category: 'song',
    clef: 'treble',
    timeSignature: [4, 4],
    difficulty: 1,
    hand: 'right',
    source: 'Thomas Haynes — PPS Music, trang 15 (bài số 3), chép theo bản in.',
    notation: [
      LONG_LONG_AGO_OPENING,
      'G4/h F4 E4 | D4/hd R | F4/h E4 D4 | C4/hd R',
      LONG_LONG_AGO_OPENING,
      'G4/h F4 E4 | D4/h E4 D4 | C4/w~ | C4/w',
    ].join(' | '),
    dynamics: [
      { index: 6, mark: 'f' },
      { index: 27, mark: 'f' },
    ],
  },
  {
    id: 'song-melody-of-dreams',
    title: 'Giai điệu của những giấc mơ (A Melody of Dreams)',
    description: 'Năm nốt Đô – Rê – Mi – Fa – Sol đi lên từng bậc, có dấu lặng đen cuối câu để bé lấy hơi.',
    category: 'song',
    clef: 'treble',
    timeSignature: [4, 4],
    difficulty: 1,
    hand: 'right',
    tempo: 60,
    source: 'Giai điệu dân gian (Traditional) — phạm vi công cộng',
    // Đúng bản "2. Giai điệu của những giấc mơ" (sách PPS): 8 ô, giữ nguyên dấu lặng đen ô 2, 4, 6; bản in không ghi ngón.
    notation:
      'C4 D4 E4 C4 | D4 E4 F4 R | D4 E4 F4 D4 | E4 F4 G4 R | ' +
      'C4 D4 E4 C4 | D4 E4 F4 R | G4 F4 E4 D4 | C4/w',
  },
  {
    id: 'song-german-folk-3-4',
    title: 'Dân ca Đức nhịp 3/4 (German folk song)',
    description: 'Nhịp 3/4 có hai móc đơn lấy đà Mi – Fa. Đếm "1 – 2 – 3", hai câu giống nhau ở đầu, câu sau xuống Si rồi về Đô.',
    category: 'song',
    clef: 'treble',
    timeSignature: [3, 4],
    pickup: 1,
    difficulty: 1,
    hand: 'right',
    tempo: 80,
    source: 'Dân ca Đức (German folk song) — phạm vi công cộng; sách PPS bài số 2, chép theo bản in.',
    // Đúng bản in (đo vị trí đầu nốt bằng pixel): lấy đà Mi–Fa móc đơn, ô 2 và 6 kết bằng Rê–Mi móc đơn,
    // câu 2 kết Fa – Si3 – Si3 | Đô nốt trắng; sắc thái f ở nốt đầu; bản in không ghi ngón.
    notation:
      'E4/8 F4/8 | G4 E4 E4 | E4 D4 D4/8 E4/8 | F4 D4 A4 | G4/h E4/8 F4/8 | ' +
      'G4 E4 E4 | E4 D4 D4/8 E4/8 | F4 B3 B3 | C4/h',
    dynamics: [{ index: 0, mark: 'f' }],
  },
  {
    id: 'song-mary-lamb-alternating',
    title: 'Chú cừu nhỏ của bạn Mary (hai tay thay phiên)',
    description: 'Tay phải hát câu đầu trên khuông Sol, tay trái hát câu sau thấp hơn một quãng tám trên khuông Fa.',
    category: 'song',
    clef: 'grand',
    timeSignature: [4, 4],
    difficulty: 1,
    hand: 'both',
    tempo: 60,
    source: 'Bài hát Mỹ "Mary Had a Little Lamb" (Lowell Mason, 1830s) — phạm vi công cộng',
    // Đúng bản "3. Chú cừu nhỏ của bạn Mary" (sách PPS): ô 1–4 tay phải (tay trái nghỉ), ô 5–8 tay trái (tay phải nghỉ); bản in không ghi ngón.
    notation:
      'RH E4 D4 C4 D4 | E4 E4 E4/h | D4 D4 D4/h | E4 G4 G4/h | ' +
      'LH E3 D3 C3 D3 | E3 E3 E3/h | D3 D3 E3 D3 | C3/w',
  },
  {
    id: 'song-frere-jacques',
    title: 'Kìa con bướm vàng',
    description: 'Giai điệu "Frère Jacques" — quen thuộc với lời Việt "Kìa con bướm vàng".',
    category: 'song',
    clef: 'treble',
    timeSignature: [4, 4],
    difficulty: 2,
    hand: 'right',
    source: 'Dân ca Pháp — phạm vi công cộng',
    notation:
      'C4 D4 E4 C4 | C4 D4 E4 C4 | E4 F4 G4/h | E4 F4 G4/h | G4/8 A4/8 G4/8 F4/8 E4 C4 | ' +
      'G4/8 A4/8 G4/8 F4/8 E4 C4 | C4 G3 C4/h | C4 G3 C4/h',
  },
  {
    id: 'song-ode-to-joy',
    title: 'Ode to Joy (Khúc hoan ca)',
    description: 'Chủ đề chương cuối Giao hưởng số 9 của Beethoven.',
    category: 'song',
    clef: 'treble',
    timeSignature: [4, 4],
    difficulty: 2,
    hand: 'right',
    source: 'L. v. Beethoven (1824) — phạm vi công cộng',
    notation:
      'E4 E4 F4 G4 | G4 F4 E4 D4 | C4 C4 D4 E4 | E4/qd D4/8 D4/h | ' +
      'E4 E4 F4 G4 | G4 F4 E4 D4 | C4 C4 D4 E4 | D4/qd C4/8 C4/h',
  },
  {
    id: 'song-jingle-bells',
    title: 'Jingle Bells (điệp khúc)',
    description: 'Điệp khúc bài hát Giáng sinh nổi tiếng, nhiều nốt lặp lại.',
    category: 'song',
    clef: 'treble',
    timeSignature: [4, 4],
    difficulty: 3,
    hand: 'right',
    source: 'J. L. Pierpont (1857) — phạm vi công cộng',
    notation: 'E4 E4 E4/h | E4 E4 E4/h | E4 G4 C4/qd D4/8 | E4/w | F4 F4 F4/qd F4/8 | F4 E4 E4 E4/8 E4/8 | E4 D4 D4 E4 | D4/h G4/h',
  },
  {
    id: 'song-romance',
    title: "Romance d'Amour (bản 1)",
    description: 'Giai điệu đoạn đầu (Mi thứ, nhịp 3/4) — nốt cao nhất của mỗi chùm rải hợp âm.',
    category: 'song',
    clef: 'treble',
    timeSignature: [3, 4],
    keySignature: 'Em',
    difficulty: 3,
    hand: 'right',
    source: 'Khuyết danh, nhạc guitar Tây Ban Nha thế kỷ 19 — phạm vi công cộng',
    notation:
      'B4 B4 B4 | B4 A4 G4 | G4 F#4 E4 | E4 G4 B4 | E5 E5 E5 | E5 D5 C5 | C5 B4 A4 | A4 B4 C5 | ' +
      'B4 C5 B4 | D#5 C5 B4 | B4 A4 G4 | G4 F#4 E4 | F#4 F#4 F#4 | F#4 G4 F#4 | E4 E4 E4 | E4/hd',
  },
  {
    id: 'song-romance-2',
    title: "Romance d'Amour (bản 2)",
    description: 'Bản piano dễ (Rê thứ, nhịp 3/4) — giai điệu tay phải, đoạn A và đoạn B.',
    category: 'song',
    clef: 'treble',
    timeSignature: [3, 4],
    keySignature: 'Dm',
    difficulty: 3,
    hand: 'right',
    source: 'Khuyết danh, nhạc guitar Tây Ban Nha thế kỷ 19 — phạm vi công cộng; chuyển giọng Rê thứ',
    notation:
      // Đoạn A (ô 1–16)
      'A4 A4 A4 | A4 G4 F4 | F4 E4 D4 | D4 F4 A4 | D5 D5 D5 | D5 C5 Bb4 | Bb4 A4 G4 | G4 A4 Bb4 | ' +
      'A4 Bb4 A4 | C#5 Bb4 A4 | A4 G4 F4 | F4 E4 D4 | E4 E4 E4 | E4 F4 E4 | D4 D4 D4 | D4/hd | ' +
      // Đoạn B (ô 17–32): giai điệu tay phải giống đoạn A, chỉ khác phần đệm tay trái
      'A4 A4 A4 | A4 G4 F4 | F4 E4 D4 | D4 F4 A4 | D5 D5 D5 | D5 C5 Bb4 | Bb4 A4 G4 | G4 A4 Bb4 | ' +
      'A4 Bb4 A4 | C#5 Bb4 A4 | A4 G4 F4 | F4 E4 D4 | E4 E4 E4 | E4 F4 E4 | D4 D4 D4 | D4/hd',
  },
  {
    id: 'song-romance-2-hands',
    title: "Romance d'Amour (hai tay)",
    description:
      'Bản piano dễ (Rê thứ, nhịp 3/4) đúng như bản in: tay phải giai điệu, tay trái đệm hợp âm (đoạn A) và rải hợp âm (đoạn B). ' +
      'Đàn MIDI: chấm cả hai tay. Micro: chỉ chấm giai điệu tay phải, tay trái đánh kèm theo khuông Fa.',
    category: 'song',
    clef: 'grand',
    timeSignature: [3, 4],
    keySignature: 'Dm',
    difficulty: 3,
    hand: 'both',
    tempo: 100,
    sections: [
      { measure: 1, label: 'A' },
      { measure: 17, label: 'B' },
    ],
    source: 'Khuyết danh, nhạc guitar Tây Ban Nha thế kỷ 19 — phạm vi công cộng; bản piano dễ Rê thứ',
    notation:
      // Đoạn A (ô 1–16) và đoạn B (ô 17–32): giai điệu tay phải giống nhau.
      ROMANCE_MELODY + ' | ' + ROMANCE_MELODY,
    accompanimentNotation: ROMANCE_ACCOMPANIMENT,
    // Pedal vang thay mỗi ô nhịp (cả ô là một hợp âm): vẽ "Ped." trên khuông; chấm pedal ở giáo trình cấp 6 (buổi "Hoàng hôn").
    pedal: Array.from({ length: 32 }, (_, i) => ({ from: i, to: i })),
  },
  {
    id: 'song-fur-elise',
    title: 'Für Elise',
    description: 'Chủ đề mở đầu (La thứ, nhịp 3/8) — giai điệu tay phải, bắt đầu bằng nhịp lấy đà.',
    category: 'song',
    clef: 'treble',
    timeSignature: [3, 8],
    keySignature: 'Am',
    pickup: 0.5,
    difficulty: 3,
    hand: 'right',
    source: 'L. v. Beethoven (1810) — phạm vi công cộng',
    notation:
      'E5/16 D#5/16 | E5/16 D#5/16 E5/16 B4/16 D5/16 C5/16 | A4/8d C4/16 E4/16 A4/16 | B4/8d E4/16 G#4/16 B4/16 | ' +
      'C5/8d E4/16 E5/16 D#5/16 | E5/16 D#5/16 E5/16 B4/16 D5/16 C5/16 | A4/8d C4/16 E4/16 A4/16 | ' +
      'B4/8d E4/16 C5/16 B4/16 | A4/qd',
  },
  {
    id: 'song-fur-elise-2-hands',
    title: 'Für Elise (hai tay)',
    description:
      'Chủ đề chính (La thứ, nhịp 3/8) chơi hai lần như bản gốc (khung 1 rồi khung 2): tay phải giai điệu, tay trái rải hợp âm, ' +
      'có ký hiệu pedal vang. Đàn MIDI: chấm cả hai tay. Micro: chỉ chấm giai điệu tay phải, tay trái đánh kèm theo khuông Fa.',
    category: 'song',
    clef: 'grand',
    timeSignature: [3, 8],
    keySignature: 'Am',
    pickup: 0.5,
    difficulty: 3,
    hand: 'both',
    tempo: 60,
    source: 'L. v. Beethoven (1810) — phạm vi công cộng; ô 1–8 hai lần, ô lấy đà của lần nhắc lại gộp vào khung 1',
    notation:
      // Ô lấy đà · ô 1–7 · khung 1 (A4 + ô lấy đà của lần nhắc lại) · ô 1–7 · khung 2 (kết).
      'E5/16:5 D#5/16:4 | ' + ELISE_THEME_RH + ' | A4/q:2 E5/16:5 D#5/16:4 | ' + ELISE_THEME_RH + ' | A4/qd:2',
    accompanimentNotation:
      'R/8 | ' + ELISE_THEME_LH + ' | A2/16:5 E3/16:2 A3/16:1 R/16 R/8 | ' + ELISE_THEME_LH + ' | A2/16:5 E3/16:2 A3/16:1 R/16 R/8',
    // Pedal vang: đạp ở mỗi ô tay trái rải hợp âm (thay pedal mỗi ô), nhả ở ô chỉ có tay phải (chỉ số ô gồm ô lấy đà).
    pedal: [2, 3, 4, 6, 7, 8, 10, 11, 12, 14, 15, 16].map((i) => ({ from: i, to: i })),
  },
  {
    id: 'song-ode-to-joy-2-hands',
    title: 'Ode to Joy (hai tay)',
    description:
      'Khúc hoan ca (Đô trưởng, nhịp 4/4) chơi hai lần: đoạn A tay trái giữ hợp âm cả ô, đoạn B rải hợp âm từng nốt đen; pedal thay mỗi ô. ' +
      'Đàn MIDI: chấm cả hai tay. Micro: chỉ chấm giai điệu tay phải, tay trái đánh kèm theo khuông Fa.',
    category: 'song',
    clef: 'grand',
    timeSignature: [4, 4],
    difficulty: 2,
    hand: 'both',
    tempo: 90,
    sections: [
      { measure: 1, label: 'A' },
      { measure: 9, label: 'B' },
    ],
    source: 'L. v. Beethoven (1824) — phạm vi công cộng; phần đệm tự soạn (Đô – Sol)',
    notation: ODE_MELODY + ' | ' + ODE_MELODY,
    accompanimentNotation:
      // Đoạn A: hợp âm giữ cả ô (Sol trưởng thế đảo B2–D3–G3 để tay không phải dời).
      'C3+E3+G3/w:5+3+1 | B2+D3+G3/w:5+3+1 | C3+E3+G3/w:5+3+1 | B2+D3+G3/w:5+3+1 | ' +
      'C3+E3+G3/w | B2+D3+G3/w | C3+E3+G3/w | C3+E3+G3/w | ' +
      // Đoạn B: rải hợp âm lên – xuống.
      'C3:5 E3:3 G3:1 E3:3 | B2:5 D3:3 G3:1 D3:3 | C3 E3 G3 E3 | B2 D3 G3 D3 | ' +
      'C3 E3 G3 E3 | B2 D3 G3 D3 | C3 E3 G3 E3 | C3+E3+G3/w:5+3+1',
    pedal: pedalEachMeasure(0, 15),
  },
  {
    id: 'song-amazing-grace-2-hands',
    title: 'Amazing Grace (hai tay)',
    description:
      'Thánh ca (Sol trưởng, nhịp 3/4, có nhịp lấy đà): tay trái giữ hợp âm cả ô (Sol, Đô, Mi thứ, Rê), pedal thay mỗi ô. ' +
      'Đàn MIDI: chấm cả hai tay. Micro: chỉ chấm giai điệu tay phải, tay trái đánh kèm theo khuông Fa.',
    category: 'song',
    clef: 'grand',
    timeSignature: [3, 4],
    keySignature: 'G',
    pickup: 1,
    difficulty: 2,
    hand: 'both',
    tempo: 80,
    source: 'Giai điệu "New Britain" (1829), lời John Newton — phạm vi công cộng; phần đệm tự soạn',
    notation:
      'D4 | G4/h B4/8 G4/8 | B4/h A4 | G4/h E4 | D4/h D4 | G4/h B4/8 G4/8 | B4/h A4/8 B4/8 | D5/hd | D5/h B4 | ' +
      'D5/qd B4/8 D5/8 B4/8 | G4/h D4 | E4/qd G4/8 G4/8 E4/8 | D4/h D4 | G4/h B4/8 G4/8 | B4/h A4 | G4/hd',
    accompanimentNotation:
      'R/q | G2+B2+D3/hd:5+3+1 | G2+B2+D3/hd | G2+C3+E3/hd:5+2+1 | G2+B2+D3/hd:5+3+1 | G2+B2+D3/hd | G2+B2+E3/hd:5+3+1 | ' +
      'F#2+A2+D3/hd:5+4+1 | G2+B2+D3/hd:5+3+1 | G2+B2+D3/hd | G2+B2+D3/hd | G2+C3+E3/hd:5+2+1 | G2+B2+D3/hd:5+3+1 | ' +
      'G2+B2+D3/hd | F#2+A2+D3/hd:5+4+1 | G2+B2+D3/hd:5+3+1',
    // Ô lấy đà (chỉ số 0) không đạp; thay pedal mỗi ô từ ô 1.
    pedal: pedalEachMeasure(1, 15),
  },
  {
    id: 'song-silent-night-2-hands',
    title: 'Silent Night (hai tay)',
    description:
      'Đêm thánh vô cùng (Đô trưởng, nhịp 3/4): tay trái rải hợp âm Đô – Sol – Fa từng nốt đen, pedal thay mỗi ô cho tiếng ngân liền. ' +
      'Đàn MIDI: chấm cả hai tay. Micro: chỉ chấm giai điệu tay phải, tay trái đánh kèm theo khuông Fa.',
    category: 'song',
    clef: 'grand',
    timeSignature: [3, 4],
    difficulty: 3,
    hand: 'both',
    tempo: 80,
    source: 'Franz Xaver Gruber (1818) — phạm vi công cộng; phần đệm tự soạn',
    notation:
      'G4/qd A4/8 G4 | E4/hd | G4/qd A4/8 G4 | E4/hd | D5/h D5 | B4/hd | C5/h C5 | G4/hd | ' +
      'A4/h A4 | C5/qd B4/8 A4 | G4/qd A4/8 G4 | E4/hd | A4/h A4 | C5/qd B4/8 A4 | G4/qd A4/8 G4 | E4/hd | ' +
      'D5/h D5 | F5/qd D5/8 B4 | C5/hd | E5/hd | C5 G4 E4 | G4/qd F4/8 D4 | C4/hd',
    accompanimentNotation:
      'C3:5 E3:3 G3:1 | C3 E3 G3 | C3 E3 G3 | C3 E3 G3 | B2:5 D3:3 G3:1 | B2 D3 G3 | C3:5 E3:3 G3:1 | C3 E3 G3 | ' +
      'A2:5 C3:3 F3:1 | A2 C3 F3 | C3:5 E3:3 G3:1 | C3 E3 G3 | A2:5 C3:3 F3:1 | A2 C3 F3 | C3:5 E3:3 G3:1 | C3 E3 G3 | ' +
      'B2:5 D3:3 G3:1 | B2 D3:3 F3:2 | C3:5 E3:3 G3:1 | C3 E3 G3 | C3 E3 G3 | B2:5 D3:3 F3:2 | C3+E3+G3/hd:5+3+1',
    pedal: pedalEachMeasure(0, 22),
  },
  {
    id: 'song-greensleeves-2-hands',
    title: 'Greensleeves (hai tay)',
    description:
      'Dân ca Anh (La thứ, nhịp 3/4, có nhịp lấy đà): tay trái rải hợp âm từng nốt đen, có Sol thăng ở hợp âm Mi trưởng; pedal thay mỗi ô. ' +
      'Đàn MIDI: chấm cả hai tay. Micro: chỉ chấm giai điệu tay phải, tay trái đánh kèm theo khuông Fa.',
    category: 'song',
    clef: 'grand',
    timeSignature: [3, 4],
    keySignature: 'Am',
    pickup: 1,
    difficulty: 3,
    hand: 'both',
    tempo: 90,
    source: 'Dân ca Anh thế kỷ 16 — phạm vi công cộng; phần đệm tự soạn',
    notation:
      'A4 | C5/h D5 | E5/qd F5/8 E5 | D5/h B4 | G4/qd A4/8 B4 | C5/h A4 | A4/qd G#4/8 A4 | B4/h G#4 | E4/h A4 | ' +
      'C5/h D5 | E5/qd F5/8 E5 | D5/h B4 | G4/qd A4/8 B4 | C5/qd B4/8 A4 | G#4/qd F#4/8 G#4 | A4/hd',
    accompanimentNotation:
      'R/q | A2:5 C3:3 E3:1 | C3:5 E3:3 G3:1 | G2:5 B2:3 D3:1 | E2:5 G2:3 B2:1 | A2:5 C3:3 E3:1 | F2:5 A2:3 C3:1 | ' +
      'E2:5 G#2:3 B2:1 | A2:5 C3:3 E3:1 | A2 C3 E3 | C3:5 E3:3 G3:1 | G2:5 B2:3 D3:1 | E2:5 G2:3 B2:1 | ' +
      'A2:5 C3:3 E3:1 | E2:5 G#2:3 B2:1 | A2+C3+E3/hd:5+3+1',
    pedal: pedalEachMeasure(1, 15),
  },
  {
    id: 'song-auld-lang-syne-2-hands',
    title: 'Auld Lang Syne (hai tay)',
    description:
      'Bài ca tạm biệt (Fa trưởng, nhịp 4/4, có nhịp lấy đà) chơi hai lần: đoạn A tay trái giữ hợp âm cả ô, đoạn B rải hợp âm; pedal thay mỗi ô. ' +
      'Đàn MIDI: chấm cả hai tay. Micro: chỉ chấm giai điệu tay phải, tay trái đánh kèm theo khuông Fa.',
    category: 'song',
    clef: 'grand',
    timeSignature: [4, 4],
    keySignature: 'F',
    pickup: 1,
    difficulty: 3,
    hand: 'both',
    tempo: 80,
    sections: [
      { measure: 1, label: 'A' },
      { measure: 9, label: 'B' },
    ],
    source: 'Dân ca Scotland, lời Robert Burns (1788) — phạm vi công cộng; phần đệm tự soạn',
    // Ô 8 lần 1: Fa trắng chấm + Đô lấy đà cho lần nhắc lại.
    notation: 'C4 | ' + AULD_RH + ' | F4/hd C4 | ' + AULD_RH + ' | F4/w',
    accompanimentNotation:
      'R/q | ' +
      // Đoạn A: hợp âm giữ cả ô (Fa, Đô, Si giáng, Rê thứ).
      'A2+C3+F3/w:5+3+1 | G2+C3+E3/w:5+2+1 | A2+C3+F3/w:5+3+1 | Bb2+D3+F3/w:5+3+1 | ' +
      'A2+C3+F3/w:5+3+1 | G2+C3+E3/w:5+2+1 | A2+D3+F3/w:5+2+1 | A2+C3+F3/w:5+3+1 | ' +
      // Đoạn B: rải hợp âm lên – xuống.
      'A2:5 C3:3 F3:1 C3:3 | G2:5 C3:2 E3:1 C3:2 | A2:5 C3:3 F3:1 C3:3 | Bb2:5 D3:3 F3:1 D3:3 | ' +
      'A2:5 C3:3 F3:1 C3:3 | G2:5 C3:2 E3:1 C3:2 | A2:5 D3:2 F3:1 D3:2 | A2+C3+F3/w:5+3+1',
    pedal: pedalEachMeasure(1, 16),
  },
  {
    id: 'song-canon-in-d-easy',
    title: 'Canon in D',
    description:
      'Bản dễ cho người mới (Rê trưởng, nhịp 4/4, Andantino): tay phải giai điệu nốt trắng, quãng ba rồi nốt đen hai bè, tay trái rải hợp âm móc đơn ' +
      'theo vòng Rê – La – Si thứ – Fa thăng thứ – Sol – Rê – Sol – La. Đàn MIDI: chấm cả hai tay. Micro: chỉ chấm giai điệu tay phải.',
    category: 'song',
    clef: 'grand',
    timeSignature: [4, 4],
    keySignature: 'D',
    difficulty: 2,
    hand: 'both',
    tempo: 76,
    source:
      'Johann Pachelbel (khoảng 1680) — phạm vi công cộng; theo bản piano dễ "Easy/Beginner". Bản in có hai bè tay phải (ô 9–16): ' +
      'nốt bè dưới ghi thành nốt hoà âm cùng phách với nốt bè trên (ô 9 nốt đầu là bè dưới vì bè trên nghỉ)',
    notation:
      // Ô 1–4: nốt trắng; ô 5–8: quãng ba / quãng sáu nốt trắng.
      'F#5/h E5/h | D5/h C#5/h | B4/h A4/h | B4/h C#5/h | ' +
      'D5+F#5/h C#5+E5/h | B4+D5/h A4+C#5/h | G4+B4/h F#4+A4/h | G4+B4/h E4+C#5/h | ' +
      // Ô 9–17: bè trên nốt đen, bè dưới (nốt trắng trên bản in) đánh cùng nốt bè trên.
      'D5 F#5 C#5+A5 G5 | B4+F#5 D5 A4+F#5 E5 | G4+D5 B4 F#4+D5 A5 | E5+G5 B5 C#5+A5 G5 | ' +
      'D5+F#5 D5 E5 A5+C#6 | F#5+D6 D5+F#5 F#5+A5 E5+A5 | D5+B5 G5 D5+A5 F#5 | ' +
      'G5 D6 A5+D6/qd C#6/8 | F#5+D6/w',
    accompanimentNotation:
      'D3/8 F#3/8 A3/8 D3/8:3 A2/8 E3/8 A3/8 C#3/8:3 | B2/8 D3/8 F#3/8 B2/8:3 F#2/8 C#3/8 F#3/8 A2/8:4 | ' +
      'G2/8 B2/8 D3/8 G2/8 D2/8:2 F#2/8 A2/8 D3/8 | G2/8:5 E3/8 B2/8 D3/8 A2/8:5 E3/8 A3/8 C#3/8 | ' +
      'D3/8 F#3/8 A3/8 D3/8:3 A2/8 E3/8 A3/8 C#3/8:3 | B2/8 D3/8 F#3/8 B2/8:3 F#2/8 C#3/8 F#3/8 A2/8:5 | ' +
      'G2/8 B2/8 D3/8 G2/8 D2/8:2 F#2/8 A2/8 D3/8 | G2/8:5 B2/8 D3/8 G3/8 A2/8:5 C#3/8 E3/8 A3/8 | ' +
      'D3/8 F#3/8 A3/8 D3/8:3 A2/8 E3/8 A3/8 C#3/8:3 | B2/8 D3/8 F#3/8 B2/8:3 F#2/8 C#3/8 F#3/8 A2/8:4 | ' +
      'G2/8 B2/8 D3/8 G2/8 D2/8:2 F#2/8 A2/8 D3/8 | G2/8:5 B2/8 D3/8 G3/8 A2/8:5 C#3/8 E3/8 A3/8 | ' +
      'D3/8 F#3/8 A3/8 D3/8 A2/8 E3/8 A3/8 C#3/8 | B2/8 D3/8 F#3/8 B2/8 F#2/8 C#3/8 F#3/8 A2/8 | ' +
      'G2/8 B2/8 D3/8 G2/8 D2/8 F#2/8 A2/8 D3/8 | G2/8 B2/8 E3/8 B2/8 A2/8 E3/8 A3/8 E3/8 | D3/w',
    dynamics: [
      { index: 0, mark: 'p' },
      { index: 16, mark: 'mp' },
      { index: 44, mark: 'mf' },
    ],
    // "cresc. - - -" ở ô 13.
    hairpins: [{ from: 32, to: 35, type: 'cresc' }],
    // Bản in không ghi pedal; mỗi ô hai hợp âm nên chỉ đạp ở nốt kết cho tiếng ngân.
    pedal: [{ from: 16, to: 16 }],
  },
  {
    id: 'song-canon-in-d-intermediate',
    title: 'Canon in D (trung cấp)',
    description:
      'Bản "dễ có số ngón" mức trung cấp (Rê trưởng, nhịp 4/4): 4 ô dạo đầu chỉ tay trái, rồi tay phải đi qua các biến tấu nốt trắng → quãng ba → nốt đen → móc đơn → móc kép, ' +
      'tay trái rải hợp âm rồi giữ nốt trắng theo vòng bè trầm Rê – La – Si – Fa thăng – Sol – Rê – Sol – La; 4 ô cuối chơi hai lần. ' +
      'Đàn MIDI: chấm cả hai tay. Micro: chỉ chấm giai điệu tay phải.',
    category: 'song',
    clef: 'grand',
    timeSignature: [4, 4],
    keySignature: 'D',
    difficulty: 3,
    hand: 'both',
    // Bản in: nốt trắng = 50.
    tempo: 100,
    sections: [
      { measure: 5, label: 'A' },
      { measure: 13, label: 'B' },
      { measure: 21, label: 'C' },
      { measure: 29, label: 'D' },
      { measure: 37, label: 'E' },
      { measure: 45, label: 'F' },
    ],
    source:
      'Johann Pachelbel (khoảng 1680) — phạm vi công cộng; theo bản piano "Canon in D – An easy version with fingering" (Intermediate). ' +
      'Số ô và nốt như bản in; đoạn nhắc lại ô 45–48 viết ra hai lần',
    notation:
      // Ô 1–4: dạo đầu, tay phải nghỉ (Chờ nốt bắt đầu chờ từ ô 5).
      'R/w | R/w | R/w | R/w | ' +
      // A — ô 5–12: nốt trắng rồi quãng ba.
      'F#5/h:4 E5/h:3 | D5/h:1 C#5/h:3 | B4/h:1 A4/h:2 | B4/h:1 C#5/h:2 | ' +
      'D5+F#5/h C#5+E5/h | B4+D5/h A4+C#5/h | G4+B4/h F#4+A4/h | G4+B4/h A4+C#5/h | ' +
      // B — ô 13–20: nốt đen.
      'D4:1 F#4 A4 G4 | F#4 D4 F#4 E4 | D4 B3:(2) D4:(1) A4:4 | G4 B4 A4 G4:1 | ' +
      'F#4:(3) D4:2 E4:(1) C#5:3 | D5:(1) F#5:3 A5:5 A4:1 | B4:5 G4:3 A4:4 F#4:2 | D4:1 D5:5 C#5:4 R | ' +
      // C — ô 21–28: móc đơn.
      'D5/8:5 C#5/8 D5/8 D4/8:(1) C#4/8:(2) A4/8 E4/8 F#4/8 | D4/8 D5/8 C#5/8 B4/8:1 C#5/8 F#5/8 A5/8 B5/8 | ' +
      'G5/8:4 F#5/8 E5/8 G5/8:5 F#5/8:4 E5/8 D5/8:(1) C#5/8:(4) | B4/8:3 A4/8 G4/8:(1) F#4/8:(3) E4/8 G4/8 F#4/8 E4/8 | ' +
      'D4/8 E4/8 F#4/8 G4/8 A4/8 E4/8 A4/8 G4/8 | F#4/8:2 B4/8 A4/8 G4/8 A4/8:4 G4/8 F#4/8 E4/8:(1) | ' +
      'D4/8:(2) B3/8 B4/8:3 C#5/8 D5/8 C#5/8 B4/8:(1) A4/8:(4) | G4/8:3 F#4/8 E4/8 B4/8 A4/8 B4/8 A4/8:4 G4/8:2 | ' +
      // D — ô 29–36: nốt đen / trắng lên Rê6.
      'F#4:1 F#5:5 E5/h:2 | R D5 F#5/h:2 | B5/h:4 A5/h:2 | B5/h C#6/h | D6 D5:1 C#5/h:(2) | R B4 D5/h | D5/h:1 R D5 | D5 F#5 E5 A5 | ' +
      // E — ô 37–44: móc kép.
      'A5/8:5 F#5/16 G5/16 A5/8 F#5/16 G5/16 A5/16 A4/16 B4/16 C#5/16:(3) D5/16:1 E5/16 F#5/16 G5/16 | ' +
      'F#5/8 D5/16 E5/16 F#5/8 F#4/16:(2) G4/16:1 A4/16:2 B4/16 A4/16 G4/16 A4/16:4 F#4/16 G4/16 A4/16 | ' +
      'G4/8:3 B4/16 A4/16 G4/8 F#4/16 E4/16 F#4/16:3 E4/16 D4/16 E4/16 F#4/16:(3) G4/16:1 A4/16 B4/16 | ' +
      'G4/8 B4/16 A4/16 B4/8 C#5/16 D5/16 A4/16:1 B4/16 C#5/16:(3) D5/16:(1) E5/16 F#5/16 G5/16 A5/16 | ' +
      'F#5/8:3 D5/16 E5/16 F#5/8 E5/16 D5/16 E5/16:3 C#5/16:2 D5/16:(1) E5/16 F#5/16 E5/16 D5/16 C#5/16:(2) | ' +
      'D5/8 B4/16 C#5/16:3 D5/8 D4/16:1 E4/16 F#4/16 G4/16 F#4/16:2 E4/16 F#4/16 D5/16:4 C#5/16 D5/16 | ' +
      'B4/8 D5/16 C#5/16 B4/8 A4/16 G4/16:(2) A4/16 G4/16 F#4/16 G4/16 A4/16:(1) B4/16 C#5/16 D5/16 | ' +
      'B4/8 D5/16 C#5/16 D5/8 C#5/16 B4/16 C#5/16 D5/16 E5/16 D5/16 C#5/16 D5/16 B4/16 C#5/16 | ' +
      // F — ô 45–48: đoạn nhắc lại (có Đô hoàn ở ô 48), viết ra hai lần; ô 49 kết.
      CANON_INTERMEDIATE_ENDING + ' | ' + CANON_INTERMEDIATE_ENDING + ' | D5/w',
    accompanimentNotation:
      'D3/8:5 F#3/8:3 A3/8:2 D4/8:1 A2/8 C#3/8 E3/8 A3/8 | ' + CANON_LH_ARPEGGIO.slice(CANON_LH_ARPEGGIO.indexOf('|') + 2) + ' | ' +
      CANON_LH_ARPEGGIO + ' | ' + CANON_LH_ARPEGGIO + ' | ' +
      Array.from({ length: 10 }, () => 'D3/h A2/h | B2/h F#2/h | G2/h D2/h | G2/h A2/h').join(' | ') + ' | D3/w',
    // Bản in không ghi pedal; tay trái đổi hợp âm mỗi nửa ô → thay pedal mỗi hai phách.
    pedal: [
      ...Array.from({ length: 52 }, (_, i) => [
        { from: i, to: i, toBeat: 2 },
        { from: i, to: i, fromBeat: 2 },
      ]).flat(),
      { from: 52, to: 52 },
    ],
  },
  {
    id: 'song-tieng-duong-cam',
    title: 'Tiếng dương cầm (Piano sound)',
    titleColor: 'text-rose-600 dark:text-rose-400 font-bold',
    description:
      'Bài hát Nhật Bản (nhịp 3/4, khuông đôi): tay phải giai điệu Đô – Rê – Mi – Fa, tay trái đệm Sol và Đô, có tương phản mạnh nhẹ (f / p).',
    category: 'song',
    clef: 'grand',
    timeSignature: [3, 4],
    difficulty: 1,
    hand: 'both',
    tempo: 80,
    source: 'Bài hát Nhật Bản (Japanese song) — Sách PPS Music',
    notation:
      'C4:1 D4:2 C4:1 | E4/hd:3 | C4:1 D4:2 C4:1 | E4/hd:3 | ' +
      'C4:1 D4:2 E4:3 | F4:4 E4:3 D4:2 | E4:3 D4:2 C4:1 | D4/hd:2 | ' +
      'C4:1 D4:2 C4:1 | E4/hd:3 | C4:1 D4:2 C4:1 | E4/hd:3 | ' +
      'C4:1 D4:2 E4:3 | F4:4 E4:3 D4:2 | E4:3 D4:2 C4:1 | C4/hd:1',
    accompanimentNotation:
      'G3/hd:1 | G3/hd | G3/hd | G3/hd | ' +
      'G3/hd | G3/hd | G3/hd | G3/hd | ' +
      'G3/hd | G3/hd | G3/hd | G3/hd | ' +
      'G3/hd | G3/hd | G3/hd | C3/hd:5',
    dynamics: [
      { index: 0, mark: 'f' },
      { index: 4, mark: 'p' },
      { index: 8, mark: 'f' },
      { index: 18, mark: 'f' },
      { index: 22, mark: 'p' },
      { index: 26, mark: 'f' },
    ],
    pedal: pedalEachMeasure(0, 15),
  },
  {
    id: 'song-happy-birthday',
    title: 'Happy Birthday (Chúc mừng sinh nhật)',
    description: 'Bài hát chúc mừng sinh nhật (Đô trưởng, nhịp 3/4), bắt đầu bằng nhịp lấy đà.',
    category: 'song',
    clef: 'treble',
    timeSignature: [3, 4],
    pickup: 1,
    difficulty: 2,
    hand: 'right',
    source: 'Giai điệu "Good Morning to All", Mildred & Patty Hill (1893) — phạm vi công cộng',
    notation:
      'G4/8d G4/16 | A4 G4 C5 | B4/h G4/8d G4/16 | A4 G4 D5 | C5/h G4/8d G4/16 | ' +
      'G5 E5 C5 | B4 A4 F5/8d F5/16 | E5 C5 D5 | C5/hd',
  },
  {
    id: 'song-london-bridge',
    title: 'London Bridge (Cây cầu London)',
    description: 'Đồng dao Anh (Đô trưởng), các bước liền bậc dễ chơi.',
    category: 'song',
    clef: 'treble',
    timeSignature: [4, 4],
    difficulty: 1,
    hand: 'right',
    source: 'Đồng dao Anh — phạm vi công cộng',
    notation:
      'G4/qd A4/8 G4 F4 | E4 F4 G4/h | D4 E4 F4/h | E4 F4 G4/h | ' +
      'G4/qd A4/8 G4 F4 | E4 F4 G4/h | D4/h G4 E4 | C4/w',
  },
  {
    id: 'song-au-clair',
    title: 'Au clair de la lune (Dưới ánh trăng)',
    description: 'Dân ca Pháp (Đô trưởng), đoạn giữa xuống tới Sol3.',
    category: 'song',
    clef: 'treble',
    timeSignature: [4, 4],
    difficulty: 1,
    hand: 'right',
    source: 'Dân ca Pháp thế kỷ 18 — phạm vi công cộng',
    notation:
      'C4 C4 C4 D4 | E4/h D4/h | C4 E4 D4 D4 | C4/w | C4 C4 C4 D4 | E4/h D4/h | C4 E4 D4 D4 | C4/w | ' +
      'D4 D4 D4 D4 | A3/h A3/h | D4 C4 B3 A3 | G3/w | C4 C4 C4 D4 | E4/h D4/h | C4 E4 D4 D4 | C4/w',
  },
  {
    id: 'song-old-macdonald',
    title: 'Old MacDonald Had a Farm',
    description: 'Bài hát thiếu nhi (Sol trưởng) về nông trại của ông MacDonald.',
    category: 'song',
    clef: 'treble',
    timeSignature: [4, 4],
    keySignature: 'G',
    difficulty: 1,
    hand: 'right',
    source: 'Bài hát dân gian Mỹ — phạm vi công cộng',
    notation: 'G4 G4 G4 D4 | E4 E4 D4/h | B4 B4 A4 A4 | G4/hd D4 | G4 G4 G4 D4 | E4 E4 D4/h | B4 B4 A4 A4 | G4/w',
  },
  {
    id: 'song-row-boat',
    title: 'Row, Row, Row Your Boat',
    description: 'Bài hát thiếu nhi (Đô trưởng, nhịp 6/8) — luyện nhóm ba nốt móc đơn.',
    category: 'song',
    clef: 'treble',
    timeSignature: [6, 8],
    difficulty: 2,
    hand: 'right',
    source: 'Bài hát dân gian Mỹ (1852) — phạm vi công cộng',
    notation:
      'C4/qd C4/qd | C4 D4/8 E4/qd | E4 D4/8 E4 F4/8 | G4/hd | ' +
      'C5/8 C5/8 C5/8 G4/8 G4/8 G4/8 | E4/8 E4/8 E4/8 C4/8 C4/8 C4/8 | G4 F4/8 E4 D4/8 | C4/hd',
  },
  {
    id: 'song-yankee-doodle',
    title: 'Yankee Doodle',
    description: 'Bài hát dân gian Mỹ (Sol trưởng), vui tươi.',
    category: 'song',
    clef: 'treble',
    timeSignature: [4, 4],
    keySignature: 'G',
    difficulty: 2,
    hand: 'right',
    source: 'Bài hát dân gian Mỹ thế kỷ 18 — phạm vi công cộng',
    notation:
      'G4 G4 A4 B4 | G4 B4 A4 D4 | G4 G4 A4 B4 | G4/h F#4/h | ' +
      'G4 G4 A4 B4 | C5 B4 A4 G4 | F#4 D4 E4 F#4 | G4/h G4/h',
  },
  {
    id: 'song-oh-susanna',
    title: 'Oh! Susanna',
    description: 'Bài hát của Stephen Foster (Đô trưởng), bắt đầu bằng nhịp lấy đà.',
    category: 'song',
    clef: 'treble',
    timeSignature: [4, 4],
    pickup: 1,
    difficulty: 2,
    hand: 'right',
    source: 'Stephen Foster (1848) — phạm vi công cộng',
    notation:
      'C4/8 D4/8 | E4 G4 G4/qd A4/8 | G4 E4 C4/qd D4/8 | E4 E4 D4 C4 | D4/hd C4/8 D4/8 | ' +
      'E4 G4 G4/qd A4/8 | G4 E4 C4/qd D4/8 | E4 E4 D4 D4 | C4/w',
  },
  {
    id: 'song-clementine',
    title: 'Oh My Darling, Clementine',
    description: 'Bài hát dân gian Mỹ (Đô trưởng, nhịp 3/4), xuống tới Sol3.',
    category: 'song',
    clef: 'treble',
    timeSignature: [3, 4],
    pickup: 1,
    difficulty: 2,
    hand: 'right',
    source: 'Percy Montrose (1884) — phạm vi công cộng',
    notation:
      'C4/8 C4/8 | C4 G3 E4/8 E4/8 | E4 C4 C4/8 E4/8 | G4/qd G4/8 F4/8 E4/8 | D4/h D4/8 E4/8 | ' +
      'F4 F4 E4/8 D4/8 | E4 C4 C4/8 E4/8 | D4/qd G3/8 B3/8 D4/8 | C4/hd',
  },
  {
    id: 'song-sakura',
    title: 'Sakura Sakura (Hoa anh đào)',
    description: 'Dân ca Nhật Bản, âm giai ngũ cung La – Si – Đô – Mi – Fa.',
    category: 'song',
    clef: 'treble',
    timeSignature: [4, 4],
    keySignature: 'Am',
    difficulty: 2,
    hand: 'right',
    source: 'Dân ca Nhật Bản (thời Edo) — phạm vi công cộng',
    notation:
      'A4 A4 B4/h | A4 A4 B4/h | A4 B4 C5 B4 | A4 B4/8 A4/8 F4/h | E4 C4 E4 F4 | E4 E4/8 C4/8 B3/h | ' +
      'A4 B4 C5 B4 | A4 B4/8 A4/8 F4/h | E4 C4 E4 F4 | E4 E4/8 C4/8 B3/h | ' +
      'A4 A4 B4/h | A4 A4 B4/h | E4 F4 B4/8 A4/8 F4 | E4/w',
  },
  {
    id: 'song-auld-lang-syne',
    title: 'Auld Lang Syne (Bài ca tạm biệt)',
    description: 'Bài hát tiễn năm cũ của Scotland (Fa trưởng), bắt đầu bằng nhịp lấy đà.',
    category: 'song',
    clef: 'treble',
    timeSignature: [4, 4],
    keySignature: 'F',
    pickup: 1,
    difficulty: 2,
    hand: 'right',
    source: 'Dân ca Scotland, lời Robert Burns (1788) — phạm vi công cộng',
    notation:
      'C4 | F4/qd F4/8 F4 A4 | G4/qd F4/8 G4 A4 | F4/qd F4/8 A4 C5 | D5/hd D5 | ' +
      'C5/qd A4/8 A4 F4 | G4/qd F4/8 G4 A4 | F4/qd D4/8 D4 C4 | F4/w',
  },
  {
    id: 'song-amazing-grace',
    title: 'Amazing Grace',
    description: 'Thánh ca (Sol trưởng, nhịp 3/4), giai điệu "New Britain".',
    category: 'song',
    clef: 'treble',
    timeSignature: [3, 4],
    keySignature: 'G',
    pickup: 1,
    difficulty: 2,
    hand: 'right',
    source: 'Giai điệu "New Britain" (1829), lời John Newton — phạm vi công cộng',
    notation:
      'D4 | G4/h B4/8 G4/8 | B4/h A4 | G4/h E4 | D4/h D4 | G4/h B4/8 G4/8 | B4/h A4/8 B4/8 | D5/hd | D5/h B4 | ' +
      'D5/qd B4/8 D5/8 B4/8 | G4/h D4 | E4/qd G4/8 G4/8 E4/8 | D4/h D4 | G4/h B4/8 G4/8 | B4/h A4 | G4/hd',
  },
  {
    id: 'song-silent-night',
    title: 'Silent Night (Đêm thánh vô cùng)',
    description: 'Bài hát Giáng sinh (Đô trưởng, nhịp 3/4).',
    category: 'song',
    clef: 'treble',
    timeSignature: [3, 4],
    difficulty: 2,
    hand: 'right',
    source: 'Franz Xaver Gruber (1818) — phạm vi công cộng',
    notation:
      'G4/qd A4/8 G4 | E4/hd | G4/qd A4/8 G4 | E4/hd | D5/h D5 | B4/hd | C5/h C5 | G4/hd | ' +
      'A4/h A4 | C5/qd B4/8 A4 | G4/qd A4/8 G4 | E4/hd | A4/h A4 | C5/qd B4/8 A4 | G4/qd A4/8 G4 | E4/hd | ' +
      'D5/h D5 | F5/qd D5/8 B4 | C5/hd | E5/hd | C5 G4 E4 | G4/qd F4/8 D4 | C4/hd',
  },
  {
    id: 'song-greensleeves',
    title: 'Greensleeves',
    description: 'Dân ca Anh thời Phục hưng (La thứ, nhịp 3/4), có Sol thăng ở cuối câu.',
    category: 'song',
    clef: 'treble',
    timeSignature: [3, 4],
    keySignature: 'Am',
    pickup: 1,
    difficulty: 3,
    hand: 'right',
    source: 'Dân ca Anh thế kỷ 16 — phạm vi công cộng',
    notation:
      'A4 | C5/h D5 | E5/qd F5/8 E5 | D5/h B4 | G4/qd A4/8 B4 | C5/h A4 | A4/qd G#4/8 A4 | B4/h G#4 | E4/h A4 | ' +
      'C5/h D5 | E5/qd F5/8 E5 | D5/h B4 | G4/qd A4/8 B4 | C5/qd B4/8 A4 | G#4/qd F#4/8 G#4 | A4/hd',
  },
  {
    id: 'song-minuet-g',
    title: 'Minuet in G',
    description: 'Minuet Sol trưởng trong sổ tay Anna Magdalena Bach — giai điệu tay phải, 16 ô nhịp.',
    category: 'song',
    clef: 'treble',
    timeSignature: [3, 4],
    keySignature: 'G',
    difficulty: 3,
    hand: 'right',
    source: 'Christian Petzold (khoảng 1725) — phạm vi công cộng',
    notation:
      'D5 G4/8 A4/8 B4/8 C5/8 | D5 G4 G4 | E5 C5/8 D5/8 E5/8 F#5/8 | G5 G4 G4 | ' +
      'C5 D5/8 C5/8 B4/8 A4/8 | B4 C5/8 B4/8 A4/8 G4/8 | F#4 G4/8 A4/8 B4/8 G4/8 | A4/hd | ' +
      'D5 G4/8 A4/8 B4/8 C5/8 | D5 G4 G4 | E5 C5/8 D5/8 E5/8 F#5/8 | G5 G4 G4 | ' +
      'C5 D5/8 C5/8 B4/8 A4/8 | B4 C5/8 B4/8 A4/8 G4/8 | A4 B4/8 A4/8 G4/8 F#4/8 | G4/hd',
  },
  {
    id: 'song-prelude-c',
    title: 'Prelude in C (Bach)',
    description: '4 ô nhịp đầu Prelude Đô trưởng BWV 846 — hợp âm rải từng nốt (bản gốc chơi bằng hai tay).',
    category: 'song',
    clef: 'treble',
    timeSignature: [4, 4],
    difficulty: 3,
    hand: 'right',
    source: 'J. S. Bach, Das Wohltemperierte Klavier I (1722) — phạm vi công cộng',
    notation:
      'C4/16 E4/16 G4/16 C5/16 E5/16 G4/16 C5/16 E5/16 C4/16 E4/16 G4/16 C5/16 E5/16 G4/16 C5/16 E5/16 | ' +
      'C4/16 D4/16 A4/16 D5/16 F5/16 A4/16 D5/16 F5/16 C4/16 D4/16 A4/16 D5/16 F5/16 A4/16 D5/16 F5/16 | ' +
      'B3/16 D4/16 G4/16 D5/16 F5/16 G4/16 D5/16 F5/16 B3/16 D4/16 G4/16 D5/16 F5/16 G4/16 D5/16 F5/16 | ' +
      'C4/16 E4/16 G4/16 C5/16 E5/16 G4/16 C5/16 E5/16 C4/16 E4/16 G4/16 C5/16 E5/16 G4/16 C5/16 E5/16',
  },
];

/** Tuyển tập khuông đôi (`repertoire.ts`) → cùng dạng bài thư viện; tay trái dựng từ dòng hợp âm. */
const repertoireDefs: LessonDef[] = REPERTOIRE_DEFS.map((r) => {
  const left = r.left ?? buildAccompaniment(r);
  return {
    id: `rep-${r.id}`,
    title: r.title,
    description: r.description,
    category: 'song',
    clef: 'grand',
    timeSignature: r.time,
    ...(r.key ? { keySignature: r.key } : {}),
    ...(r.pickup ? { pickup: r.pickup } : {}),
    ...(r.sections ? { sections: r.sections } : {}),
    difficulty: r.difficulty,
    hand: 'both',
    tempo: r.tempo,
    source: r.source,
    repertoire: true,
    notation: r.notation,
    accompanimentNotation: left.notation,
    pedal: left.pedal,
  };
});

/**
 * Bài cá nhân (`personal/*.ts`, đã .gitignore — xem personal/README.md): bài người dùng tự nhập để tập riêng trên máy,
 * KHÔNG commit, KHÔNG có trên bản deploy (GitHub Actions build từ repo nên không thấy file). Mỗi file `export const lessons: LessonDef[]`.
 */
type PersonalModule = { lessons?: LessonDef[]; parsedLessons?: Lesson[] };
function loadPersonal(): Record<string, PersonalModule> {
  try {
    return import.meta.glob<PersonalModule>('./personal/*.ts', { eager: true });
  } catch {
    return {}; // chạy ngoài Vite (Playwright / script Node): không có import.meta.glob → không có bài cá nhân
  }
}
const personalModules = loadPersonal();
const personalDefs: LessonDef[] = Object.keys(personalModules)
  .sort()
  .flatMap((k) => personalModules[k].lessons ?? []);
/** Bài cá nhân đã ở dạng nốt (`parsedLessons`, sinh bởi `npm run personal:midi` từ tệp MIDI). */
const personalParsed: Lesson[] = Object.keys(personalModules)
  .sort()
  .flatMap((k) => personalModules[k].parsedLessons ?? []);

const parsed: Lesson[] = [...defs, ...repertoireDefs, ...personalDefs].map(({ notation, accompanimentNotation, ...rest }) => ({
  ...rest,
  notes: parseNotes(notation),
  ...(accompanimentNotation ? { accompaniment: parseAccompaniment(accompanimentNotation) } : {}),
}));
parsed.push(...personalParsed);

/** Bản phối nhiều cấp độ (`arrangements/`) đứng ngay sau bài một bè cùng tên trong thư viện. */
function insertAfter(list: Lesson[], id: string, extra: Lesson[]): Lesson[] {
  const at = list.findIndex((l) => l.id === id);
  if (at < 0) throw new Error(`Không thấy bài ${id} để chèn bản phối`);
  return [...list.slice(0, at + 1), ...extra, ...list.slice(at + 1)];
}

export const LESSONS: Lesson[] = insertAfter(parsed, 'song-happy-birthday', HAPPY_BIRTHDAY_LESSONS);
