/** Thử thách tương tác: 10 loại nhiệm vụ. Gợi ý từng bước, sai không bị trừ điểm mà chỉ mất sao. */
import { DURATION_BEATS } from '../lessons/types';
import type { Random } from '../games/random';
import { DURATION_LADDER, durationLabel, type BasicDuration, type ToolNote } from './note';
import { stepPitch, VI_NOTE_NAME, spellMidi, viName } from './pitch';

export type ChallengeKind = 'up-two' | 'down-three' | 'quarter-to-half' | 'whole-to-eighth' | 'make-g4-half' | 'same-pitch' | 'b-double' | 'ear-find' | 'build-three' | 'play-melody';

export const CHALLENGE_KINDS: readonly ChallengeKind[] = ['up-two', 'down-three', 'quarter-to-half', 'whole-to-eighth', 'make-g4-half', 'same-pitch', 'b-double', 'ear-find', 'build-three', 'play-melody'];

/** Lý thuyết (thao tác trên công cụ) khác luyện đàn (phải chơi trên đàn). */
export type ChallengeGoal = 'theory' | 'practice';
export type ChallengeLayout = 'single' | 'pair' | 'ear' | 'slots' | 'play';

export interface Challenge {
  kind: ChallengeKind;
  goal: ChallengeGoal;
  layout: ChallengeLayout;
  prompt: string;
  a: ToolNote;
  b?: ToolNote;
  /** Đáp án: nốt / chuỗi nốt. Ở `ear` không được hiển thị. */
  target: ToolNote[];
  hints: string[];
}

export interface ChallengeAnswer {
  a?: ToolNote;
  b?: ToolNote;
  slots?: readonly ToolNote[];
  playedOk?: boolean;
}

function pick<T>(xs: readonly T[], rng: Random): T {
  return xs[Math.floor(rng() * xs.length)];
}

const WHITE = [60, 62, 64, 65, 67, 69, 71, 72];
const n = (midi: number, duration: BasicDuration = 'q'): ToolNote => ({ midi, duration, spelling: 'sharp' });
const viOf = (midi: number) => viName(spellMidi(midi));

function steps(midi: number, count: number, dir: 1 | -1): number {
  let m = midi;
  for (let i = 0; i < count; i++) m = stepPitch(m, dir);
  return m;
}

