/**
 * Tiến độ chương nhập môn + bộ công cụ theo hồ sơ: localStorage khoá riêng → KHÔNG đụng tiến độ giáo trình / trò chơi cũ, không cần migration.
 * Lỗi đọc / ghi (chế độ riêng tư, bộ nhớ đầy) → app vẫn chạy.
 */
import { DURATION_BEATS } from '../lessons/types';
import { PIANO_MAX_MIDI, PIANO_MIN_MIDI } from '../music/notes';
import { EMPTY_EAR_STATS, type EarStats } from './earTraining';
import { createMelody, MAX_MELODY_ITEMS, MELODY_SCHEMA, type Melody, type MelodyItem } from './melody';
import { clampBpm } from './note';

export const SKILLS = [
  { id: 'staff', label: 'Nhận diện khuông nhạc' },
  { id: 'pitch', label: 'Hiểu cao độ' },
  { id: 'duration', label: 'Hiểu trường độ' },
  { id: 'clef', label: 'Nhận diện khoá nhạc' },
  { id: 'keys', label: 'Nhận diện phím piano' },
  { id: 'compare', label: 'So sánh nốt nhạc' },
  { id: 'ear-pitch', label: 'Luyện nghe cao độ' },
  { id: 'ear-duration', label: 'Luyện nghe trường độ' },
  { id: 'compose', label: 'Tạo giai điệu' },
  { id: 'replay', label: 'Chơi lại giai điệu' },
] as const;

export type SkillId = (typeof SKILLS)[number]['id'];

export interface SkillRecord {
  /** Tổng điểm đã nhận (mỗi lượt 0–1). */
  earned: number;
  total: number;
  lastAt: number;
  /** Điểm lượt gần đây 0–100 (để thấy tiến bộ). */
  history: number[];
}

export interface LessonProgressRecord {
  /** Bước đang học (Tiếp tục từ bước đang học). */
  stepIndex: number;
  completedSteps: string[];
  /** Điểm 0–1 của từng bước chấm điểm. */
  stepScores: Record<string, number>;
  completed: boolean;
  bestScore: number;
  attempts: number;
  lastAt: number;
}

export interface IntroProgress {
  schema: number;
  lessons: Record<string, LessonProgressRecord>;
  skills: Partial<Record<SkillId, SkillRecord>>;
  /** Bài kiểm tra đầu vào đã đạt → gợi ý bỏ qua chương; bài học vẫn mở. */
  placement: { passed: boolean; score: number; at: number } | null;
  ear: EarStats;
  challengeStars: Record<string, number>;
}

export const EMPTY_PROGRESS: IntroProgress = { schema: 1, lessons: {}, skills: {}, placement: null, ear: EMPTY_EAR_STATS, challengeStars: {} };

const MAX_SKILL_HISTORY = 40;

export function recordSkill(p: IntroProgress, skill: SkillId, score: number, at: number): IntroProgress {
  const clamped = Math.max(0, Math.min(1, score));
  const r = p.skills[skill] ?? { earned: 0, total: 0, lastAt: 0, history: [] };
  return {
    ...p,
    skills: { ...p.skills, [skill]: { earned: r.earned + clamped, total: r.total + 1, lastAt: at, history: [...r.history, Math.round(clamped * 100)].slice(-MAX_SKILL_HISTORY) } },
  };
}

export function skillPercent(r: SkillRecord | undefined): number | null {
  return r && r.total > 0 ? Math.round((r.earned / r.total) * 100) : null;
}

export function emptyLessonRecord(): LessonProgressRecord {
  return { stepIndex: 0, completedSteps: [], stepScores: {}, completed: false, bestScore: 0, attempts: 0, lastAt: 0 };
}

export const PASS_PERCENT = 70;

/** Sai nhiều lần vẫn có điểm vì đây là lúc mới học: lần 1 = 1, lần 2 = 0,7, sau đó 0,4. */
export function attemptScore(wrongTries: number): number {
  return wrongTries <= 0 ? 1 : wrongTries === 1 ? 0.7 : 0.4;
}

