import { describe, expect, it } from 'vitest';
import { LESSONS } from '../lessons/library';
import { DURATION_BEATS, isAccompanimentMidi } from '../lessons/types';
import { accompanimentByNote } from '../lessons/types';
import {
  distinctStepGuides,
  hasHandChoice,
  hasLeadIn,
  isLeadInAccompanimentMidi,
  isOtherHandMidi,
  leftHandOfSteps,
  leftHandSteps,
  melodyStepExtras,
  practiceTrack,
  resultsOnScore,
  stepGuide,
  stepIndexAtBeat,
} from './handPractice';
import { PracticeEngine, DEFAULT_PRACTICE_CONFIG } from './PracticeEngine';
import { listenPlanAtBeat } from './listenSample';

const lesson = (id: string) => LESSONS.find((l) => l.id === id)!;
const romance = lesson('song-romance-2-hands');
const elise = lesson('song-fur-elise-2-hands');
const ode = lesson('song-ode-to-joy-2-hands');
const twinkle = lesson('song-twinkle');

describe('chọn tay — dòng tập', () => {
  it('chỉ bài có phần đệm mới cho chọn tay; bài một tay luôn là "both", giữ nguyên nốt', () => {
    expect(hasHandChoice(romance)).toBe(true);
    expect(hasHandChoice(twinkle)).toBe(false);
    const t = practiceTrack(twinkle, 'left', true)!;
    expect(t.hand).toBe('both');
    expect(t.steps.map((s) => s.midis[0])).toEqual(twinkle.notes.map((n) => n.midi));
  });

  it('tay phải / hai tay: bước = nốt giai điệu, scoreIndex trùng chỉ số nốt', () => {
    for (const hand of ['right', 'both'] as const) {
      const t = practiceTrack(elise, hand, true)!;
      expect(t.hand).toBe(hand);
      expect(t.staff).toBe('melody');
      expect(t.steps).toHaveLength(elise.notes.length);
      expect(t.steps.every((s, i) => s.scoreIndex === i)).toBe(true);
    }
  });

  it('tay trái: mỗi nốt / hợp âm đệm là một bước, bỏ dấu lặng, phách bắt đầu đúng', () => {
    const t = practiceTrack(elise, 'left', false)!;
    expect(t.staff).toBe('accompaniment');
    const nonRest = elise.accompaniment!.filter((c) => c.midis.length > 0);
    expect(t.steps).toHaveLength(nonRest.length);
    // Ô lấy đà (R/8) + ô 1 (R/qd) chỉ có tay phải → nốt đệm đầu tiên (A2) ở phách 0.5 + 1.5 = 2, chỉ số 2 trong phần đệm.
    expect(t.steps[0]).toMatchObject({ midis: [45], startBeat: 2, scoreIndex: 2 });
    // Trường độ cho Theo nhịp: cộng lại đúng tới hết bài.
    const end = elise.notes.reduce((b, n) => b + DURATION_BEATS[n.duration], 0);
    const last = t.steps[t.steps.length - 1];
    expect(last.startBeat + last.beats).toBeCloseTo(end, 9);
    t.steps.slice(0, -1).forEach((s, k) => expect(s.startBeat + s.beats).toBeCloseTo(t.steps[k + 1].startBeat, 9));
  });

  it('tay trái + micro: bỏ hợp âm (micro chỉ nhận một nốt), đếm số hợp âm bị bỏ', () => {
    const full = practiceTrack(ode, 'left', false)!;
    const mic = practiceTrack(ode, 'left', true)!;
    expect(full.steps.some((s) => s.midis.length === 3)).toBe(true);
    expect(mic.steps.every((s) => s.midis.length === 1)).toBe(true);
    expect(mic.skippedChords).toBe(full.steps.filter((s) => s.midis.length > 1).length);
    expect(mic.steps.length + mic.skippedChords).toBe(full.steps.length);
  });

  it('tay trái toàn hợp âm + micro → không tập được (undefined)', () => {
    const allChords = { ...romance, accompaniment: romance.accompaniment!.filter((c) => c.midis.length > 1) };
    expect(leftHandSteps(allChords, true).steps).toHaveLength(0);
    expect(practiceTrack(allChords, 'left', true)).toBeUndefined();
    expect(practiceTrack(allChords, 'left', false)!.hand).toBe('left');
  });

  it('lọc nốt tay kia: tay trái bỏ nốt giai điệu, tay phải bỏ nốt đệm', () => {
    expect(isOtherHandMidi(elise, 'left', 76)).toBe(true); // E5
    expect(isOtherHandMidi(elise, 'left', 45)).toBe(false); // A2
    expect(isOtherHandMidi(elise, 'right', 45)).toBe(true);
    expect(isOtherHandMidi(elise, 'right', 76)).toBe(false);
    expect(isAccompanimentMidi(elise, 45)).toBe(true);
    expect(isOtherHandMidi(twinkle, 'left', 60)).toBe(false);
  });

  it('kết quả theo bước → theo nốt trên khuông', () => {
    const t = practiceTrack(elise, 'left', false)!;
    const out = resultsOnScore(t, ['correct', 'wrong'], elise.accompaniment!.length, 'pending');
    expect(out[0]).toBe('pending'); // dấu lặng ô lấy đà
    expect(out[t.steps[0].scoreIndex]).toBe('correct');
    expect(out[t.steps[1].scoreIndex]).toBe('wrong');
    expect(out.filter((r) => r !== 'pending')).toHaveLength(2);
  });

  it('nghe mẫu khi tập tay trái: phát từ đầu ô nhịp chứa nốt đệm, con trỏ theo bước tay trái', () => {
    const t = practiceTrack(elise, 'left', false)!;
    const k = 5;
    const plan = listenPlanAtBeat(elise, t.steps[k].startBeat);
    expect(plan.fromBeat).toBeLessThanOrEqual(t.steps[k].startBeat);
    expect(stepIndexAtBeat(t.steps, t.steps[k].startBeat)).toBe(k);
    expect(stepIndexAtBeat(t.steps, t.steps[k].startBeat + 1e-3)).toBe(k);
    expect(stepIndexAtBeat(t.steps, 0)).toBe(0);
  });
});

