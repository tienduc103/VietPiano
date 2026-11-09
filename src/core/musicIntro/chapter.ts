/**
 * Chương 0 "Khám phá âm nhạc và đàn piano": CHỈ dữ liệu (lời giảng, hoạt động, đáp án, điều kiện hoàn thành) + hàm chấm thuần.
 * Màn hình dùng chung các thành phần tương tác theo `kind` của từng bước (`components/musicIntro/IntroSteps`).
 */
import type { Illustration, Piece } from '../curriculum/types';
import type { Clef } from '../lessons/types';
import type { BasicDuration, ToolNote } from './note';
import type { SkillId } from './progress';

interface StepBase {
  id: string;
  title: string;
  /** Lời giảng: cô giáo đọc + phụ đề. */
  say: string;
  /** Câu ngắn cho bé (Kids Mode) thay `say`. */
  kids?: string;
  /** Có chấm điểm → tính vào điểm bài và kỹ năng này. */
  skill?: SkillId;
  /** Gợi ý hiện sau lần sai đầu tiên. */
  hint?: string;
}

export type StaffTarget = { kind: 'line' | 'space'; number: number };

export interface ExploreGoal {
  ups?: number;
  downs?: number;
  lefts?: number;
  rights?: number;
}

export type IntroStep = StepBase &
  (
    | { kind: 'observe'; illustrations: Illustration[] }
    /** Tự nhấn phím bao nhiêu lần tuỳ thích (tối thiểu `presses`). */
    | { kind: 'free-keys'; from: number; to: number; presses: number }
    /** `all`: tìm hết các phím; `any`: một phím bất kỳ trong danh sách là đúng. */
    | { kind: 'find-keys'; from: number; to: number; targets: number[]; match: 'all' | 'any' }
    /** Chơi theo chuỗi nốt; `staff`: vẽ nốt lên khuông, `lit`: tô phím cần đánh, `listen`: có nút nghe mẫu. */
    | { kind: 'key-seq'; from: number; to: number; sequence: number[]; staff: boolean; lit: boolean; listen: boolean }
    | { kind: 'staff-reveal' }
    | { kind: 'staff-tap'; rounds: { prompt: string; target: StaffTarget }[] }
    | { kind: 'staff-drag'; clef: Clef; rounds: { prompt: string; step: number }[] }
    | { kind: 'explore'; start: ToolNote; clef: Clef; goal: ExploreGoal }
    /** Đưa nốt tới đích bằng mũi tên; `hidden`: nghe rồi tìm, đích không hiện. */
    | { kind: 'set-note'; start: ToolNote; clef: Clef; target: { midi?: number; duration?: BasicDuration }; hidden: boolean }
    | { kind: 'clef-compare'; midis: number[] }
    | {
        kind: 'choice';
        options: string[];
        answer: number;
        illustration?: Illustration;
        optionImages?: Illustration[];
        /** Mỗi đáp án có nút nghe (MIDI). */
        optionSounds?: number[];
      }
  );

export interface IntroLesson {
  id: string;
  number: string;
  title: string;
  icon: string;
  summary: string;
  steps: IntroStep[];
}

const bar = (notation: string, clef: Clef | 'grand' = 'treble', extra: Partial<Piece> = {}): Piece => ({ notation, clef, hand: 'right', bpm: 60, source: 'Tự soạn cho VietPiano', ...extra });

const C3 = 48;
const B5 = 83;
const KEYS = { from: C3, to: B5 };