export function lessonPercent(stepScores: Record<string, number>, scoredStepIds: readonly string[]): number {
  if (scoredStepIds.length === 0) return 100;
  const sum = scoredStepIds.reduce((s, id) => s + (stepScores[id] ?? 0), 0);
  return Math.round((sum / scoredStepIds.length) * 100);
}

export interface ChapterSummary {
  /** Đạt mức đề xuất hoàn thành: bài kiểm tra ≥ 70% và xong mọi hoạt động bắt buộc, hoặc đã đạt kiểm tra đầu vào. */
  complete: boolean;
  doneLessons: number;
  total: number;
  /** Kỹ năng dưới 70% — gợi ý ôn, KHÔNG khoá gì. */
  weakSkills: SkillId[];
}

export function chapterSummary(p: IntroProgress, lessonIds: readonly string[], finalLessonId: string): ChapterSummary {
  const doneLessons = lessonIds.filter((id) => p.lessons[id]?.completed).length;
  const finalOk = (p.lessons[finalLessonId]?.bestScore ?? 0) >= PASS_PERCENT;
  const weakSkills = SKILLS.filter((s) => {
    const pct = skillPercent(p.skills[s.id]);
    return pct !== null && pct < PASS_PERCENT;
  }).map((s) => s.id);
  return { complete: !!p.placement?.passed || (finalOk && doneLessons === lessonIds.length), doneLessons, total: lessonIds.length, weakSkills };
}

// ─── Lưu trữ ───────────────────────────────────────────────────────────────────────────────────

