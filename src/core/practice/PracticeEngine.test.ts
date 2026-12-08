import { describe, expect, it } from 'vitest';
import { PracticeEngine, computeAccuracy, isPerfect, DEFAULT_PRACTICE_CONFIG } from './PracticeEngine';
import { NoteRecognizer, type TimedPitchFrame } from '../audio/NoteRecognizer';
import { midiToFrequency } from '../music/notes';

const C4 = 60, D4 = 62, E4 = 64, G4 = 67, C5 = 72;

describe('PracticeEngine — Wait Mode', () => {
  it('bắt đầu ở trạng thái chờ nốt đầu tiên', () => {
    const e = new PracticeEngine([C4, D4]);
    expect(e.getState().status).toBe('waiting');
    expect(e.expectedMidi).toBe(C4);
  });

  it('đánh đúng → chuyển sang nốt tiếp theo', () => {
    const e = new PracticeEngine([C4, D4, E4]);
    expect(e.handleNote(C4, 1000)).toBe('correct');
    expect(e.getState().index).toBe(1);
    expect(e.getState().status).toBe('correct');
    expect(e.expectedMidi).toBe(D4);
  });

  it('đánh sai → giữ nguyên vị trí và đếm lỗi', () => {
    const e = new PracticeEngine([C4, D4]);
    expect(e.handleNote(E4, 1000)).toBe('wrong');
    expect(e.handleNote(G4, 2000)).toBe('wrong');
    const s = e.getState();
    expect(s.index).toBe(0);
    expect(s.status).toBe('wrong');
    expect(s.wrong).toBe(2);
    expect(s.lastPlayedMidi).toBe(G4);
  });

  it('sai rồi sửa đúng được đánh dấu "corrected"', () => {
    const e = new PracticeEngine([C4, D4]);
    e.handleNote(E4, 1000);
    e.handleNote(C4, 2000);
    expect(e.getState().results).toEqual(['corrected', 'pending']);
  });

  it('hoàn thành bài khi đánh đúng nốt cuối', () => {
    const e = new PracticeEngine([C4, D4]);
    e.handleNote(C4, 1000);
    expect(e.handleNote(D4, 2000)).toBe('finished');
    const s = e.getState();
    expect(s.status).toBe('finished');
    expect(s.finishedAt).toBe(2000);
    expect(s.startedAt).toBe(1000);
    expect(e.expectedMidi).toBeNull();
    expect(e.handleNote(D4, 3000)).toBe('finished');
    expect(s.correct).toBe(2);
  });

  it('không có sự kiện → không thay đổi gì', () => {
    const e = new PracticeEngine([C4]);
    const before = e.getState();
    expect(e.getState()).toBe(before);
  });

  it('một sự kiện chỉ tiến tối đa một nốt, kể cả khi các nốt kế tiếp giống nhau', () => {
    const e = new PracticeEngine([C4, C4, C4, C4]);
    e.handleNote(C4, 1000);
    expect(e.getState().index).toBe(1);
  });

  it('bỏ qua sự kiện đến quá sát lần chuyển nốt trước', () => {
    const e = new PracticeEngine([C4, C4, D4]);
    e.handleNote(C4, 1000);
    expect(e.handleNote(C4, 1050)).toBe('ignored');
    expect(e.handleNote(E4, 1050)).toBe('ignored');
    expect(e.getState().index).toBe(1);
    expect(e.getState().wrong).toBe(0);
    expect(e.handleNote(C4, 1300)).toBe('correct');
  });

  it('octaveTolerant chấp nhận sai quãng tám', () => {
    const strict = new PracticeEngine([C4]);
    expect(strict.handleNote(C5, 1000)).toBe('wrong');
    const tolerant = new PracticeEngine([C4], { minAdvanceIntervalMs: 0, octaveTolerant: true, advanceOnWrong: false });
    expect(tolerant.handleNote(C5, 1000)).toBe('finished');
  });

  it('nút bỏ qua, quay lại, chơi lại từ đầu', () => {
    const e = new PracticeEngine([C4, D4, E4]);
    e.skip(1000);
    expect(e.getState().index).toBe(1);
    expect(e.getState().results[0]).toBe('skipped');
    e.handleNote(D4, 2000);
    expect(e.getState().index).toBe(2);
    e.back(3000);
    expect(e.getState().index).toBe(1);
    expect(e.getState().results[1]).toBe('pending');
    e.back(3100);
    e.back(3200);
    expect(e.getState().index).toBe(0);
    e.restart();
    expect(e.getState()).toMatchObject({ index: 0, correct: 0, wrong: 0, skipped: 0, status: 'waiting' });
  });

  it('quay lại sau khi hoàn thành mở lại nốt cuối', () => {
    const e = new PracticeEngine([C4, D4]);
    e.handleNote(C4, 1000);
    e.handleNote(D4, 2000);
    e.back(3000);
    expect(e.getState()).toMatchObject({ index: 1, status: 'waiting', finishedAt: null });
    expect(e.handleNote(D4, 4000)).toBe('finished');
  });

  it('bỏ qua nốt cuối cũng hoàn thành bài', () => {
    const e = new PracticeEngine([C4]);
    e.skip(1000);
    expect(e.getState().status).toBe('finished');
  });

  it('tính độ chính xác', () => {
    expect(computeAccuracy({ correct: 3, wrong: 1 })).toBe(0.75);
    expect(computeAccuracy({ correct: 0, wrong: 0 })).toBe(0);
  });

  it('isPerfect: chỉ đúng khi không sai và không bỏ qua nốt nào', () => {
    const clean = new PracticeEngine([C4, D4]);
    clean.handleNote(C4, 1000);
    clean.handleNote(D4, 2000);
    expect(isPerfect(clean.getState())).toBe(true);

    const wrong = new PracticeEngine([C4, D4]);
    wrong.handleNote(E4, 1000);
    wrong.handleNote(C4, 2000);
    wrong.handleNote(D4, 3000);
    expect(wrong.getState().status).toBe('finished');
    expect(isPerfect(wrong.getState())).toBe(false);

    // Bỏ qua không tính vào độ chính xác (vẫn 100%) nhưng không phải đúng tuyệt đối.
    const skipped = new PracticeEngine([C4, D4]);
    skipped.handleNote(C4, 1000);
    skipped.skip(2000);
    expect(computeAccuracy(skipped.getState())).toBe(1);
    expect(isPerfect(skipped.getState())).toBe(false);

    expect(isPerfect(new PracticeEngine([C4]).getState())).toBe(false);
  });

  it('thông báo cho listener khi trạng thái đổi', () => {
    const e = new PracticeEngine([C4, D4]);
    const seen: number[] = [];
    const unsub = e.subscribe((s) => seen.push(s.index));
    e.handleNote(C4, 1000);
    unsub();
    e.handleNote(D4, 2000);
    expect(seen).toEqual([1]);
  });
});

