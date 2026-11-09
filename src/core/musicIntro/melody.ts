/**
 * Giai điệu tự tạo: dữ liệu nguồn (mỗi phần tử một nốt / dấu lặng với trường độ NGUYÊN VẸN), bộ biên tập có hoàn tác và
 * phép dàn trang thành các ô nhịp (nốt vượt vạch nhịp được tách thành các đoạn nối bằng dấu nối — âm thanh vẫn một nốt).
 */
import { DURATION_BEATS, type Clef, type Duration, type Lesson, type LessonNote } from '../lessons/types';
import { applyArrow, clampBpm, DEFAULT_BPM, type Arrow, type ToolNote } from './note';
import { pitchName, spellMidi, type Spelling, type StepMode } from './pitch';
import type { TimelineEvent } from './playback';

export const MELODY_SCHEMA = 1;
export const MAX_MELODY_ITEMS = 96;
const MAX_HISTORY = 100;

export interface MelodyItem {
  id: string;
  /** null = dấu lặng. */
  midi: number | null;
  /** Kiểu rộng (`Duration`) để sau này thêm nốt chấm dôi không đổi dữ liệu. */
  duration: Duration;
  spelling: Spelling;
}

export interface Melody {
  id: string;
  schema: number;
  profileId: string | null;
  name: string;
  items: MelodyItem[];
  bpm: number;
  timeSignature: [number, 4 | 8];
  clef: Clef;
  createdAt: number;
  updatedAt: number;
}

export function createMelody(partial: Partial<Melody> & Pick<Melody, 'id'>, now: number): Melody {
  return { schema: MELODY_SCHEMA, profileId: null, name: 'Giai điệu của tôi', items: [], bpm: DEFAULT_BPM, timeSignature: [4, 4], clef: 'treble', createdAt: now, updatedAt: now, ...partial };
}

// ─── Bộ biên tập ────────────────────────────────────────────────────────────────────────────────

interface Snapshot {
  items: MelodyItem[];
  selected: number | null;
}

export interface EditorState extends Snapshot {
  past: Snapshot[];
  future: Snapshot[];
  nextId: number;
}

export type EditorAction =
  | { type: 'add'; note: ToolNote }
  | { type: 'add-rest'; duration: Duration }
  | { type: 'insert'; note: ToolNote; where: 'before' | 'after' }
  | { type: 'remove' }
  | { type: 'duplicate' }
  | { type: 'move'; dir: -1 | 1 }
  | { type: 'arrow'; arrow: Arrow; mode: StepMode }
  | { type: 'set-pitch'; midi: number; spelling?: Spelling }
  | { type: 'select'; index: number | null }
  | { type: 'clear' }
  | { type: 'undo' }
  | { type: 'redo' };

export function createEditor(items: readonly MelodyItem[] = []): EditorState {
  const max = items.reduce((m, it) => Math.max(m, Number(it.id.replace(/\D/g, '')) || 0), 0);
  return { items: [...items], selected: null, past: [], future: [], nextId: max + 1 };
}

function commit(s: EditorState, items: MelodyItem[], selected: number | null, nextId = s.nextId): EditorState {
  return { items, selected, nextId, past: [...s.past, { items: s.items, selected: s.selected }].slice(-MAX_HISTORY), future: [] };
}

function itemOf(note: ToolNote, id: number): MelodyItem {
  return { id: `n${id}`, midi: note.midi, duration: note.duration, spelling: note.spelling };
}

export function melodyReducer(s: EditorState, a: EditorAction): EditorState {
  const sel = s.selected;
  const hasSel = sel !== null && sel >= 0 && sel < s.items.length;
  const full = s.items.length >= MAX_MELODY_ITEMS;
  const replace = (i: number, patch: Partial<MelodyItem>) => s.items.map((it, k) => (k === i ? { ...it, ...patch } : it));
  switch (a.type) {
    case 'add':
      if (full) return s;
      return commit(s, [...s.items, itemOf(a.note, s.nextId)], null, s.nextId + 1);
    case 'add-rest': {
      if (full) return s;
      return commit(s, [...s.items, { id: `n${s.nextId}`, midi: null, duration: a.duration, spelling: 'sharp' }], null, s.nextId + 1);
    }
    case 'insert': {
      if (full) return s;
      const at = !hasSel ? s.items.length : a.where === 'before' ? sel : sel + 1;
      return commit(s, [...s.items.slice(0, at), itemOf(a.note, s.nextId), ...s.items.slice(at)], at, s.nextId + 1);
    }
    case 'remove': {
      if (!hasSel) return s;
      const items = s.items.filter((_, i) => i !== sel);
      return commit(s, items, items.length === 0 ? null : Math.min(sel, items.length - 1));
    }
    case 'duplicate': {
      if (!hasSel || full) return s;
      const copy = { ...s.items[sel], id: `n${s.nextId}` };
      return commit(s, [...s.items.slice(0, sel + 1), copy, ...s.items.slice(sel + 1)], sel + 1, s.nextId + 1);
    }
    case 'move': {
      if (!hasSel) return s;
      const to = sel + a.dir;
      if (to < 0 || to >= s.items.length) return s;
      const items = [...s.items];
      [items[sel], items[to]] = [items[to], items[sel]];
      return commit(s, items, to);
    }
    case 'arrow': {
      if (!hasSel) return s;
      const it = s.items[sel];
      // Dấu lặng: chỉ đổi được trường độ.
      const note: ToolNote = { midi: it.midi ?? 60, duration: it.duration as ToolNote['duration'], spelling: it.spelling };
      if (it.midi === null && (a.arrow === 'up' || a.arrow === 'down')) return s;
      const r = applyArrow(note, a.arrow, a.mode);
      if (!r.changed) return s;
      return commit(s, replace(sel, { midi: it.midi === null ? null : r.note.midi, duration: r.note.duration, spelling: r.note.spelling }), sel);
    }
    case 'set-pitch': {
      if (!hasSel || s.items[sel].midi === null || s.items[sel].midi === a.midi) return s;
      return commit(s, replace(sel, { midi: a.midi, spelling: a.spelling ?? s.items[sel].spelling }), sel);
    }
    case 'select':
      return { ...s, selected: a.index !== null && a.index >= 0 && a.index < s.items.length ? a.index : null };
    case 'clear':
      return s.items.length === 0 ? s : commit(s, [], null);
    case 'undo': {
      const prev = s.past[s.past.length - 1];
      if (!prev) return s;
      return { ...s, ...prev, past: s.past.slice(0, -1), future: [{ items: s.items, selected: s.selected }, ...s.future] };
    }
    case 'redo': {
      const next = s.future[0];
      if (!next) return s;
      return { ...s, ...next, past: [...s.past, { items: s.items, selected: s.selected }], future: s.future.slice(1) };
    }
  }
}