export interface KeyValueStore {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

function defaultStore(): KeyValueStore | null {
  try {
    return typeof localStorage === 'undefined' ? null : localStorage;
  } catch {
    return null;
  }
}

const profileKey = (id: string | null) => id ?? 'guest';
const progressKey = (id: string | null) => `vietpiano.music-intro.v1:${profileKey(id)}`;
const melodiesKey = (id: string | null) => `vietpiano.melodies.v1:${profileKey(id)}`;
const draftKey = (id: string | null) => `vietpiano.melody-draft.v1:${profileKey(id)}`;

function readJson(store: KeyValueStore | null, key: string): unknown {
  try {
    const raw = store?.getItem(key);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function writeJson(store: KeyValueStore | null, key: string, value: unknown): void {
  try {
    store?.setItem(key, JSON.stringify(value));
  } catch {
    // bộ nhớ đầy / chế độ riêng tư
  }
}

export function loadProgress(profileId: string | null, store = defaultStore()): IntroProgress {
  const raw = readJson(store, progressKey(profileId)) as Partial<IntroProgress> | null;
  if (!raw || typeof raw !== 'object') return { ...EMPTY_PROGRESS };
  return {
    schema: 1,
    lessons: raw.lessons && typeof raw.lessons === 'object' ? raw.lessons : {},
    skills: raw.skills && typeof raw.skills === 'object' ? raw.skills : {},
    placement: raw.placement ?? null,
    ear: { ...EMPTY_EAR_STATS, ...(raw.ear ?? {}) },
    challengeStars: raw.challengeStars && typeof raw.challengeStars === 'object' ? raw.challengeStars : {},
  };
}

export function saveProgress(profileId: string | null, p: IntroProgress, store = defaultStore()): void {
  writeJson(store, progressKey(profileId), p);
}

export function sanitizeItem(raw: unknown): MelodyItem | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Record<string, unknown>;
  if (typeof r.id !== 'string' || typeof r.duration !== 'string' || !(r.duration in DURATION_BEATS)) return null;
  const midi = r.midi === null ? null : typeof r.midi === 'number' && Number.isInteger(r.midi) && r.midi >= PIANO_MIN_MIDI && r.midi <= PIANO_MAX_MIDI ? r.midi : undefined;
  if (midi === undefined) return null;
  return { id: r.id, midi, duration: r.duration as MelodyItem['duration'], spelling: r.spelling === 'flat' ? 'flat' : 'sharp' };
}

export function sanitizeMelody(raw: unknown): Melody | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Partial<Melody>;
  if (typeof r.id !== 'string' || !Array.isArray(r.items)) return null;
  const items = r.items.map(sanitizeItem).filter((x): x is MelodyItem => x !== null).slice(0, MAX_MELODY_ITEMS);
  const now = typeof r.updatedAt === 'number' ? r.updatedAt : 0;
  return {
    ...createMelody({ id: r.id }, now),
    schema: MELODY_SCHEMA,
    profileId: typeof r.profileId === 'string' ? r.profileId : null,
    name: typeof r.name === 'string' && r.name.trim() ? r.name.slice(0, 60) : 'Giai điệu',
    items,
    bpm: clampBpm(Number(r.bpm)),
    timeSignature: [4, 4],
    clef: r.clef === 'bass' ? 'bass' : 'treble',
    createdAt: typeof r.createdAt === 'number' ? r.createdAt : now,
    updatedAt: now,
  };
}

export function loadMelodies(profileId: string | null, store = defaultStore()): Melody[] {
  const raw = readJson(store, melodiesKey(profileId));
  if (!Array.isArray(raw)) return [];
  return raw.map(sanitizeMelody).filter((m): m is Melody => m !== null).sort((a, b) => b.updatedAt - a.updatedAt);
}

export function saveMelody(profileId: string | null, melody: Melody, now: number, store = defaultStore()): Melody[] {
  const saved: Melody = { ...melody, profileId, updatedAt: now };
  const list = [saved, ...loadMelodies(profileId, store).filter((m) => m.id !== melody.id)];
  writeJson(store, melodiesKey(profileId), list);
  return list;
}

export function deleteMelody(profileId: string | null, id: string, store = defaultStore()): Melody[] {
  const list = loadMelodies(profileId, store).filter((m) => m.id !== id);
  writeJson(store, melodiesKey(profileId), list);
  return list;
}

export function duplicateMelody(profileId: string | null, id: string, newId: string, now: number, store = defaultStore()): Melody[] {
  const source = loadMelodies(profileId, store).find((m) => m.id === id);
  if (!source) return loadMelodies(profileId, store);
  return saveMelody(profileId, { ...source, id: newId, name: `${source.name} (bản sao)`.slice(0, 60), createdAt: now }, now, store);
}

/** Nháp đang soạn: tự lưu để đóng công cụ giữa chừng không mất. */
export function loadDraft(profileId: string | null, store = defaultStore()): Melody | null {
  return sanitizeMelody(readJson(store, draftKey(profileId)));
}

export function saveDraft(profileId: string | null, draft: Melody, store = defaultStore()): void {
  writeJson(store, draftKey(profileId), draft);
}

// ─── Tuỳ chọn hiển thị ────────────────────────────────────────────────────────────────────────

export interface ToolPrefs {
  viNames: boolean;
  intlNames: boolean;
  octave: boolean;
  keyLabels: boolean;
  keyHint: boolean;
  autoPitch: boolean;
  autoDuration: boolean;
  clicks: boolean;
  beatBar: boolean;
  voice: boolean;
  captions: boolean;
  animation: boolean;
  bpm: number;
}

export const DEFAULT_PREFS: ToolPrefs = {
  viNames: true,
  intlNames: true,
  octave: true,
  keyLabels: true,
  keyHint: true,
  autoPitch: true,
  autoDuration: false,
  clicks: false,
  beatBar: true,
  voice: true,
  captions: true,
  animation: true,
  bpm: 60,
};

const PREFS_KEY = 'vietpiano.note-tool.prefs.v1';

export function sanitizePrefs(raw: unknown): ToolPrefs {
  const out = { ...DEFAULT_PREFS };
  if (!raw || typeof raw !== 'object') return out;
  const r = raw as Record<string, unknown>;
  for (const k of Object.keys(DEFAULT_PREFS) as (keyof ToolPrefs)[]) {
    if (k === 'bpm') continue;
    if (typeof r[k] === 'boolean') out[k] = r[k] as boolean;
  }
  out.bpm = typeof r.bpm === 'number' ? clampBpm(r.bpm) : DEFAULT_PREFS.bpm;
  return out;
}

export function loadPrefs(store = defaultStore()): ToolPrefs {
  return sanitizePrefs(readJson(store, PREFS_KEY));
}

export function savePrefs(p: ToolPrefs, store = defaultStore()): void {
  writeJson(store, PREFS_KEY, p);
}
