import { describe, expect, it, vi } from 'vitest';
import { seeded } from '../games/random';
import { lessonNotesBeats } from './testHelpers';
import { FINAL_LESSON_ID, INTRO_LESSONS, INTRO_LESSON_IDS, exploreGoalReached, scoredStepIds, setNoteReached, staffTargetStep } from './chapter';
import { CHALLENGE_KINDS, challengeStars, checkChallenge, makeChallenge, type ChallengeAnswer } from './challenges';
import { COMPARE_GAP_BEATS, COMPARE_KINDS, checkCompareAdjust, checkCompareChoice, compareNotes, compareTimeline, durationVerdict, makeCompareQuestion, pitchVerdict } from './compare';
import { EMPTY_EAR_STATS, canCheckEar, earAdvice, earTimeline, gradeEar, makeEarQuestion, recommendEarLevel, recordEar, topConfusions, type EarLevel, type EarMode } from './earTraining';
import { beatsToDurations, createEditor, createMelody, fragmentsToLesson, layoutMelody, melodyBeats, melodyReducer, melodyTimeline, type EditorAction, type EditorState, type MelodyItem } from './melody';
import { DEFAULT_NOTE, applyArrow, arrowFromEvent, clampBpm, formatNoteName, noteInfo, noteSeconds, stepDuration, type BasicDuration, type ToolNote } from './note';
import { ledgerLines, pitchName, placeLabel, spellMidi, staffPlace, staffStep, stepPitch } from './pitch';
import { TimelinePlayer, judgeHeld, sliceTimeline, timelineSchedule, type SoundPort, type TimelineEvent, type TimerPort } from './playback';
import {
  EMPTY_PROGRESS,
  attemptScore,
  chapterSummary,
  deleteMelody,
  duplicateMelody,
  lessonPercent,
  loadDraft,
  loadMelodies,
  loadPrefs,
  loadProgress,
  recordSkill,
  sanitizeMelody,
  saveDraft,
  saveMelody,
  savePrefs,
  saveProgress,
  skillPercent,
  type KeyValueStore,
} from './progress';
import { ReplayTracker } from './replay';

const note = (midi: number, duration: BasicDuration = 'q'): ToolNote => ({ midi, duration, spelling: 'sharp' });

function memoryStore(): KeyValueStore {
  const m = new Map<string, string>();
  return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => void m.set(k, v), removeItem: (k) => void m.delete(k) };
}

describe('A — cao độ', () => {
  it('đi theo nốt tự nhiên', () => {
    expect(stepPitch(60, 1)).toBe(62); // C4 → D4
    expect(stepPitch(60, -1)).toBe(59); // C4 → B3
    expect(stepPitch(71, 1)).toBe(72); // B4 → C5
    expect(stepPitch(64, 1)).toBe(65); // E4 → F4
  });
  it('dãy C4 → C5 và C4 → G3', () => {
    let m = 60;
    const up = [m];
    for (let i = 0; i < 7; i++) up.push((m = stepPitch(m, 1)));
    expect(up).toEqual([60, 62, 64, 65, 67, 69, 71, 72]);
    m = 60;
    const down = [m];
    for (let i = 0; i < 3; i++) down.push((m = stepPitch(m, -1)));
    expect(down).toEqual([60, 59, 57, 55]);
  });
  it('không vượt A0–C8', () => {
    expect(stepPitch(21, -1)).toBe(21);
    expect(stepPitch(108, 1)).toBe(108);
    expect(stepPitch(21, -1, 'semitone')).toBe(21);
    expect(stepPitch(108, 1, 'semitone')).toBe(108);
  });
  it('bán âm; từ phím đen về nốt tự nhiên theo chiều đi', () => {
    expect(stepPitch(60, 1, 'semitone')).toBe(61);
    expect(stepPitch(61, 1)).toBe(62);
    expect(stepPitch(61, -1)).toBe(60);
  });
  it('MIDI ↔ tên nốt', () => {
    expect(pitchName(spellMidi(60))).toBe('C4');
    expect(pitchName(spellMidi(62))).toBe('D4');
    expect(pitchName(spellMidi(59))).toBe('B3');
    expect(pitchName(spellMidi(61, 'flat'))).toBe('Db4');
    expect(pitchName(spellMidi(61, 'sharp'))).toBe('C#4');
  });
  it('vị trí trên khoá Sol', () => {
    expect(staffStep(spellMidi(60), 'treble')).toBe(-2); // dòng kẻ phụ dưới
    expect(staffStep(spellMidi(64), 'treble')).toBe(0); // dòng 1
    expect(staffStep(spellMidi(67), 'treble')).toBe(2); // Sol dòng 2
    expect(staffStep(spellMidi(77), 'treble')).toBe(8); // Fa dòng 5
  });
  it('vị trí trên khoá Fa', () => {
    expect(staffStep(spellMidi(43), 'bass')).toBe(0); // Sol2 dòng 1
    expect(staffStep(spellMidi(53), 'bass')).toBe(6); // Fa3 dòng 4
    expect(staffStep(spellMidi(60), 'bass')).toBe(10); // Đô giữa: dòng kẻ phụ trên
  });
  it('cùng MIDI đổi khoá: chỉ đổi vị trí', () => {
    const t = noteInfo(note(60), 'treble', 60);
    const b = noteInfo(note(60), 'bass', 60);
    expect(t.midi).toBe(b.midi);
    expect(t.placeText).toBe('Dòng kẻ phụ 1 dưới khuông');
    expect(b.placeText).toBe('Dòng kẻ phụ 1 trên khuông');
  });
  it('dòng kẻ phụ', () => {
    expect(ledgerLines(-1)).toEqual([]);
    expect(ledgerLines(-2)).toEqual([-2]);
    expect(ledgerLines(-5)).toEqual([-2, -4]);
    expect(ledgerLines(4)).toEqual([]);
    expect(ledgerLines(10)).toEqual([10]);
    expect(ledgerLines(13)).toEqual([10, 12]);
  });
  it('dòng / khe', () => {
    expect(staffPlace(0)).toEqual({ kind: 'line', number: 1 });
    expect(staffPlace(1)).toEqual({ kind: 'space', number: 1 });
    expect(staffPlace(7)).toEqual({ kind: 'space', number: 4 });
    expect(placeLabel(staffPlace(-1))).toBe('Sát dưới dòng 1');
    expect(placeLabel(staffPlace(9))).toBe('Sát trên dòng 5');
    expect(placeLabel(staffPlace(-3))).toBe('Dưới dòng kẻ phụ 1');
  });
  it('tên ghép', () => {
    const i = noteInfo(note(60, 'h'), 'treble', 60);
    expect(formatNoteName(i, { vi: true, intl: true, octave: true })).toBe('Đô 4 (C4)');
    expect(formatNoteName(i, { vi: true, intl: false, octave: false })).toBe('Đô');
    expect(i.seconds).toBe(2);
    expect(i.durationName).toBe('Nốt trắng');
  });
  it('dấu hoá vẫn cùng vị trí', () => {
    expect(staffStep(spellMidi(61, 'sharp'), 'treble')).toBe(-2);
    expect(staffStep(spellMidi(61, 'flat'), 'treble')).toBe(-1);
  });
});