export const INTRO_LESSONS: readonly IntroLesson[] = [
  {
    id: 'intro-1',
    number: '0.1',
    title: 'Khám phá đàn piano',
    icon: '🎹',
    summary: 'Phím trắng, phím đen, nốt Đô, âm cao và âm thấp',
    steps: [
      {
        id: 'white-black',
        kind: 'observe',
        title: 'Phím trắng và phím đen',
        say: 'Đàn piano có phím trắng và phím đen. Các phím đang được tô là phím đen.',
        kids: 'Đàn có phím trắng và phím đen. Bé nhìn các phím được tô nhé!',
        illustrations: [{ type: 'keyboard', from: 60, to: 83, highlight: 'black', noLabels: true, listen: [60, 61, 62] }],
      },
      {
        id: 'groups',
        kind: 'observe',
        title: 'Nhóm 2 và nhóm 3 phím đen',
        say: 'Phím đen xếp thành nhóm hai phím và nhóm ba phím, nối tiếp nhau.',
        illustrations: [
          { type: 'keyboard', from: 60, to: 83, highlight: 'black-group-2', noLabels: true, caption: 'Nhóm 2 phím đen' },
          { type: 'keyboard', from: 60, to: 83, highlight: 'black-group-3', noLabels: true, caption: 'Nhóm 3 phím đen' },
        ],
      },
      { id: 'free', kind: 'free-keys', ...KEYS, presses: 5, title: 'Tự nhấn phím đàn', say: 'Hãy nhấn thử năm phím bất kỳ. Phím nào cũng có tiếng riêng.' },
      {
        id: 'do-place',
        kind: 'observe',
        title: 'Nốt Đô ở đâu?',
        say: 'Nốt Đô là phím trắng ngay bên trái nhóm hai phím đen. Trên đàn có nhiều nốt Đô.',
        illustrations: [{ type: 'keyboard', ...KEYS, highlight: 'all-c', listen: [48, 60, 72] }],
      },
      { id: 'find-do', kind: 'find-keys', ...KEYS, targets: [48, 60, 72], match: 'all', skill: 'keys', title: 'Tìm các nốt Đô', say: 'Hãy tìm và nhấn đủ ba nốt Đô trên bàn phím này.', hint: 'Tìm nhóm 2 phím đen, rồi nhìn phím trắng ngay bên trái.' },
      {
        id: 'high-low',
        kind: 'choice',
        skill: 'pitch',
        title: 'Âm nào cao nhất?',
        say: 'Bên phải đàn cao hơn, bên trái thấp hơn. Nghe ba âm rồi chọn âm cao nhất.',
        options: ['Âm 1', 'Âm 2', 'Âm 3'],
        optionSounds: [48, 84, 60],
        answer: 1,
        hint: 'Nghe lại từng âm: âm cao nghe thanh và sáng hơn.',
      },
      { id: 'guided', kind: 'key-seq', ...KEYS, sequence: [60, 64, 67], staff: false, lit: true, listen: true, title: 'Chơi theo phím sáng', say: 'Nhấn lần lượt các phím đang sáng.' },
    ],
  },
  {
    id: 'intro-2',
    number: '0.2',
    title: 'Khám phá khuông nhạc',
    icon: '🎼',
    summary: 'Năm dòng, bốn khe, dòng kẻ phụ',
    steps: [
      { id: 'reveal', kind: 'staff-reveal', title: 'Năm dòng kẻ', say: 'Khuông nhạc có năm dòng kẻ và bốn khe. Ta đếm từ dưới lên.' },
      {
        id: 'tap',
        kind: 'staff-tap',
        skill: 'staff',
        title: 'Chạm đúng dòng và khe',
        say: 'Chạm vào đúng vị trí được hỏi. Nhớ đếm từ dưới lên nhé.',
        rounds: [
          { prompt: 'Chạm vào dòng 1', target: { kind: 'line', number: 1 } },
          { prompt: 'Chạm vào dòng 3', target: { kind: 'line', number: 3 } },
          { prompt: 'Chạm vào khe 1', target: { kind: 'space', number: 1 } },
          { prompt: 'Chạm vào khe 4', target: { kind: 'space', number: 4 } },
        ],
        hint: 'Dòng 1 nằm dưới cùng. Khe 1 nằm giữa dòng 1 và dòng 2.',
      },
      {
        id: 'line-space',
        kind: 'observe',
        title: 'Nốt trên dòng, nốt trong khe',
        say: 'Nốt trên dòng có dòng kẻ đi qua giữa. Nốt trong khe nằm gọn giữa hai dòng.',
        illustrations: [{ type: 'staff', piece: bar('E4/h F4/h'), listen: true, hideNames: true, zoom: 2, caption: 'Dòng 1 – Khe 1' }],
      },
      {
        id: 'ledger',
        kind: 'observe',
        title: 'Dòng kẻ phụ',
        say: 'Nốt ra ngoài khuông thì ta thêm dòng kẻ phụ ngắn. Đô giữa nằm trên một dòng kẻ phụ dưới khuông.',
        illustrations: [{ type: 'staff', piece: bar('C4/h A5/h'), listen: true, hideNames: true, zoom: 2, caption: 'Dòng kẻ phụ dưới và trên khuông' }],
      },
      {
        id: 'drag',
        kind: 'staff-drag',
        clef: 'treble',
        skill: 'staff',
        title: 'Kéo nốt vào chỗ',
        say: 'Kéo nốt lên xuống rồi thả đúng vị trí được yêu cầu.',
        rounds: [
          { prompt: 'Đưa nốt lên dòng 2', step: 2 },
          { prompt: 'Đưa nốt vào khe 3', step: 5 },
          { prompt: 'Đưa nốt lên dòng 5', step: 8 },
        ],
        hint: 'Đếm từ dưới lên: dòng 1, khe 1, dòng 2, khe 2…',
      },
    ],
  },
  {
    id: 'intro-3',
    number: '0.3',
    title: 'Khám phá cao độ',
    icon: '⬆️',
    summary: 'Nốt cao hơn, thấp hơn; khuông nhạc và phím đàn',
    steps: [
      {
        id: 'what',
        kind: 'observe',
        title: 'Cao độ là gì?',
        say: 'Cao độ là độ cao thấp của âm thanh. Nốt càng cao thì nằm càng cao trên khuông và càng về bên phải đàn.',
        illustrations: [{ type: 'staff', piece: bar('C4 E4 G4 C5'), listen: true, hideNames: true, zoom: 2, caption: 'Thấp → cao' }],
      },
      {
        id: 'try',
        kind: 'explore',
        start: { midi: 60, duration: 'q', spelling: 'sharp' },
        clef: 'treble',
        goal: { ups: 3, downs: 2 },
        title: 'Bấm ↑ và ↓',
        say: 'Bấm mũi tên lên ba lần, rồi xuống hai lần. Nhìn nốt và phím đàn cùng đổi.',
      },
      {
        id: 'which',
        kind: 'choice',
        skill: 'pitch',
        title: 'Nốt nào cao hơn?',
        say: 'Trên khuông này, nốt nào cao hơn?',
        illustration: { type: 'staff', piece: bar('D4/h A4/h'), listen: true, hideNames: true, zoom: 2, caption: 'Hai nốt' },
        options: ['Nốt thứ nhất', 'Nốt thứ hai'],
        answer: 1,
        hint: 'Nốt nằm cao hơn trên khuông thì có âm cao hơn.',
      },
      {
        id: 'reach',
        kind: 'set-note',
        skill: 'pitch',
        start: { midi: 60, duration: 'q', spelling: 'sharp' },
        clef: 'treble',
        target: { midi: 67 },
        hidden: false,
        title: 'Đưa nốt tới Sol 4',
        say: 'Dùng mũi tên để đưa nốt tới Sol 4.',
        hint: 'Từ Đô bấm lên: Rê, Mi, Fa, Sol.',
      },
    ],
  },
  {
    id: 'intro-4',
    number: '0.4',
    title: 'Khám phá trường độ',
    icon: '⏱️',
    summary: 'Nốt tròn, trắng, đen, móc đơn, móc kép; phách; dấu lặng',
    steps: [
      {
        id: 'what',
        kind: 'observe',
        title: 'Trường độ là gì?',
        say: 'Trường độ là độ dài của âm. Hình nốt cho biết âm kéo dài bao nhiêu phách.',
        illustrations: [{ type: 'staff', piece: bar('G4/w | G4/h G4/h | G4 G4 G4 G4'), listen: true, hideNames: true, caption: 'Tròn 4 phách · Trắng 2 phách · Đen 1 phách' }],
      },
      { id: 'try', kind: 'explore', start: { midi: 67, duration: 'q', spelling: 'sharp' }, clef: 'treble', goal: { lefts: 2, rights: 3 }, title: 'Bấm ← và →', say: 'Bấm mũi tên trái để nốt ngắn lại, mũi tên phải để nốt dài ra. Cao độ không đổi.' },
      {
        id: 'beat',
        kind: 'observe',
        title: 'Phách và tốc độ',
        say: 'Phách là nhịp đếm đều đặn. Tốc độ BPM cho biết một phút có bao nhiêu phách: số càng lớn, nhạc càng nhanh.',
        illustrations: [{ type: 'counting', piece: bar('G4/h G4 G4'), counts: ['1 – 2', '3', '4'] }],
      },
      { id: 'short-long', kind: 'choice', skill: 'duration', title: 'Âm dài hay ngắn?', say: 'Nốt tròn và nốt đen, nốt nào dài hơn?', options: ['Nốt tròn', 'Nốt đen'], answer: 0, hint: 'Nốt tròn dài 4 phách, nốt đen dài 1 phách.' },
      { id: 'set', kind: 'set-note', skill: 'duration', start: { midi: 67, duration: 'q', spelling: 'sharp' }, clef: 'treble', target: { duration: 'h' }, hidden: false, title: 'Tạo nốt 2 phách', say: 'Hãy đổi nốt này thành nốt dài hai phách.', hint: 'Nốt trắng dài hai phách. Bấm → một lần.' },
      {
        id: 'rest',
        kind: 'observe',
        title: 'Dấu lặng',
        say: 'Dấu lặng cho biết chỗ im lặng. Lặng cũng có trường độ như nốt nhạc.',
        illustrations: [{ type: 'staff', piece: bar('R/w | R/h R/h | R R R R'), hideNames: true, caption: 'Lặng tròn · Lặng trắng · Lặng đen' }],
      },
    ],
  },
  {
    id: 'intro-5',
    number: '0.5',
    title: 'Khoá Sol và khoá Fa',
    icon: '𝄞',
    summary: 'Vai trò của khoá, hệ hai khuông',
    steps: [
      {
        id: 'treble',
        kind: 'observe',
        title: 'Khoá Sol',
        say: 'Khoá Sol xác định nốt Sol nằm trên dòng thứ hai.',
        illustrations: [{ type: 'staff', piece: bar('G4/w'), listen: true, hideNames: true, zoom: 2, caption: 'Sol 4 trên dòng 2' }],
      },
      {
        id: 'bass',
        kind: 'observe',
        title: 'Khoá Fa',
        say: 'Khoá Fa xác định nốt Fa nằm trên dòng thứ tư.',
        illustrations: [{ type: 'staff', piece: bar('F3/w', 'bass', { hand: 'left' }), listen: true, hideNames: true, zoom: 2, caption: 'Fa 3 trên dòng 4' }],
      },
      { id: 'compare', kind: 'clef-compare', midis: [60, 57, 64], title: 'Cùng một nốt, hai khoá', say: 'Chọn khoá Sol hoặc khoá Fa. Âm không đổi, nhưng vị trí trên khuông đổi theo khoá.' },
      {
        id: 'grand',
        kind: 'observe',
        title: 'Hệ hai khuông',
        say: 'Đàn piano thường dùng hai khuông: khoá Sol ở trên cho tay phải, khoá Fa ở dưới cho tay trái.',
        illustrations: [{ type: 'staff', piece: bar('C4/w', 'grand', { accompaniment: 'C4/w' }), hideNames: true, caption: 'Đô giữa trên cả hai khuông' }],
      },
      {
        id: 'symbol',
        kind: 'choice',
        skill: 'clef',
        title: 'Đâu là khoá Fa?',
        say: 'Hình nào có khoá Fa?',
        options: ['Hình 1', 'Hình 2'],
        optionImages: [
          { type: 'staff', piece: bar('C5/w'), hideNames: true },
          { type: 'staff', piece: bar('C3/w', 'bass', { hand: 'left' }), hideNames: true },
        ],
        answer: 1,
        hint: 'Khoá Fa có hình giống dấu phẩy lớn và hai chấm.',
      },
      { id: 'find', kind: 'set-note', skill: 'clef', start: { midi: 60, duration: 'q', spelling: 'sharp' }, clef: 'bass', target: { midi: 53 }, hidden: true, title: 'Nghe và tìm nốt mẫu', say: 'Trên khoá Fa: nghe âm mẫu rồi dùng mũi tên tìm đúng nốt.', hint: 'Âm mẫu thấp hơn nốt đang hiện. Thử đi xuống.' },
    ],
  },
  {
    id: 'intro-6',
    number: '0.6',
    title: 'Nốt nhạc và phím đàn',
    icon: '🎵',
    summary: 'Đô giữa C4, Rê D4, Mi E4, Fa F4, Sol G4',
    steps: [
      { id: 'c4', kind: 'key-seq', ...KEYS, sequence: [60], staff: true, lit: true, listen: true, skill: 'keys', title: 'Đô giữa – C4', say: 'Đây là Đô giữa, viết là C4. Nghe rồi chơi lại nhé.' },
      { id: 'd4', kind: 'key-seq', ...KEYS, sequence: [62], staff: true, lit: true, listen: true, skill: 'keys', title: 'Rê – D4', say: 'Nốt Rê ở ngay trên Đô, viết là D4.' },
      { id: 'e4', kind: 'key-seq', ...KEYS, sequence: [64], staff: true, lit: true, listen: true, skill: 'keys', title: 'Mi – E4', say: 'Nốt Mi nằm trên dòng một, viết là E4.' },
      { id: 'f4', kind: 'key-seq', ...KEYS, sequence: [65], staff: true, lit: true, listen: true, skill: 'keys', title: 'Fa – F4', say: 'Nốt Fa nằm trong khe một, viết là F4.' },
      { id: 'g4', kind: 'key-seq', ...KEYS, sequence: [67], staff: true, lit: true, listen: true, skill: 'keys', title: 'Sol – G4', say: 'Nốt Sol nằm trên dòng hai, viết là G4.' },
      { id: 'chain', kind: 'key-seq', ...KEYS, sequence: [60, 62, 64, 62, 60], staff: true, lit: true, listen: true, skill: 'replay', title: 'Đô – Rê – Mi – Rê – Đô', say: 'Giờ hãy chơi cả chuỗi: Đô, Rê, Mi, Rê, Đô.' },
    ],
  },
  {
    id: 'intro-7',
    number: '0.7',
    title: 'Thử thách nhập môn',
    icon: '🏆',
    summary: 'Chín nhiệm vụ có chấm điểm; đạt từ 70%',
    steps: [
      { id: 't-staff', kind: 'staff-tap', skill: 'staff', title: 'Dòng và khe', say: 'Chạm đúng vị trí được hỏi.', rounds: [{ prompt: 'Chạm vào dòng 4', target: { kind: 'line', number: 4 } }, { prompt: 'Chạm vào khe 2', target: { kind: 'space', number: 2 } }], hint: 'Đếm từ dưới lên.' },
      { id: 't-pitch', kind: 'choice', skill: 'pitch', title: 'Phân biệt cao độ', say: 'Nốt nào thấp hơn?', illustration: { type: 'staff', piece: bar('B4/h E4/h'), hideNames: true, zoom: 2, caption: 'Hai nốt' }, options: ['Nốt thứ nhất', 'Nốt thứ hai'], answer: 1, hint: 'Nốt nằm thấp hơn trên khuông có âm thấp hơn.' },
      { id: 't-duration', kind: 'set-note', skill: 'duration', start: { midi: 64, duration: 'q', spelling: 'sharp' }, clef: 'treble', target: { duration: 'w' }, hidden: false, title: 'Phân biệt trường độ', say: 'Đổi thành nốt dài bốn phách.', hint: 'Nốt tròn dài bốn phách. Bấm → hai lần.' },
      { id: 't-do', kind: 'find-keys', ...KEYS, targets: [48, 60, 72], match: 'any', skill: 'keys', title: 'Tìm phím Đô', say: 'Nhấn một phím Đô bất kỳ.', hint: 'Phím trắng bên trái nhóm 2 phím đen.' },
      {
        id: 't-clef',
        kind: 'choice',
        skill: 'clef',
        title: 'Nhận diện khoá nhạc',
        say: 'Hình nào có khoá Sol?',
        options: ['Hình 1', 'Hình 2'],
        optionImages: [
          { type: 'staff', piece: bar('G4/w'), hideNames: true },
          { type: 'staff', piece: bar('F3/w', 'bass', { hand: 'left' }), hideNames: true },
        ],
        answer: 0,
        hint: 'Khoá Sol uốn quanh dòng thứ hai.',
      },
      { id: 't-read', kind: 'key-seq', ...KEYS, sequence: [64], staff: true, lit: false, listen: false, skill: 'keys', title: 'Chơi nốt theo khuông', say: 'Nhìn nốt trên khuông rồi nhấn đúng phím.', hint: 'Nốt trên dòng 1 là Mi.' },
      { id: 't-compare', kind: 'choice', skill: 'compare', title: 'So sánh hai nốt', say: 'Nốt thứ hai so với nốt thứ nhất thì sao?', illustration: { type: 'staff', piece: bar('C5 C5/h R'), hideNames: true, zoom: 2, caption: 'Hai nốt' }, options: ['Dài gấp đôi', 'Ngắn bằng một nửa', 'Dài bằng nhau'], answer: 0, hint: 'Nốt đen 1 phách, nốt trắng 2 phách.' },
      { id: 't-ear', kind: 'set-note', skill: 'ear-pitch', start: { midi: 60, duration: 'q', spelling: 'sharp' }, clef: 'treble', target: { midi: 67 }, hidden: true, title: 'Nghe và tìm nốt', say: 'Nghe âm mẫu rồi tìm đúng nốt.', hint: 'Âm mẫu cao hơn Đô. Thử đi lên.' },
      { id: 't-melody', kind: 'key-seq', ...KEYS, sequence: [60, 62, 64, 65, 67], staff: true, lit: false, listen: true, skill: 'replay', title: 'Chơi một giai điệu ngắn', say: 'Nghe mẫu rồi chơi lại giai điệu trên khuông.', hint: 'Năm nốt đi lên liền bậc từ Đô.' },
    ],
  },
];

