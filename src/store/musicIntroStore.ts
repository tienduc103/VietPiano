import { create } from 'zustand';
import {
  EMPTY_PROGRESS,
  emptyLessonRecord,
  loadPrefs,
  loadProgress,
  recordSkill as addSkill,
  savePrefs,
  saveProgress,
  type IntroProgress,
  type LessonProgressRecord,
  type SkillId,
  type ToolPrefs,
} from '../core/musicIntro/progress';

interface MusicIntroStore {
  profileId: string | null;
  progress: IntroProgress;
  prefs: ToolPrefs;
  load: (profileId: string | null) => void;
  setPrefs: (patch: Partial<ToolPrefs>) => void;
  mutate: (fn: (p: IntroProgress) => IntroProgress) => void;
  recordSkill: (skill: SkillId, score: number) => void;
  updateLesson: (id: string, fn: (r: LessonProgressRecord) => LessonProgressRecord) => void;
}

/** Tiến độ chương nhập môn + bộ công cụ của hồ sơ đang chọn; ghi ngay sau mỗi thay đổi. */
export const useMusicIntro = create<MusicIntroStore>((set, get) => ({
  profileId: null,
  progress: EMPTY_PROGRESS,
  prefs: loadPrefs(),
  load: (profileId) => set({ profileId, progress: loadProgress(profileId) }),
  setPrefs: (patch) => {
    const prefs = { ...get().prefs, ...patch };
    savePrefs(prefs);
    set({ prefs });
  },
  mutate: (fn) => {
    const progress = fn(get().progress);
    saveProgress(get().profileId, progress);
    set({ progress });
  },
  recordSkill: (skill, score) => get().mutate((p) => addSkill(p, skill, score, Date.now())),
  updateLesson: (id, fn) => get().mutate((p) => ({ ...p, lessons: { ...p.lessons, [id]: fn(p.lessons[id] ?? emptyLessonRecord()) } })),
}));