describe('B — trường độ', () => {
  it('→ dài ra, ← ngắn lại', () => {
    expect(applyArrow(note(60, 'q'), 'right').note.duration).toBe('h');
    expect(applyArrow(note(60, 'q'), 'left').note.duration).toBe('8');
  });
  it('chạm biên không đổi', () => {
    expect(applyArrow(note(60, 'w'), 'right').changed).toBeNull();
    expect(applyArrow(note(60, '16'), 'left').changed).toBeNull();
    expect(stepDuration('w', 1)).toBe('w');
  });
  it('đổi trường độ giữ nguyên MIDI; đổi cao độ giữ nguyên trường độ', () => {
    expect(applyArrow(note(67, 'q'), 'right').note.midi).toBe(67);
    expect(applyArrow(note(60, 'h'), 'up').note.duration).toBe('h');
  });
  it('thời lượng theo tempo', () => {
    expect(noteSeconds(1, 60)).toBe(1);
    expect(noteSeconds(2, 60)).toBe(2);
    expect(noteSeconds(4, 60)).toBe(4);
    expect(noteSeconds(1, 120)).toBe(0.5);
    expect(clampBpm(10)).toBe(40);
    expect(clampBpm(999)).toBe(160);
  });
  it('bán âm đi xuống viết giáng', () => {
    const r = applyArrow(note(62), 'down', 'semitone');
    expect(r.note.midi).toBe(61);
    expect(r.note.spelling).toBe('flat');
  });
});

describe('Phím mũi tên thật', () => {
  it('nhận khi công cụ đang điều khiển', () => {
    expect(arrowFromEvent({ key: 'ArrowUp', target: { tagName: 'BODY' } }, true)).toBe('up');
    expect(arrowFromEvent({ key: 'ArrowRight', target: { tagName: 'BUTTON' } }, true)).toBe('right');
  });
  it('không chặn ô nhập, phím bổ trợ hay khi công cụ không điều khiển', () => {
    expect(arrowFromEvent({ key: 'ArrowUp', target: { tagName: 'INPUT' } }, true)).toBeNull();
    expect(arrowFromEvent({ key: 'ArrowUp', target: { tagName: 'TEXTAREA' } }, true)).toBeNull();
    expect(arrowFromEvent({ key: 'ArrowUp', target: { tagName: 'SELECT' } }, true)).toBeNull();
    expect(arrowFromEvent({ key: 'ArrowUp', target: { tagName: 'DIV', isContentEditable: true } }, true)).toBeNull();
    expect(arrowFromEvent({ key: 'ArrowUp', altKey: true, target: { tagName: 'BODY' } }, true)).toBeNull();
    expect(arrowFromEvent({ key: 'ArrowUp', target: { tagName: 'BODY' } }, false)).toBeNull();
    expect(arrowFromEvent({ key: 'a', target: { tagName: 'BODY' } }, true)).toBeNull();
  });
});