export const INTRO_LESSON_IDS = INTRO_LESSONS.map((l) => l.id);
export const FINAL_LESSON_ID = 'intro-7';

export function findIntroLesson(id: string): IntroLesson | undefined {
  return INTRO_LESSONS.find((l) => l.id === id);
}

export function scoredStepIds(lesson: IntroLesson): string[] {
  return lesson.steps.filter((s) => s.skill).map((s) => s.id);
}

/** Bậc (so với dòng 1) của một dòng / khe. */
export function staffTargetStep(t: StaffTarget): number {
  return t.kind === 'line' ? (t.number - 1) * 2 : t.number * 2 - 1;
}

export function exploreGoalReached(goal: ExploreGoal, counts: Required<ExploreGoal>): boolean {
  return counts.ups >= (goal.ups ?? 0) && counts.downs >= (goal.downs ?? 0) && counts.lefts >= (goal.lefts ?? 0) && counts.rights >= (goal.rights ?? 0);
}

export function setNoteReached(target: { midi?: number; duration?: BasicDuration }, note: ToolNote): boolean {
  return (target.midi === undefined || target.midi === note.midi) && (target.duration === undefined || target.duration === note.duration);
}

/** Mọi câu cô giáo đọc của chương — script `npm run voice` thu sẵn. */
export function introVoiceTexts(): string[] {
  return INTRO_LESSONS.flatMap((l) => l.steps.flatMap((s) => [s.say, ...(s.kids ? [s.kids] : [])]));
}