describe('Tích hợp NoteRecognizer + PracticeEngine: chống nhảy nhiều nốt', () => {
  const HOP = (1024 / 48000) * 1000;

  function sustained(midi: number, startMs: number, durationMs: number, peak = 0.2): TimedPitchFrame[] {
    const frames: TimedPitchFrame[] = [];
    for (let t = 0; t < durationMs; t += HOP) {
      const attack = Math.min(1, (t + HOP) / 30);
      frames.push({
        time: startMs + t,
        frequency: midiToFrequency(midi),
        confidence: 0.95,
        rms: peak * attack * Math.exp((-0.6 * t) / 1000),
      });
    }
    return frames;
  }

  function feed(engine: PracticeEngine, recognizer: NoteRecognizer, frames: TimedPitchFrame[]) {
    for (const f of frames) {
      const out = recognizer.process(f);
      if (out.noteOn) engine.handleNote(out.noteOn.midi, out.noteOn.time);
    }
  }

  it('một nốt C4 ngân 5 giây chỉ tiến 1 nốt trong bài C4 C4 C4 C4', () => {
    const engine = new PracticeEngine([C4, C4, C4, C4]);
    const recognizer = new NoteRecognizer();
    feed(engine, recognizer, sustained(C4, 0, 5000));
    expect(engine.getState().index).toBe(1);
    expect(engine.getState().wrong).toBe(0);
  });

  it('âm ngân của nốt đúng không bị tính là nốt sai ở bước tiếp theo', () => {
    const engine = new PracticeEngine([C4, G4]);
    const recognizer = new NoteRecognizer();
    feed(engine, recognizer, sustained(C4, 0, 3000));
    expect(engine.getState()).toMatchObject({ index: 1, wrong: 0, status: 'correct' });
  });

  it('đánh lại 4 lần riêng biệt → hoàn thành C4 C4 C4 C4', () => {
    const engine = new PracticeEngine([C4, C4, C4, C4]);
    const recognizer = new NoteRecognizer();
    // Mỗi lần đánh mới cách 600 ms, nốt trước vẫn còn ngân (không có khoảng lặng)
    for (let i = 0; i < 4; i++) feed(engine, recognizer, sustained(C4, i * 600, 600));
    expect(engine.getState().status).toBe('finished');
    expect(engine.getState().correct).toBe(4);
  });

  it('chuỗi giai điệu C4 D4 E4 C4 chơi liền mạch được nhận đầy đủ', () => {
    const melody = [C4, D4, E4, C4];
    const engine = new PracticeEngine(melody);
    const recognizer = new NoteRecognizer();
    melody.forEach((m, i) => feed(engine, recognizer, sustained(m, i * 500, 500)));
    expect(engine.getState()).toMatchObject({ status: 'finished', correct: 4, wrong: 0 });
  });
});