describe('C — so sánh', () => {
  it('cao / thấp / bằng', () => {
    expect(compareNotes(note(60), note(67)).pitch).toBe('b-higher');
    expect(compareNotes(note(67), note(60)).pitch).toBe('a-higher');
    expect(compareNotes(note(60), note(60)).pitch).toBe('same');
    expect(pitchVerdict(compareNotes(note(60), note(67)))).toBe('B cao hơn A.');
  });
  it('dài / ngắn / bằng và tỉ lệ', () => {
    const c = compareNotes(note(60, 'q'), note(60, 'h'));
    expect(c.duration).toBe('b-longer');
    expect(c.ratio).toBe(2);
    expect(durationVerdict(c)).toBe('A = 1 phách, B = 2 phách. B dài gấp đôi A.');
    expect(compareNotes(note(60, 'q'), note(62, 'q')).duration).toBe('same');
    expect(durationVerdict(compareNotes(note(60, 'w'), note(60, 'q')))).toContain('A dài gấp 4 lần B');
  });
  it('phát A, B, A rồi B, đồng thời', () => {
    const a = note(60, 'q');
    const b = note(67, 'h');
    expect(compareTimeline(a, b, 'a')).toEqual([{ index: 0, midi: 60, startBeat: 0, beats: 1 }]);
    expect(compareTimeline(a, b, 'b')).toEqual([{ index: 1, midi: 67, startBeat: 0, beats: 2 }]);
    expect(compareTimeline(a, b, 'a-then-b').map((e) => e.startBeat)).toEqual([0, 1 + COMPARE_GAP_BEATS]);
    expect(compareTimeline(a, b, 'together').map((e) => e.startBeat)).toEqual([0, 0]);
  });
  it('câu hỏi sinh ra luôn có đáp án đúng', () => {
    const rng = seeded(7);
    for (let i = 0; i < 300; i++) {
      for (const kind of COMPARE_KINDS) {
        const q = makeCompareQuestion(kind, rng);
        const c = compareNotes(q.a, q.b);
        if (kind === 'higher') expect(q.answer).toBe(c.pitch === 'a-higher' ? 0 : 1);
        if (kind === 'lower') expect(q.answer).toBe(c.pitch === 'b-higher' ? 0 : 1);
        if (kind === 'longer') expect(q.answer).toBe(c.duration === 'a-longer' ? 0 : 1);
        if (kind === 'same-pitch') expect(q.answer).toBe(c.pitch === 'same' ? 0 : 1);
        if (kind === 'same-duration') expect(q.answer).toBe(c.duration === 'same' ? 0 : 1);
        if (kind === 'adjust-same-pitch') {
          expect(checkCompareAdjust(q, q.b)).toBe(false);
          expect(checkCompareAdjust(q, { ...q.b, midi: q.a.midi })).toBe(true);
        }
        if (kind === 'adjust-double') {
          expect(checkCompareAdjust(q, q.b)).toBe(false);
          expect(q.a.duration).not.toBe('w');
        }
        if (q.options) expect(checkCompareChoice(q, q.answer!)).toBe(true);
      }
    }
  });
});

function run(actions: EditorAction[], s: EditorState = createEditor()): EditorState {
  return actions.reduce(melodyReducer, s);
}
const midis = (s: EditorState) => s.items.map((i) => i.midi);
const add = (m: number, d: BasicDuration = 'q'): EditorAction => ({ type: 'add', note: note(m, d) });