export function makeChallenge(kind: ChallengeKind, rng: Random): Challenge {
  switch (kind) {
    case 'up-two': {
      const a = n(pick(WHITE.slice(0, 5), rng));
      const t = n(steps(a.midi, 2, 1));
      return { kind, goal: 'theory', layout: 'single', a, target: [t], prompt: 'Đưa nốt lên cao hai bậc.', hints: ['Bấm ↑ để nốt đi lên một bậc.', 'Bấm ↑ đúng hai lần.', `Nốt cần tới là ${viOf(t.midi)}.`] };
    }
    case 'down-three': {
      const a = n(pick(WHITE.slice(3), rng));
      const t = n(steps(a.midi, 3, -1));
      return { kind, goal: 'theory', layout: 'single', a, target: [t], prompt: 'Đưa nốt xuống thấp ba bậc.', hints: ['Bấm ↓ để nốt đi xuống một bậc.', 'Bấm ↓ đúng ba lần.', `Nốt cần tới là ${viOf(t.midi)}.`] };
    }
    case 'quarter-to-half': {
      const a = n(pick(WHITE, rng), 'q');
      return { kind, goal: 'theory', layout: 'single', a, target: [{ ...a, duration: 'h' }], prompt: 'Chuyển nốt đen thành nốt trắng.', hints: ['Nốt trắng dài hơn nốt đen.', 'Bấm → một lần.'] };
    }
    case 'whole-to-eighth': {
      const a = n(pick(WHITE, rng), 'w');
      return { kind, goal: 'theory', layout: 'single', a, target: [{ ...a, duration: '8' }], prompt: 'Chuyển nốt tròn thành nốt móc đơn.', hints: ['Nốt móc đơn ngắn hơn nốt tròn rất nhiều.', 'Bấm ← ba lần: tròn → trắng → đen → móc đơn.'] };
    }
    case 'make-g4-half': {
      const a = n(60, pick(['q', 'w'] as const, rng));
      return { kind, goal: 'theory', layout: 'single', a, target: [n(67, 'h')], prompt: `Tạo nốt ${VI_NOTE_NAME.G} 4, trường độ hai phách.`, hints: ['Dùng ↑ ↓ để tới nốt Sol, rồi ← → để đổi hình nốt.', 'Hai phách là nốt trắng.', 'Từ Đô 4 bấm ↑ bốn lần sẽ tới Sol 4.'] };
    }
    case 'same-pitch': {
      const x = pick(WHITE, rng);
      const y = pick(WHITE.filter((m) => m !== x), rng);
      return { kind, goal: 'theory', layout: 'pair', a: n(x), b: n(y), target: [n(x)], prompt: 'Làm cho hai nốt có cùng cao độ (chỉnh nốt B).', hints: ['Nhìn hai phím đàn được tô màu.', `Đưa B về ${viOf(x)}.`] };
    }
    case 'b-double': {
      const d = pick(DURATION_LADDER.slice(0, -1), rng);
      const m = pick(WHITE, rng);
      const dbl = DURATION_LADDER[DURATION_LADDER.indexOf(d) + 1];
      const start = pick(DURATION_LADDER.filter((x) => x !== dbl), rng);
      return { kind, goal: 'theory', layout: 'pair', a: n(m, d), b: n(m, start), target: [n(m, dbl)], prompt: 'Tạo nốt B dài gấp đôi nốt A (chỉnh nốt B).', hints: ['Nhìn số phách của nốt A.', `Nốt B cần ${String(DURATION_BEATS[dbl]).replace('.', ',')} phách.`, `Đó là ${durationLabel(dbl).toLowerCase()}.`] };
    }
    case 'ear-find': {
      const t = n(pick(WHITE, rng));
      const s = n(pick(WHITE.filter((m) => m !== t.midi), rng));
      return { kind, goal: 'theory', layout: 'ear', a: s, target: [t], prompt: 'Nghe âm mẫu rồi tìm đúng nốt.', hints: [`Âm mẫu ${t.midi > s.midi ? 'cao hơn' : 'thấp hơn'} nốt đang hiện.`, `Âm mẫu là ${viOf(t.midi)}.`] };
    }
    case 'build-three': {
      const seq = Array.from({ length: 3 }, () => pick(WHITE.slice(0, 5), rng));
      const durs = Array.from({ length: 3 }, () => pick(['q', 'h'] as const, rng));
      const target = seq.map((m, i) => n(m, durs[i]));
      const words = target.map((t) => `${viOf(t.midi)} ${durationLabel(t.duration as BasicDuration).toLowerCase().replace('nốt ', '')}`);
      return { kind, goal: 'theory', layout: 'slots', a: n(60), target, prompt: `Tạo giai điệu ba nốt: ${words.join(' → ')}.`, hints: ['Chọn từng ô rồi dùng bốn phím mũi tên.', 'Đổi cao độ trước, trường độ sau.'] };
    }
    case 'play-melody': {
      const seq = pick([[60, 62, 64], [64, 62, 60], [60, 64, 67], [67, 65, 64]], rng).map((m) => n(m));
      return { kind, goal: 'practice', layout: 'play', a: seq[0], target: seq, prompt: 'Chơi lại giai điệu này bằng đàn.', hints: ['Nhìn phím được tô sáng.', 'Chơi từng nốt, không cần vội.'] };
    }
  }
}

export function checkChallenge(c: Challenge, ans: ChallengeAnswer): boolean {
  const same = (x: ToolNote | undefined, t: ToolNote, field: 'midi' | 'duration' | 'both') =>
    !!x && (field === 'duration' ? x.duration === t.duration : field === 'midi' ? x.midi === t.midi : x.midi === t.midi && x.duration === t.duration);
  const t = c.target[0];
  switch (c.kind) {
    case 'up-two':
    case 'down-three':
    case 'ear-find':
      return same(ans.a, t, 'midi');
    case 'quarter-to-half':
    case 'whole-to-eighth':
      return same(ans.a, t, 'both');
    case 'make-g4-half':
      return same(ans.a, t, 'both');
    case 'same-pitch':
      return same(ans.b, t, 'midi');
    case 'b-double':
      return same(ans.b, t, 'duration');
    case 'build-three':
      return ans.slots?.length === c.target.length && c.target.every((x, i) => same(ans.slots![i], x, 'both'));
    case 'play-melody':
      return ans.playedOk === true;
  }
}

/** Không phạt nặng: 3 sao khi đúng lần đầu không gợi ý, tối thiểu luôn 1 sao khi hoàn thành. */
export function challengeStars(wrongTries: number, hintsUsed: number): 1 | 2 | 3 {
  const cost = wrongTries + hintsUsed;
  return cost === 0 ? 3 : cost <= 2 ? 2 : 1;
}