// ─── Dàn trang ô nhịp ───────────────────────────────────────────────────────────────────────────

export interface Fragment {
  /** Phần tử nguồn; -1 = dấu lặng lấp đầy ô cuối (chỉ để vẽ, không thuộc dữ liệu). */
  itemIndex: number;
  midi: number | null;
  spelling: Spelling;
  duration: Duration;
  tieToNext: boolean;
}

const FILL_ORDER: readonly Duration[] = ['w', 'hd', 'h', 'qd', 'q', '8d', '8', '16'];
const REST_FILL: readonly Duration[] = ['w', 'h', 'q', '8', '16'];
const EPS = 1e-9;

/** Tách một số phách (bội của 1/4) thành các hình nốt, dài trước. */
export function beatsToDurations(beats: number): Duration[] {
  const out: Duration[] = [];
  let left = beats;
  for (const d of FILL_ORDER) {
    while (left + EPS >= DURATION_BEATS[d]) {
      out.push(d);
      left -= DURATION_BEATS[d];
    }
  }
  return out;
}

/** Dấu lặng lấp phần còn lại của ô, canh theo phách: đang ở phách 2 → đen, rồi trắng (không dùng chấm dôi). */
function fillRests(pos: number, measure: number): Duration[] {
  const out: Duration[] = [];
  let p = pos;
  while (measure - p > EPS) {
    const d = REST_FILL.find((x) => {
      const b = DURATION_BEATS[x];
      return b <= measure - p + EPS && Math.abs(p / b - Math.round(p / b)) < EPS;
    });
    if (!d) break;
    out.push(d);
    p += DURATION_BEATS[d];
  }
  return out;
}

export function measureBeats(ts: [number, 4 | 8]): number {
  return (ts[0] * 4) / ts[1];
}

/** Mỗi ô đủ phách; nốt vắt qua vạch nhịp thành các đoạn có `tieToNext`, dấu lặng thì tách không nối. Không làm đổi độ dài. */
export function layoutMelody(items: readonly MelodyItem[], ts: [number, 4 | 8] = [4, 4]): Fragment[] {
  const measure = measureBeats(ts);
  const out: Fragment[] = [];
  let pos = 0;
  items.forEach((it, itemIndex) => {
    let left = DURATION_BEATS[it.duration];
    while (left > EPS) {
      const room = measure - pos;
      const part = Math.min(left, room);
      const durations = beatsToDurations(part);
      left -= part;
      durations.forEach((duration, i) => {
        const more = i < durations.length - 1 || left > EPS;
        out.push({ itemIndex, midi: it.midi, spelling: it.spelling, duration, tieToNext: it.midi !== null && more });
      });
      pos += part;
      if (measure - pos < EPS) pos = 0;
    }
  });
  if (pos > EPS || items.length === 0) {
    for (const duration of items.length === 0 ? (['w'] as Duration[]) : fillRests(pos, measure)) out.push({ itemIndex: -1, midi: null, spelling: 'sharp', duration, tieToNext: false });
  }
  return out;
}

/** Bài học ảo để dùng lại `renderScore` (mỗi đoạn một `LessonNote`). */
export function fragmentsToLesson(fragments: readonly Fragment[], meta: { clef: Clef; timeSignature: [number, 4 | 8]; bpm: number; name?: string }): Lesson {
  const notes: LessonNote[] = fragments.map((f) => {
    if (f.midi === null) return { pitch: 'R', midi: -1, duration: f.duration, rest: true };
    return { pitch: pitchName(spellMidi(f.midi, f.spelling)), midi: f.midi, duration: f.duration, ...(f.tieToNext ? { tie: true } : {}) };
  });
  return {
    id: 'user-melody',
    title: meta.name ?? 'Giai điệu',
    description: '',
    category: 'song',
    clef: meta.clef,
    timeSignature: meta.timeSignature,
    difficulty: 1,
    hand: meta.clef === 'bass' ? 'left' : 'right',
    notes,
    tempo: clampBpm(meta.bpm),
  };
}

/** Dòng thời gian phát — tính từ dữ liệu nguồn, KHÔNG từ các đoạn dàn trang, nên dấu nối không làm nốt kêu lại. */
export function melodyTimeline(items: readonly MelodyItem[]): TimelineEvent[] {
  let beat = 0;
  return items.map((it, index) => {
    const e: TimelineEvent = { index, midi: it.midi, startBeat: beat, beats: DURATION_BEATS[it.duration] };
    beat += e.beats;
    return e;
  });
}

export function melodyBeats(items: readonly MelodyItem[]): number {
  return items.reduce((s, it) => s + DURATION_BEATS[it.duration], 0);
}