describe('D — tạo giai điệu', () => {
  it('thêm theo thứ tự, không giữ nốt chọn để tiếp tục thêm', () => {
    const s = run([add(60), add(62), add(64)]);
    expect(midis(s)).toEqual([60, 62, 64]);
    expect(s.selected).toBeNull();
  });
  it('chèn trước / sau', () => {
    const s = run([add(60), add(64), { type: 'select', index: 1 }, { type: 'insert', note: note(62), where: 'before' }]);
    expect(midis(s)).toEqual([60, 62, 64]);
    expect(s.selected).toBe(1);
    const t = run([{ type: 'insert', note: note(65), where: 'after' }], s);
    expect(midis(t)).toEqual([60, 62, 65, 64]);
  });
  it('xoá, sao chép, đổi vị trí', () => {
    const base = run([add(60), add(62), add(64), { type: 'select', index: 1 }]);
    expect(midis(run([{ type: 'remove' }], base))).toEqual([60, 64]);
    expect(midis(run([{ type: 'duplicate' }], base))).toEqual([60, 62, 62, 64]);
    const moved = run([{ type: 'move', dir: 1 }], base);
    expect(midis(moved)).toEqual([60, 64, 62]);
    expect(moved.selected).toBe(2);
    expect(run([{ type: 'duplicate' }], base).items[2].id).not.toBe(base.items[1].id);
  });
  it('đổi cao độ / trường độ nốt đã chọn', () => {
    const base = run([add(60), { type: 'select', index: 0 }]);
    expect(midis(run([{ type: 'arrow', arrow: 'up', mode: 'natural' }], base))).toEqual([62]);
    expect(run([{ type: 'arrow', arrow: 'right', mode: 'natural' }], base).items[0].duration).toBe('h');
    expect(midis(run([{ type: 'set-pitch', midi: 67 }], base))).toEqual([67]);
  });
  it('dấu lặng: giữ null khi đổi trường độ, không đổi được cao độ', () => {
    const base = run([{ type: 'add-rest', duration: 'q' }, { type: 'select', index: 0 }]);
    expect(base.items[0].midi).toBeNull();
    const longer = run([{ type: 'arrow', arrow: 'right', mode: 'natural' }], base);
    expect(longer.items[0]).toMatchObject({ midi: null, duration: 'h' });
    expect(run([{ type: 'arrow', arrow: 'up', mode: 'natural' }], base)).toBe(base);
  });
  it('hoàn tác / làm lại', () => {
    const s = run([add(60), add(62), { type: 'undo' }]);
    expect(midis(s)).toEqual([60]);
    const r = run([{ type: 'redo' }], s);
    expect(midis(r)).toEqual([60, 62]);
    expect(run([{ type: 'undo' }, { type: 'undo' }, { type: 'undo' }], r).items).toEqual([]);
    expect(run([add(64)], s).future).toEqual([]);
  });
  it('tách số phách', () => {
    expect(beatsToDurations(3)).toEqual(['hd']);
    expect(beatsToDurations(1.25)).toEqual(['q', '16']);
  });
  it('ô nhịp hợp lệ: nốt vượt vạch nhịp được nối, không mất độ dài', () => {
    const s = run([add(60, 'h'), add(62, 'q'), add(64, 'h'), add(65, 'q')]);
    const f = layoutMelody(s.items);
    expect(f.map((x) => [x.midi, x.duration, x.tieToNext])).toEqual([
      [60, 'h', false],
      [62, 'q', false],
      [64, 'q', true],
      [64, 'q', false],
      [65, 'q', false],
      [null, 'h', false],
    ]);
    expect(lessonNotesBeats(fragmentsToLesson(f, { clef: 'treble', timeSignature: [4, 4], bpm: 60 }))).toBe(8);
  });
  it('dấu lặng vượt vạch không nối; ô cuối được lấp đủ, phần lấp không thuộc dữ liệu', () => {
    const s = run([add(60, 'w'), add(60, 'q'), { type: 'add-rest', duration: 'w' }]);
    const f = layoutMelody(s.items);
    expect(f.some((x) => x.midi === null && x.tieToNext)).toBe(false);
    expect(lessonNotesBeats(fragmentsToLesson(f, { clef: 'treble', timeSignature: [4, 4], bpm: 60 })) % 4).toBe(0);
    expect(f.filter((x) => x.itemIndex >= 0).at(-1)!.itemIndex).toBe(2);
  });
  it('giai điệu rỗng vẫn có một ô để vẽ', () => {
    expect(layoutMelody([]).map((f) => f.duration)).toEqual(['w']);
  });
  it('lấp dấu lặng canh theo phách', () => {
    expect(layoutMelody(run([add(60)]).items).slice(1).map((f) => f.duration)).toEqual(['q', 'h']);
  });
  it('phát đúng thứ tự và độ dài, dấu nối không tạo nốt mới', () => {
    const s = run([add(60, 'h'), add(62, 'q'), add(64, 'h'), { type: 'add-rest', duration: 'q' }, add(60, 'q')]);
    const tl = melodyTimeline(s.items);
    expect(tl.map((e) => [e.midi, e.startBeat, e.beats])).toEqual([
      [60, 0, 2],
      [62, 2, 1],
      [64, 3, 2],
      [null, 5, 1],
      [60, 6, 1],
    ]);
    expect(melodyBeats(s.items)).toBe(7);
    expect(timelineSchedule(tl, 120).map((x) => x.delay)).toEqual([0, 1, 1.5, 3]);
    expect(timelineSchedule(tl, 120).map((x) => x.duration)).toEqual([1, 0.5, 1, 0.5]);
  });
  it('lưu và mở lại; đóng công cụ không mất; nhân bản; xoá', () => {
    const store = memoryStore();
    const items: MelodyItem[] = [{ id: 'n1', midi: 60, duration: 'q', spelling: 'sharp' }, { id: 'n2', midi: null, duration: 'h', spelling: 'sharp' }];
    const m = createMelody({ id: 'x', name: 'Bài 1', items, bpm: 72 }, 1);
    saveMelody('p1', m, 5, store);
    const [got] = loadMelodies('p1', store);
    expect(got).toMatchObject({ id: 'x', name: 'Bài 1', bpm: 72, profileId: 'p1', updatedAt: 5, createdAt: 1, timeSignature: [4, 4] });
    expect(got.items).toEqual(items);
    expect(loadMelodies('p2', store)).toEqual([]);
    expect(duplicateMelody('p1', 'x', 'y', 9, store).map((v) => v.name)).toEqual(['Bài 1 (bản sao)', 'Bài 1']);
    expect(deleteMelody('p1', 'x', store).map((v) => v.id)).toEqual(['y']);
    saveDraft('p1', m, store);
    expect(loadDraft('p1', store)?.items).toEqual(items);
  });
  it('dữ liệu hỏng bị loại an toàn', () => {
    expect(sanitizeMelody({ id: 'a', items: 'x' })).toBeNull();
    const m = sanitizeMelody({ id: 'a', items: [{ id: 'n1', midi: 999, duration: 'q' }, { id: 'n2', midi: 60, duration: 'q' }], bpm: 5000 })!;
    expect(m.items.map((i) => i.midi)).toEqual([60]);
    expect(m.bpm).toBe(160);
  });
});