describe('PracticeEngine — Đếm nốt (advanceOnWrong)', () => {
  const COUNT = { ...DEFAULT_PRACTICE_CONFIG, advanceOnWrong: true };

  it('sai nốt vẫn chuyển sang nốt tiếp theo và ghi là "wrong"', () => {
    const e = new PracticeEngine([C4, D4, E4], COUNT);
    expect(e.handleNote(G4, 1000)).toBe('wrong');
    expect(e.getState()).toMatchObject({ index: 1, wrong: 1, correct: 0, status: 'wrong', lastPlayedMidi: G4 });
    expect(e.handleNote(D4, 2000)).toBe('correct');
    expect(e.handleNote(C5, 3000)).toBe('finished');
    const s = e.getState();
    expect(s.results).toEqual(['wrong', 'correct', 'wrong']);
    expect(s).toMatchObject({ status: 'finished', correct: 1, wrong: 2 });
    expect(computeAccuracy(s)).toBeCloseTo(1 / 3);
  });

  it('mỗi sự kiện chỉ tiến một nốt; sự kiện quá sát bị bỏ qua', () => {
    const e = new PracticeEngine([C4, D4, E4], COUNT);
    e.handleNote(G4, 1000);
    expect(e.handleNote(G4, 1050)).toBe('ignored');
    expect(e.getState().index).toBe(1);
  });

  it('một nốt sai ngân 5 giây chỉ đi 1 nốt (chuỗi khung qua NoteRecognizer)', () => {
    const HOP = (1024 / 48000) * 1000;
    const e = new PracticeEngine([C4, D4, E4, G4], COUNT);
    const recognizer = new NoteRecognizer();
    for (let t = 0; t < 5000; t += HOP) {
      const rms = 0.2 * Math.min(1, (t + HOP) / 30) * Math.exp((-0.6 * t) / 1000);
      const out = recognizer.process({ time: t, frequency: midiToFrequency(C5), confidence: 0.95, rms });
      if (out.noteOn) e.handleNote(out.noteOn.midi, out.noteOn.time);
    }
    expect(e.getState()).toMatchObject({ index: 1, wrong: 1 });
  });
});