describe('khối "Cần đánh" từng bước', () => {
  const k545 = lesson('rep-sonata-k545');
  const tracks = (l: typeof k545) => (['both', 'right', 'left'] as const).map((h) => practiceTrack(l, h, false)!);

  it('hai tay: giai điệu + tay trái của đúng bước', () => {
    const track = practiceTrack(romance, 'both', false)!;
    const left = accompanimentByNote(romance)!;
    const g = stepGuide(romance, track, left, 0)!;
    expect(g.midi).toBe(track.steps[0].midis[0]);
    expect(g.pitch).toBe(romance.notes[0].pitch);
    expect(g.left).toBe(left[0]);
    expect(g.chord).toBeUndefined();
  });

  it('tay trái: bước hợp âm có `chord`, tay luôn là trái; hết bài → không có', () => {
    const track = practiceTrack(romance, 'left', false)!;
    const g = stepGuide(romance, track, undefined, 0)!;
    expect(g.hand).toBe('left');
    expect(g.chord).toBe(track.steps[0]);
    expect(stepGuide(romance, track, undefined, track.steps.length)).toBeUndefined();
  });

  it('bài một tay không ghi ngón: không nhắc tay', () => {
    const noFingers = { ...twinkle, hand: 'right' as const, notes: twinkle.notes.map((n) => ({ ...n, finger: undefined })) };
    const track = practiceTrack(noFingers, 'both', false)!;
    expect(stepGuide(noFingers, track, undefined, 0)!.hand).toBeUndefined();
  });

  it('danh sách chừa chỗ gồm đủ mọi khối của mọi bước (không bỏ sót bước rộng nhất), không trùng', () => {
    for (const l of [romance, elise, k545]) {
      for (const track of tracks(l)) {
        const left = track.hand === 'both' ? accompanimentByNote(l) : undefined;
        const guides = distinctStepGuides(l, track, left);
        const shape = (g: NonNullable<ReturnType<typeof stepGuide>>) => JSON.stringify([g.pitch ?? g.midi, g.finger, g.hand, g.left?.pitches, g.left?.fingers, g.left?.held, g.chord?.pitches, g.chord?.fingers]);
        const shapes = guides.map(shape);
        expect(new Set(shapes).size).toBe(shapes.length);
        track.steps.forEach((_, i) => expect(shapes).toContain(shape(stepGuide(l, track, left, i)!)));
        expect(guides.length).toBeLessThanOrEqual(track.steps.length);
      }
    }
  });
});