describe('Phát lại', () => {
  function rig() {
    let t = 0;
    const timers: { at: number; fn: () => void; id: number }[] = [];
    let nid = 0;
    const scheduled: { midi: number; delay: number; dur: number; cancelled: boolean }[] = [];
    const clicks: { accent: boolean; delay: number }[] = [];
    const port: SoundPort = {
      scheduleNote(midi, delay, dur) {
        const r = { midi, delay, dur, cancelled: false };
        scheduled.push(r);
        return { cancel: () => void (r.cancelled = true) };
      },
      click(accent, delay) {
        clicks.push({ accent, delay });
        return { cancel: () => undefined };
      },
      unlock: () => undefined,
      isSupported: () => true,
    };
    const timer: TimerPort = {
      now: () => t,
      setTimeout: (fn, ms) => {
        timers.push({ at: t + ms, fn, id: ++nid });
        return nid;
      },
      clearTimeout: (id) => {
        const i = timers.findIndex((x) => x.id === id);
        if (i >= 0) timers.splice(i, 1);
      },
    };
    const advance = (ms: number) => {
      const end = t + ms;
      for (;;) {
        timers.sort((a, b) => a.at - b.at);
        const n = timers[0];
        if (!n || n.at > end) break;
        timers.shift();
        t = n.at;
        n.fn();
      }
      t = end;
    };
    return { port, timer, advance, scheduled, clicks, timers };
  }
  const events: TimelineEvent[] = [
    { index: 0, midi: 60, startBeat: 0, beats: 2 },
    { index: 1, midi: null, startBeat: 2, beats: 1 },
    { index: 2, midi: 64, startBeat: 3, beats: 1 },
  ];

  it('đúng thứ tự, kết thúc đúng lúc', () => {
    const r = rig();
    const seen: number[] = [];
    const onEnd = vi.fn();
    const p = new TimelinePlayer(r.port, r.timer);
    p.play(events, { bpm: 60, onEvent: (e) => seen.push(e.index), onEnd });
    expect(r.scheduled.map((s) => [s.midi, s.delay, s.dur])).toEqual([
      [60, 0, 2],
      [64, 3, 1],
    ]);
    r.advance(3999);
    expect(onEnd).not.toHaveBeenCalled();
    r.advance(1);
    expect(seen).toEqual([0, 1, 2]);
    expect(onEnd).toHaveBeenCalledOnce();
    expect(p.status).toBe('idle');
  });
  it('phát mới huỷ dòng cũ (không chồng tiếng)', () => {
    const r = rig();
    const p = new TimelinePlayer(r.port, r.timer);
    p.play(events, { bpm: 60 });
    p.play([{ index: 0, midi: 72, startBeat: 0, beats: 1 }], { bpm: 60 });
    expect(r.scheduled.filter((s) => s.cancelled).map((s) => s.midi)).toEqual([60, 64]);
  });
  it('tạm dừng huỷ nốt; tiếp tục chỉ kêu phần còn lại', () => {
    const r = rig();
    const onEnd = vi.fn();
    const p = new TimelinePlayer(r.port, r.timer);
    p.play(events, { bpm: 60, onEnd });
    r.advance(1000);
    p.pause();
    expect(p.status).toBe('paused');
    expect(r.scheduled.every((s) => s.cancelled)).toBe(true);
    r.advance(5000);
    expect(onEnd).not.toHaveBeenCalled();
    p.resume();
    expect(r.scheduled.slice(2).map((s) => [s.midi, s.delay, s.dur])).toEqual([
      [60, 0, 1],
      [64, 2, 1],
    ]);
    r.advance(3000);
    expect(onEnd).toHaveBeenCalledOnce();
  });
  it('dừng huỷ hết, không gọi onEnd', () => {
    const r = rig();
    const onEnd = vi.fn();
    const p = new TimelinePlayer(r.port, r.timer);
    p.play(events, { bpm: 60, onEnd });
    p.stop();
    r.advance(10000);
    expect(onEnd).not.toHaveBeenCalled();
    expect(r.timers.length).toBe(0);
  });
  it('tiếng đếm phách', () => {
    const r = rig();
    new TimelinePlayer(r.port, r.timer).play([{ index: 0, midi: 60, startBeat: 0, beats: 2 }], { bpm: 120, clicks: true });
    expect(r.clicks).toEqual([
      { accent: true, delay: 0 },
      { accent: false, delay: 0.5 },
    ]);
  });
  it('thiết bị không phát được âm thanh → báo false', () => {
    const r = rig();
    r.port.isSupported = () => false;
    expect(new TimelinePlayer(r.port, r.timer).play(events, { bpm: 60 })).toBe(false);
  });
  it('cắt dòng thời gian', () => {
    expect(sliceTimeline(events, 1)).toEqual([
      { index: 0, midi: 60, startBeat: 0, beats: 1 },
      { index: 1, midi: null, startBeat: 1, beats: 1 },
      { index: 2, midi: 64, startBeat: 2, beats: 1 },
    ]);
  });
});