describe('PracticeEngine — hai tay (đàn MIDI)', () => {
  const D3 = 50, F3 = 53, A3 = 57, A4 = 69, G4b = 67;
  // Giai điệu A4 G4 ; nốt 1 kèm hợp âm Rê thứ, nốt 2 không có tay trái.
  const make = (config = {}) =>
    new PracticeEngine([A4, G4b], { ...DEFAULT_PRACTICE_CONFIG, twoHands: true, ...config }, [[D3, F3, A3], []]);

  it('bước có phím lặp (Alberti): đánh đủ số lần mới sang bước, không lần nào rơi sang bước sau thành sai', () => {
    const C3 = 48, E3 = 52, G3 = 55, C5 = 72, B2 = 47, D3b = 50;
    const e = new PracticeEngine([C5, A4], { ...DEFAULT_PRACTICE_CONFIG, twoHands: true }, [[C3, G3, E3, G3], [B2, D3b]]);
    expect(e.handleNote(C5, 1000)).toBe('partial');
    expect(e.handleNote(C3, 1001)).toBe('partial');
    expect(e.handleNote(G3, 1200)).toBe('partial');
    expect(e.handleNote(E3, 1400)).toBe('partial');
    // Còn một lần Sol3: chưa được sang bước dù đã đánh đủ các phím khác nhau.
    expect(e.getState()).toMatchObject({ index: 0, pendingLeft: [G3], melodyDone: true });
    expect(e.handleNote(G3, 1600)).toBe('correct');
    expect(e.getState()).toMatchObject({ index: 1, wrong: 0, pendingLeft: [B2, D3b] });
    // Đánh thừa phím đã đủ số lần trong bước → bỏ qua, không tính sai.
    const f = new PracticeEngine([C5, A4], { ...DEFAULT_PRACTICE_CONFIG, twoHands: true }, [[C3, E3], []]);
    f.handleNote(C3, 1000);
    expect(f.handleNote(C3, 1200)).toBe('ignored');
    expect(f.getState().wrong).toBe(0);
  });

  it('chỉ chuyển nốt khi đủ giai điệu và cả hợp âm tay trái, thứ tự bất kỳ', () => {
    const e = make();
    expect(e.getState().pendingLeft).toEqual([D3, F3, A3]);
    expect(e.handleNote(F3, 1000)).toBe('partial');
    expect(e.handleNote(A4, 1005)).toBe('partial');
    expect(e.getState()).toMatchObject({ index: 0, melodyDone: true, pendingLeft: [D3, A3], correct: 0 });
    expect(e.handleNote(D3, 1008)).toBe('partial');
    expect(e.handleNote(A3, 1010)).toBe('correct');
    expect(e.getState()).toMatchObject({ index: 1, correct: 1, wrong: 0, pendingLeft: [], melodyDone: false });
  });

  it('nốt tay trái sai → đếm lỗi, giữ phần đã đánh; nốt kết quả ghi "corrected"', () => {
    const e = make();
    e.handleNote(A4, 1000);
    expect(e.handleNote(G4b - 24, 1010)).toBe('wrong');
    expect(e.getState()).toMatchObject({ index: 0, wrong: 1, melodyDone: true });
    e.handleNote(D3, 1020);
    e.handleNote(F3, 1021);
    expect(e.handleNote(A3, 1022)).toBe('correct');
    expect(e.getState().results[0]).toBe('corrected');
  });

  it('đánh lại nốt đã ghi nhận trong cùng bước không tính gì; bước không có tay trái thì nốt trầm là sai', () => {
    const e = make();
    e.handleNote(A4, 1000);
    expect(e.handleNote(A4, 1100)).toBe('ignored');
    for (const m of [D3, F3, A3]) e.handleNote(m, 1200);
    expect(e.getState().index).toBe(1);
    expect(e.handleNote(D3, 1500)).toBe('wrong');
    expect(e.handleNote(G4b, 1600)).toBe('finished');
  });

  it('không nới quãng 8 cho tay trái: octaveTolerant không biến nốt đệm thành nốt giai điệu', () => {
    // A3 nằm trong hợp âm → luôn tính là tay trái dù cùng tên với A4.
    const e = make({ octaveTolerant: true });
    e.handleNote(A3, 1000);
    expect(e.getState()).toMatchObject({ melodyDone: false, pendingLeft: [D3, F3] });
  });

  it('tắt hai tay (micro) → chỉ chấm giai điệu; bật/tắt giữa chừng đặt lại bước hiện tại', () => {
    const e = make();
    e.handleNote(A4, 1000);
    e.setConfig({ twoHands: false });
    expect(e.getState()).toMatchObject({ pendingLeft: [], melodyDone: false });
    expect(e.handleNote(A4, 1100)).toBe('correct');
  });

  it('Đếm nốt: nốt sai vẫn chuyển, nốt hợp âm đến ngay sau đó bị bỏ qua (minAdvanceIntervalMs)', () => {
    const e = make({ advanceOnWrong: true });
    e.handleNote(A4, 1000);
    expect(e.handleNote(D3 - 1, 1010)).toBe('wrong');
    expect(e.getState()).toMatchObject({ index: 1, results: ['wrong', 'pending'] });
    expect(e.handleNote(F3, 1020)).toBe('ignored');
  });

  it('leadInNote: nốt tay trái ngoài bước (đoạn dạo đầu) đếm lại tay trái; nốt trong bước / đã có giai điệu thì không', () => {
    const C2 = 36;
    const e = make();
    e.handleNote(D3, 1000);
    e.handleNote(F3, 1100);
    expect(e.getState().pendingLeft).toEqual([A3]);
    // Nốt thuộc hợp âm của bước → giữ nguyên phần đã ghi nhận.
    e.leadInNote(D3);
    expect(e.getState().pendingLeft).toEqual([A3]);
    // Nốt ngoài bước → Rê3 Fa3 vừa rồi là của ô dạo đầu, phải đánh lại cả hợp âm.
    e.leadInNote(C2);
    expect(e.getState()).toMatchObject({ index: 0, pendingLeft: [D3, F3, A3], wrong: 0 });
    // Đã đánh giai điệu → không đặt lại nữa.
    e.handleNote(A4, 1200);
    e.handleNote(D3, 1300);
    e.leadInNote(C2);
    expect(e.getState()).toMatchObject({ melodyDone: true, pendingLeft: [F3, A3] });
    e.handleNote(F3, 1400);
    expect(e.handleNote(A3, 1500)).toBe('correct');
  });

  it('back / skip / restart đặt lại phần tay trái của bước', () => {
    const e = make();
    e.handleNote(D3, 1000);
    e.skip(1100);
    expect(e.getState()).toMatchObject({ index: 1, pendingLeft: [] });
    e.back(1200);
    expect(e.getState()).toMatchObject({ index: 0, pendingLeft: [D3, F3, A3], melodyDone: false });
    e.handleNote(A4, 1400);
    e.restart();
    expect(e.getState()).toMatchObject({ index: 0, pendingLeft: [D3, F3, A3], melodyDone: false });
  });
});