describe('chọn tay — bài hai tay thay phiên', () => {
  const echo = lesson('bh-echo');

  it.each(['bh-echo', 'bh-parallel', 'bh-hot-cross-buns', 'bh-relay', 'bh-ode-to-joy'])('%s: chọn được tay, hai tay giữ nguyên mọi nốt', (id) => {
    const l = lesson(id);
    expect(hasHandChoice(l)).toBe(true);
    expect(practiceTrack(l, 'both', true)!.steps).toHaveLength(l.notes.length);
    const right = practiceTrack(l, 'right', true)!;
    const left = practiceTrack(l, 'left', true)!;
    expect(right.steps.length + left.steps.length).toBe(l.notes.length);
    expect(left.skippedChords).toBe(0);
    // Hai tay không chồng tầm: nốt tay kia luôn bị bỏ qua, không tính sai.
    expect(left.steps.every((s) => isOtherHandMidi(l, 'right', s.midis[0]))).toBe(true);
    expect(right.steps.every((s) => isOtherHandMidi(l, 'left', s.midis[0]))).toBe(true);
  });

  it('chỉ các nốt của tay đó, trỏ đúng nốt trên khuông, phách giữ nguyên; trường độ tới bước kế', () => {
    const right = practiceTrack(echo, 'right', false)!;
    const left = practiceTrack(echo, 'left', false)!;
    expect(right.staff).toBe('melody');
    expect(left.staff).toBe('melody');
    expect(right.steps.every((s) => echo.notes[s.scoreIndex].hand === 'right')).toBe(true);
    expect(left.steps.every((s) => echo.notes[s.scoreIndex].hand === 'left')).toBe(true);
    // Ô 1 tay phải, ô 2 tay trái: nốt tay trái đầu tiên ở phách 4, nốt tay phải cuối ô 1 (trắng, phách 2) kéo tới ô 3 (phách 8).
    expect(left.steps[0]).toMatchObject({ midis: [48], startBeat: 4, scoreIndex: 3, fingers: [5] });
    expect(right.steps[2]).toMatchObject({ midis: [64], startBeat: 2, beats: 6 });
    const last = left.steps[left.steps.length - 1];
    expect(last.startBeat + last.beats).toBe(32);
  });

  it('mỗi nốt đúng sang một bước; hết nốt của tay đó là xong bài', () => {
    const left = practiceTrack(echo, 'left', true)!;
    const engine = new PracticeEngine(
      left.steps.map((s) => s.midis[0]),
      { ...DEFAULT_PRACTICE_CONFIG, twoHands: true },
      left.steps.map((s) => s.midis.slice(1)),
    );
    left.steps.forEach((s, i) => engine.handleNote(s.midis[0], 1000 + i * 500));
    expect(engine.getState()).toMatchObject({ status: 'finished', correct: left.steps.length, wrong: 0 });
  });
});

describe('chọn tay — PracticeEngine với dòng tay trái', () => {
  /** Engine như màn Luyện tập: nốt thấp nhất là nốt chính, các nốt còn lại của hợp âm là phần phụ. */
  const leftEngine = (singleNotesOnly: boolean) => {
    const t = practiceTrack(ode, 'left', singleNotesOnly)!;
    const engine = new PracticeEngine(
      t.steps.map((s) => s.midis[0]),
      { ...DEFAULT_PRACTICE_CONFIG, twoHands: true },
      t.steps.map((s) => s.midis.slice(1)),
    );
    return { t, engine };
  };

  it('hợp âm: đánh đủ ba nốt (thứ tự bất kỳ) mới sang bước, mỗi sự kiện tối đa một bước', () => {
    const { t, engine } = leftEngine(false);
    const [c, e, g] = t.steps[0].midis; // C3+E3+G3
    expect(engine.handleNote(g, 1000)).toBe('partial');
    expect(engine.handleNote(c, 1200)).toBe('partial');
    expect(engine.getState().index).toBe(0);
    expect(engine.handleNote(e, 1400)).toBe('correct');
    expect(engine.getState().index).toBe(1);
  });

  it('micro (nốt đơn): mỗi nốt đúng sang một bước, sai giữ nguyên', () => {
    const { t, engine } = leftEngine(true);
    expect(engine.handleNote(t.steps[0].midis[0] + 1, 1000)).toBe('wrong');
    expect(engine.getState().index).toBe(0);
    expect(engine.handleNote(t.steps[0].midis[0], 1500)).toBe('correct');
    expect(engine.handleNote(t.steps[1].midis[0], 1550)).toBe('ignored'); // sát lần chuyển nốt
    expect(engine.getState().index).toBe(1);
  });
});