describe('E — luyện nghe ngược', () => {
  const modes: EarMode[] = ['pitch', 'duration', 'combined', 'sequence'];
  const levels: EarLevel[] = ['easy', 'medium', 'hard'];
  it('âm mẫu hợp lệ, nốt khởi đầu khác đáp án ở phần được hỏi', () => {
    const rng = seeded(3);
    for (let i = 0; i < 300; i++) {
      for (const mode of modes) {
        for (const level of levels) {
          const q = makeEarQuestion(mode, level, rng);
          for (const t of q.target) {
            expect(t.midi).toBeGreaterThanOrEqual(21);
            expect(t.midi).toBeLessThanOrEqual(108);
          }
          if (mode === 'pitch') expect(q.start.midi).not.toBe(q.target[0].midi);
          if (mode === 'duration') {
            expect(q.start.duration).not.toBe(q.target[0].duration);
            expect(q.start.midi).toBe(q.target[0].midi);
          }
          if (mode === 'combined') {
            expect(q.start.midi).not.toBe(q.target[0].midi);
            expect(q.start.duration).not.toBe(q.target[0].duration);
          }
          if (mode === 'sequence') expect(q.target.length).toBeGreaterThanOrEqual(2);
        }
      }
    }
  });
  it('dễ: 3–5 nốt, cách xa nhau', () => {
    const q = makeEarQuestion('pitch', 'easy', seeded(1));
    expect([60, 64, 67, 72]).toContain(q.target[0].midi);
  });
  it('chấm cao độ / trường độ / kết hợp', () => {
    const base = { level: 'easy' as const, start: note(60) };
    const p = gradeEar({ ...base, mode: 'pitch', target: [note(67)] }, [note(67, 'w')]);
    expect(p).toMatchObject({ correct: true, pitchCorrect: true, durationCorrect: null });
    const d = gradeEar({ ...base, mode: 'duration', target: [note(67, 'h')] }, [note(60, 'h')]);
    expect(d).toMatchObject({ correct: true, pitchCorrect: null, durationCorrect: true });
    const c = gradeEar({ ...base, mode: 'combined', target: [note(67, 'h')] }, [note(67, 'q')]);
    expect(c).toMatchObject({ correct: false, pitchCorrect: true, durationCorrect: false });
    const w = gradeEar({ ...base, mode: 'combined', target: [note(67, 'h')] }, [note(69, 'h')]);
    expect(w.confusions).toEqual([[67, 69]]);
  });
  it('ghi số lượt thử và nghe lại', () => {
    const q = { mode: 'combined' as const, level: 'easy' as const, start: note(60), target: [note(67, 'h')] };
    let s = recordEar(EMPTY_EAR_STATS, gradeEar(q, [note(69, 'q')]), { replays: 3, attempts: 2, at: 1 });
    s = recordEar(s, gradeEar(q, [note(67, 'h')]), { replays: 1, attempts: 1, at: 2 });
    expect(s).toMatchObject({ questions: 2, correct: 1, replays: 4, attempts: 3, pitchRight: 1, pitchTotal: 2, durationRight: 1, durationTotal: 2 });
    expect(topConfusions(s)).toEqual([{ pair: 'G4>A4', count: 1 }]);
    expect(earAdvice(s)).toMatch(/ôn thêm|tiến bộ/);
  });
  it('chưa phát được âm thanh → không cho kiểm tra', () => {
    expect(canCheckEar(0, true)).toBe(false);
    expect(canCheckEar(3, false)).toBe(false);
    expect(canCheckEar(1, true)).toBe(true);
  });
  it('mẫu có khoảng nghỉ', () => {
    const tl = earTimeline({ mode: 'sequence', level: 'hard', start: note(60), target: [note(60, 'q'), note(62, 'q')] });
    expect(tl[1].startBeat).toBeGreaterThan(1);
  });
  it('tự chọn độ khó', () => {
    const h = (ok: number, n: number) => ({ ...EMPTY_EAR_STATS, history: Array.from({ length: n }, (_, i) => ({ at: i, correct: i < ok })) });
    expect(recommendEarLevel(h(9, 10), 'easy')).toBe('medium');
    expect(recommendEarLevel(h(2, 10), 'medium')).toBe('easy');
    expect(recommendEarLevel(h(6, 10), 'medium')).toBe('medium');
    expect(recommendEarLevel(h(3, 3), 'easy')).toBe('easy');
  });
});

describe('Thử thách', () => {
  it('mỗi loại: đáp án đúng được nhận, trạng thái ban đầu chưa đúng', () => {
    const rng = seeded(11);
    for (let i = 0; i < 200; i++) {
      for (const kind of CHALLENGE_KINDS) {
        const c = makeChallenge(kind, rng);
        expect(c.hints.length).toBeGreaterThan(0);
        const start: ChallengeAnswer = { a: c.a, b: c.b, slots: c.target.map(() => c.a), playedOk: false };
        const t = c.target[0];
        const right: ChallengeAnswer = { a: t, b: c.layout === 'pair' ? { ...c.b!, midi: kind === 'same-pitch' ? t.midi : c.b!.midi, duration: kind === 'b-double' ? t.duration : c.b!.duration } : undefined, slots: c.target, playedOk: true };
        expect(checkChallenge(c, right)).toBe(true);
        if (kind !== 'build-three') expect(checkChallenge(c, start)).toBe(false);
      }
    }
  });
  it('không phạt nặng', () => {
    expect(challengeStars(0, 0)).toBe(3);
    expect(challengeStars(1, 1)).toBe(2);
    expect(challengeStars(9, 9)).toBe(1);
  });
});

describe('F — trường độ thực hành', () => {
  it('theo tempo và cấp độ', () => {
    expect(judgeHeld(2000, 2, 60).ok).toBe(true);
    expect(judgeHeld(1500, 2, 60).ok).toBe(true);
    expect(judgeHeld(800, 2, 60)).toMatchObject({ ok: false, error: 'short' });
    expect(judgeHeld(3200, 2, 60)).toMatchObject({ ok: false, error: 'long' });
    expect(judgeHeld(1500, 2, 60, 'practice').ok).toBe(true);
    expect(judgeHeld(1300, 2, 60, 'practice').ok).toBe(false);
    // Tempo nhanh: dung sai tối thiểu cho độ trễ thiết bị.
    expect(judgeHeld(260, 0.25, 160).ok).toBe(true);
  });
  it('chơi lại: đánh theo nốt mục tiêu, sai không đổi đáp án', () => {
    const t = new ReplayTracker([{ midi: 60, duration: 'q' }, { midi: 62, duration: 'h' }], 60);
    expect(t.noteOn(65, 0, true)).toBe('wrong');
    expect(t.state.index).toBe(0);
    expect(t.noteOn(60, 500, true)).toBe('correct');
    t.noteOff(60, 1500);
    expect(t.state.index).toBe(1);
    expect(t.noteOn(62, 2000, true)).toBe('finished');
    t.noteOff(62, 2300);
    expect(t.finished).toBe(true);
    expect(t.verdict(0)?.ok).toBe(true);
    expect(t.verdict(1)?.error).toBe('short');
    expect(t.summary()).toMatchObject({ total: 2, wrong: 1, measured: 2, durationOk: 1 });
  });
  it('micro không có Note Off → trường độ "không đo"', () => {
    const t = new ReplayTracker([{ midi: 60, duration: 'q' }], 60);
    t.noteOn(60, 0, false);
    expect(t.summary().durationAccuracy).toBeNull();
  });
  it('mỗi sự kiện tiến tối đa 1 nốt, sự kiện quá sát bị bỏ', () => {
    const t = new ReplayTracker([{ midi: 60, duration: 'q' }, { midi: 62, duration: 'q' }], 60);
    t.noteOn(60, 1000, true);
    expect(t.noteOn(62, 1010, true)).toBe('ignored');
    expect(t.state.index).toBe(1);
  });
  it('legato: phím mới đóng phép đo phím cũ — không kẹt Note On', () => {
    const t = new ReplayTracker([{ midi: 60, duration: 'q' }, { midi: 62, duration: 'q' }], 60);
    t.noteOn(60, 0, true);
    t.noteOn(62, 1000, true);
    expect(t.verdict(0)?.heldMs).toBe(1000);
  });
});