describe('dấu lặng tay phải (Canon in D trung cấp: 4 ô dạo đầu chỉ tay trái)', () => {
  const canon = lesson('song-canon-in-d-intermediate');
  const restCount = canon.notes.filter((n) => n.rest).length;
  const midiOf = (p: string) => canon.accompaniment!.flatMap((c) => c.pitches.map((x, i) => [x, c.midis[i]] as const)).find(([x]) => x === p)![1];

  it('dấu lặng không là bước: bước 1 là Fa#5 ở ô 5 (phách 16); bước trước dấu lặng kéo tới bước kế; tổng phách giữ nguyên', () => {
    expect(hasLeadIn(canon)).toBe(true);
    expect(hasLeadIn(romance)).toBe(false);
    for (const hand of ['both', 'right'] as const) {
      const t = practiceTrack(canon, hand, false)!;
      expect(t.steps).toHaveLength(canon.notes.length - restCount);
      expect(t.steps.every((s) => s.midis[0] >= 0 && !canon.notes[s.scoreIndex].rest)).toBe(true);
      expect(t.steps[0]).toMatchObject({ pitches: ['F#5'], startBeat: 16, scoreIndex: 4 });
      // Ô 20: Rê4 Rê5 Đô#5 + lặng đen → Đô#5 kéo hai phách tới Fa#5 ô 21.
      const cs = t.steps.findIndex((s) => s.startBeat === 19 * 4 + 2);
      expect(t.steps[cs]).toMatchObject({ pitches: ['C#5'], beats: 2 });
      const total = canon.notes.reduce((b, n) => b + DURATION_BEATS[n.duration], 0);
      expect(t.steps[0].startBeat + t.steps.reduce((b, s) => b + s.beats, 0)).toBeCloseTo(total, 9);
    }
    // Bài không có dấu lặng: dòng tập như cũ (mỗi nốt một bước, trường độ đúng nốt).
    const r = practiceTrack(romance, 'right', false)!;
    expect(r.steps.map((s) => s.beats)).toEqual(romance.notes.map((n) => DURATION_BEATS[n.duration]));
  });

  it('tay trái theo bước: đoạn dạo đầu không gán cho bước nào; bước 1 chỉ chờ nốt rải của ô 5', () => {
    const t = practiceTrack(canon, 'both', false)!;
    const byNote = accompanimentByNote(canon)!;
    const lead = canon.notes.findIndex((n) => !n.rest);
    expect(lead).toBe(4);
    canon.notes.forEach((n, i) => n.rest && expect(byNote[i].midis).toEqual([]));
    const left = leftHandOfSteps(t, byNote)!;
    expect(left).toHaveLength(t.steps.length);
    expect(left[0].pitches).toEqual(['D3', 'F#3', 'A3', 'D4']);
    const extras = melodyStepExtras(canon, t.steps, left, true)!;
    expect(extras).toHaveLength(t.steps.length);
    // Ô 9: quãng ba Rê5 + Fa#5 → Rê5 là nốt hoà âm của bước.
    const k = t.steps.findIndex((s) => s.startBeat === 8 * 4);
    expect(extras[k]).toContain(canon.notes[t.steps[k].scoreIndex].harmony![0].midi);
    expect(stepGuide(canon, t, left, 0)).toMatchObject({ pitch: 'F#5', finger: 4, left: { pitches: ['D3', 'F#3', 'A3', 'D4'] } });
  });

  it('Chờ nốt hai tay: đánh theo ô dạo đầu không tính sai, rồi chơi trọn bài chỉ chờ nốt tay phải + tay trái từng bước', () => {
    const t = practiceTrack(canon, 'both', false)!;
    const left = leftHandOfSteps(t, accompanimentByNote(canon))!;
    const engine = new PracticeEngine(
      t.steps.map((s) => s.midis[0]),
      { ...DEFAULT_PRACTICE_CONFIG, twoHands: true },
      melodyStepExtras(canon, t.steps, left, true),
    );
    let time = 1000;
    const play = (midi: number) => {
      time += 200;
      // Như màn Luyện tập: nốt tay trái của đoạn dạo đầu bỏ trước khi vào engine.
      if (isLeadInAccompanimentMidi(canon, engine.getState(), midi)) return 'lead-in';
      return engine.handleNote(midi, time);
    };
    // 4 ô dạo đầu (32 nốt rải): không nốt nào bị tính sai, chưa chuyển bước.
    const intro = canon.accompaniment!.slice(0, 32).flatMap((c) => c.midis);
    intro.forEach(play);
    expect(engine.getState()).toMatchObject({ index: 0, wrong: 0, melodyDone: false });
    // Nốt tay phải sai vẫn là sai.
    expect(play(midiOf('A2') + 100)).toBe('wrong');
    // Chơi đúng từng bước tới hết bài.
    t.steps.forEach((s, i) => {
      expect(engine.getState().index).toBe(i);
      for (const m of [...left[i].midis, ...(canon.notes[s.scoreIndex].harmony ?? []).map((h) => h.midi), s.midis[0]]) play(m);
    });
    expect(engine.getState().status).toBe('finished');
    expect(engine.getState().wrong).toBe(1);
  });

  it('Chờ nốt hai tay, chơi theo thứ tự thời gian như bản in (cả dạo đầu): không nốt nào bị tính sai', () => {
    // Ô 1 dạo đầu rải đúng Rê3 Fa#3 La3 Rê4 như bước 1 (ô 5): trước đây bước 1 đủ tay trái từ ô dạo đầu,
    // đánh Fa#5 là sang bước ngay → Fa#3, Rê4, La3 của ô 5 rơi sang bước sau thành 3 lỗi sai.
    const events: { beat: number; midi: number; left: boolean }[] = [];
    let beat = 0;
    for (const n of canon.notes) {
      if (!n.rest) for (const midi of [n.midi, ...(n.harmony ?? []).map((h) => h.midi)]) events.push({ beat, midi, left: false });
      beat += DURATION_BEATS[n.duration];
    }
    beat = 0;
    for (const c of canon.accompaniment!) {
      for (const midi of c.midis) events.push({ beat, midi, left: true });
      beat += DURATION_BEATS[c.duration];
    }
    for (const leftFirst of [true, false]) {
      const sorted = [...events].sort((a, b) => a.beat - b.beat || (a.left === leftFirst ? -1 : 1) - (b.left === leftFirst ? -1 : 1));
      const t = practiceTrack(canon, 'both', false)!;
      const left = leftHandOfSteps(t, accompanimentByNote(canon))!;
      const engine = new PracticeEngine(t.steps.map((s) => s.midis[0]), { ...DEFAULT_PRACTICE_CONFIG, twoHands: true }, melodyStepExtras(canon, t.steps, left, true));
      let time = 1000;
      const outcomes = sorted.map(({ midi }) => {
        time += 300;
        // Như màn Luyện tập.
        if (isLeadInAccompanimentMidi(canon, engine.getState(), midi)) {
          engine.leadInNote(midi);
          return 'lead-in';
        }
        return engine.handleNote(midi, time);
      });
      expect(outcomes).not.toContain('wrong');
      expect(engine.getState()).toMatchObject({ status: 'finished', wrong: 0 });
    }
  });

  it('tay trái đúng bản in (Rê4 / Si3 ở ô 1–12) vẫn tách được khỏi tay phải theo ô đang tập', () => {
    const D4 = 62;
    const B3 = 59;
    // Ô 1 / ô 2: nốt rải thứ tư như bản in.
    expect(canon.accompaniment!.slice(0, 4).map((c) => c.pitches[0])).toEqual(['D3', 'F#3', 'A3', 'D4']);
    expect(canon.accompaniment![11].pitches).toEqual(['B3']);
    // Ô 5 (tay phải Fa#5 – Mi5): Rê4 / Si3 là tay trái → micro bỏ qua, tập tay phải không tính sai, tập tay trái là nốt của mình.
    expect(isAccompanimentMidi(canon, D4, 16)).toBe(true);
    expect(isAccompanimentMidi(canon, B3, 16)).toBe(true);
    expect(isOtherHandMidi(canon, 'right', D4, 16)).toBe(true);
    expect(isOtherHandMidi(canon, 'left', D4, 16)).toBe(false);
    expect(isOtherHandMidi(canon, 'left', 78, 16)).toBe(true);
    // Ô 13 / ô 15 (tay phải Rê4, Si3): đó là nốt tay phải → chấm.
    expect(isAccompanimentMidi(canon, D4, 12 * 4)).toBe(false);
    expect(isAccompanimentMidi(canon, B3, 14 * 4 + 1)).toBe(false);
    expect(isOtherHandMidi(canon, 'right', B3, 14 * 4 + 1)).toBe(false);
    // Không có vị trí → ngưỡng cả bài như cũ.
    expect(isAccompanimentMidi(canon, D4)).toBe(false);
    // Bài thường: không đổi gì dù có vị trí.
    expect(romance.accompaniment!.flatMap((c) => c.midis).every((m) => isAccompanimentMidi(romance, m, 0) === isAccompanimentMidi(romance, m))).toBe(true);
  });

  it('Nghe mẫu từ bước đầu phát cả đoạn dạo đầu (từ phách 0)', () => {
    expect(listenPlanAtBeat(canon, 0)).toMatchObject({ fromBeat: 0 });
    expect(listenPlanAtBeat(canon, 0).notes[0].startBeat).toBe(0);
  });
});