describe('Tiến độ và kỹ năng', () => {
  it('kỹ năng lưu riêng', () => {
    let p = recordSkill(EMPTY_PROGRESS, 'staff', 1, 1);
    p = recordSkill(p, 'staff', 0.5, 2);
    p = recordSkill(p, 'pitch', 0.4, 3);
    expect(skillPercent(p.skills.staff)).toBe(75);
    expect(skillPercent(p.skills.pitch)).toBe(40);
    expect(skillPercent(p.skills.clef)).toBeNull();
    expect(p.skills.staff?.history).toEqual([100, 50]);
  });
  it('sai không phạt nặng', () => {
    expect([attemptScore(0), attemptScore(1), attemptScore(5)]).toEqual([1, 0.7, 0.4]);
  });
  it('điểm bài', () => {
    expect(lessonPercent({ a: 1, b: 0.5 }, ['a', 'b'])).toBe(75);
    expect(lessonPercent({}, [])).toBe(100);
  });
  it('đề xuất hoàn thành khi ≥ 70% và xong hoạt động; chưa đạt chỉ gợi ý ôn', () => {
    const ids = ['a', 'b'];
    const rec = (completed: boolean, bestScore: number) => ({ stepIndex: 0, completedSteps: [], stepScores: {}, completed, bestScore, attempts: 1, lastAt: 1 });
    expect(chapterSummary({ ...EMPTY_PROGRESS, lessons: { a: rec(true, 100), b: rec(true, 70) } }, ids, 'b').complete).toBe(true);
    expect(chapterSummary({ ...EMPTY_PROGRESS, lessons: { a: rec(false, 0), b: rec(true, 90) } }, ids, 'b').complete).toBe(false);
    expect(chapterSummary({ ...EMPTY_PROGRESS, lessons: { a: rec(true, 100), b: rec(true, 69) } }, ids, 'b').complete).toBe(false);
    expect(chapterSummary({ ...EMPTY_PROGRESS, placement: { passed: true, score: 80, at: 1 } }, ids, 'b').complete).toBe(true);
    expect(chapterSummary(recordSkill(EMPTY_PROGRESS, 'clef', 0.2, 1), ids, 'b').weakSkills).toEqual(['clef']);
  });
  it('lưu theo hồ sơ, hỏng thì trả về rỗng', () => {
    const store = memoryStore();
    saveProgress('p1', recordSkill(EMPTY_PROGRESS, 'keys', 1, 1), store);
    expect(skillPercent(loadProgress('p1', store).skills.keys)).toBe(100);
    expect(loadProgress('p2', store).skills).toEqual({});
    store.setItem('vietpiano.music-intro.v1:bad', '{oops');
    expect(loadProgress('bad', store)).toEqual(EMPTY_PROGRESS);
  });
  it('tuỳ chọn', () => {
    const store = memoryStore();
    savePrefs({ ...loadPrefs(store), voice: false, bpm: 999 }, store);
    expect(loadPrefs(store)).toMatchObject({ voice: false, bpm: 160, viNames: true });
  });
});

describe('Chương 0', () => {
  it('đủ 7 bài 0.1–0.7, id bước không trùng trong bài', () => {
    expect(INTRO_LESSONS.map((l) => l.number)).toEqual(['0.1', '0.2', '0.3', '0.4', '0.5', '0.6', '0.7']);
    expect(INTRO_LESSON_IDS.at(-1)).toBe(FINAL_LESSON_ID);
    for (const l of INTRO_LESSONS) expect(new Set(l.steps.map((s) => s.id)).size).toBe(l.steps.length);
  });
  it('bài kiểm tra có 9 nhiệm vụ chấm điểm', () => {
    expect(scoredStepIds(INTRO_LESSONS[6])).toHaveLength(9);
  });
  it('đáp án và phạm vi hợp lệ', () => {
    for (const l of INTRO_LESSONS) {
      for (const s of l.steps) {
        expect(s.say.length).toBeGreaterThan(0);
        if (s.kind === 'choice') {
          expect(s.answer).toBeLessThan(s.options.length);
          if (s.optionImages) expect(s.optionImages).toHaveLength(s.options.length);
          if (s.optionSounds) expect(s.optionSounds).toHaveLength(s.options.length);
        }
        if (s.kind === 'find-keys') for (const t of s.targets) expect(t >= s.from && t <= s.to).toBe(true);
        if (s.kind === 'key-seq') for (const t of s.sequence) expect(t >= s.from && t <= s.to).toBe(true);
        if (s.kind === 'set-note') expect(setNoteReached(s.target, s.start)).toBe(false);
        if (s.kind === 'staff-tap') for (const r of s.rounds) expect(staffTargetStep(r.target)).toBeLessThanOrEqual(8);
      }
    }
  });
  it('bài 0.5 có khoá Fa thật', () => {
    const find = INTRO_LESSONS[4].steps.find((s) => s.id === 'find');
    expect(find?.kind === 'set-note' && find.clef).toBe('bass');
  });
  it('chấm dòng / khe và mục tiêu', () => {
    expect(staffTargetStep({ kind: 'line', number: 1 })).toBe(0);
    expect(staffTargetStep({ kind: 'space', number: 4 })).toBe(7);
    expect(exploreGoalReached({ ups: 2 }, { ups: 2, downs: 0, lefts: 0, rights: 0 })).toBe(true);
    expect(exploreGoalReached({ ups: 2 }, { ups: 1, downs: 0, lefts: 0, rights: 0 })).toBe(false);
    expect(setNoteReached({ duration: 'h' }, { ...DEFAULT_NOTE, duration: 'h' })).toBe(true);
    expect(setNoteReached({ midi: 67, duration: 'h' }, { ...DEFAULT_NOTE, duration: 'h' })).toBe(false);
  });
});
