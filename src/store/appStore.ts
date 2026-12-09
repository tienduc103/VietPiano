import { create } from 'zustand';
import {
  loadRecentLessons,
  progressStorage,
  pushRecentLesson,
  type LessonProgress,
  type PracticeSession,
} from '../core/storage/ProgressStorage';
import type { BalloonSettings } from '../core/balloonPop/storage';
import type { ArcadeKind } from '../core/games/arcade';
import type { GameKind } from '../core/games/gameForLesson';

export type LessonStage = 'review' | 'game';

/** Mở thẳng một trò trong mục Trò chơi (lối tắt): trò tự do theo mức chơi, hoặc trò của một buổi học. */
export type GamesOpen = { type: 'arcade'; kind: ArcadeKind; variant: string } | { type: 'lesson'; lessonId: string; kind: GameKind };

/** Chế độ của Công cụ Khám phá nốt. */
export type NoteToolTab = 'explore' | 'compare' | 'melody' | 'ear' | 'challenge';

export type Route =
  | { name: 'dashboard' }
  | { name: 'curriculum'; levelId?: string }
  /** Giáo trình bổ sung "Làm quen từng nốt" (danh sách nốt). Buổi học mở bằng route `lesson` như giáo trình chính. */
  | { name: 'supplement' }
  /** "Khám phá nốt nhạc": danh sách 11 buổi (buổi học mở bằng route `lesson`, lessonId "nd-…"). */
  | { name: 'note-discovery' }
  /** Chương 0 "Khám phá âm nhạc và đàn piano" (đầu giáo trình Làm quen từng nốt). */
  | { name: 'music-intro' }
  /** Một bài của chương 0; `placement`: làm bài 0.7 như kiểm tra đầu vào. */
  | { name: 'music-intro-lesson'; lessonId: string; placement?: boolean }
  /** Công cụ Khám phá nốt (khác giáo trình "Khám phá nốt nhạc" 11 buổi). */
  | { name: 'note-tool'; tab?: NoteToolTab }
  /** "Khám phá âm thanh — Cao độ và Trường độ": bài nhập môn của "Làm quen từng nốt" (docs/sound-explore.md). */
  | { name: 'sound-explore' }
  /** `stage`: mở thẳng phần Luyện tập / Trò chơi sau buổi (nút trên thẻ buổi học). */
  | { name: 'lesson'; lessonId: string; stage?: LessonStage }
  | { name: 'library' }
  /** Thư viện bài hát: trang riêng gồm mọi bài hát, có tuyển tập khuông đôi. */
  | { name: 'song-library' }
  /** Mục Trò chơi: mọi trò của các buổi học + trò chơi tự do. `open`: vào thẳng một trò (lối tắt). */
  | { name: 'games'; open?: GamesOpen }
  /** Săn nốt (Note Hunter): bản nhạc tự chạy, dừng ở nốt mục tiêu chờ người chơi đánh đúng. */
  | { name: 'note-hunter' }
  /** Flappy Note: chim bay qua ống, mỗi nốt đánh đúng là một lần vỗ cánh. */
  | { name: 'flappy-note' }
  /** Bóng bay nốt nhạc: bóng bay lên trên phím đàn, đánh đúng nốt để nổ bóng. */
  | {
      name: 'balloon-pop';
      /** Cấu hình sẵn khi mở từ bài học (vd Tìm nốt Đô) — chỉ áp cho lần mở này, chưa lưu tới khi người chơi đổi cài đặt. */
      preset?: Partial<BalloonSettings>;
      /** Nút "Quay lại" về màn này thay vì mục Trò chơi. */
      returnTo?: Route;
    }
  /** Thu hoạch cà chua: đọc nốt để giúp thỏ thu hoạch nông trại. */
  | { name: 'tomato-harvest' }
  /** VietPiano F1 Racing: đọc nốt để giữ tốc độ, hai phím đàn để đổi làn. */
  | { name: 'f1-racing' }
  /** Đố bé nốt gì?: cô giáo hỏi, bé chạm hình nốt đúng trên khuông (cao độ / trường độ). */
  | { name: 'note-quiz' }
  /** Cầu vồng hai bàn tay: tám nốt Đô trưởng từng tay / hai tay (docs/rainbow-hands.md). */
  | { name: 'rainbow-hands' }
  /** 5 ngón – 8 nốt liên tục: chuỗi 8 nốt sinh tự động trong vị trí 5 ngón (tay phải / trái / luân phiên / hai tay). */
  | { name: 'five-finger' }
  /** `fromSongs`: mở từ Thư viện bài hát → nút quay lại / "Về thư viện" trở về trang đó.
   *  `measures`: luyện riêng đoạn ô [từ, tới] (số ô in trên bản nhạc, ô lấy đà = 0). */
  | { name: 'practice'; lessonId: string; fromSongs?: boolean; measures?: [number, number] }
  /** AI Piano Coach: ghi bài đàn → chấm theo bản nhạc → lỗi trên khuông, nhận xét, bài luyện sửa lỗi (docs/ai-coach). */
  | { name: 'coach'; lessonId?: string; measures?: [number, number]; bpm?: number; hand?: 'both' | 'right' | 'left'; returnTo?: 'technique' }
  /** Luyện kỹ thuật ngón tay + AI Smart Practice (docs/finger-coach): giáo trình kỹ thuật, bài hôm nay, đoạn khó, tiến bộ. */
  | { name: 'technique'; tab?: 'today' | 'library' | 'passages' | 'progress' }
  /** `section`: cuộn tới một mục (vd "Quản lý lối tắt" từ menu lối tắt ở trang chủ). */
  | { name: 'settings'; section?: 'shortcuts' };

/** Màn hình mở đầu: Dashboard giáo trình; "?screen=library" / "?screen=curriculum" / "?screen=games" mở thẳng màn đó (đường tắt, dùng cả trong e2e). */
export function initialRoute(search = typeof location === 'undefined' ? '' : location.search): Route {
  const screen = new URLSearchParams(search).get('screen');
  if (screen === 'library') return { name: 'library' };
  if (screen === 'song-library') return { name: 'song-library' };
  if (screen === 'curriculum') return { name: 'curriculum' };
  if (screen === 'supplement') return { name: 'supplement' };
  if (screen === 'note-discovery') return { name: 'note-discovery' };
  if (screen === 'music-intro') return { name: 'music-intro' };
  if (screen === 'note-tool') return { name: 'note-tool' };
  if (screen === 'sound-explore') return { name: 'sound-explore' };
  if (screen === 'games') return { name: 'games' };
  if (screen === 'note-hunter') return { name: 'note-hunter' };
  if (screen === 'flappy-note') return { name: 'flappy-note' };
  if (screen === 'balloon-pop') return { name: 'balloon-pop' };
  if (screen === 'tomato-harvest') return { name: 'tomato-harvest' };
  if (screen === 'f1-racing') return { name: 'f1-racing' };
  if (screen === 'note-quiz') return { name: 'note-quiz' };
  if (screen === 'rainbow-hands') return { name: 'rainbow-hands' };
  if (screen === 'five-finger') return { name: 'five-finger' };
  if (screen === 'coach') return { name: 'coach' };
  if (screen === 'technique') return { name: 'technique' };
  // "?screen=practice&lesson=<mã bài>" — mở thẳng màn Luyện tập một bài (link gửi qua điện thoại); bài bài hát (song-*) ← về Thư viện bài hát.
  const lesson = new URLSearchParams(search).get('lesson');
  if (screen === 'practice' && lesson) return { name: 'practice', lessonId: lesson, ...(lesson.startsWith('song-') ? { fromSongs: true } : {}) };
  return { name: 'dashboard' };
}

interface AppStore {
  route: Route;
  /** Màn trước đó (nút "Quay lại" ở Cài đặt). */
  previous: Route | null;
  progress: Record<string, LessonProgress>;
  /** Toàn bộ lịch sử phiên — để đánh giá và gợi ý bài theo từng hồ sơ người học. */
  sessions: PracticeSession[];
  /** Đã đọc xong tiến độ + lịch sử phiên từ bộ nhớ (kể cả khi đọc lỗi) — Lối tắt thông minh chờ cờ này. */
  progressLoaded: boolean;
  recent: string[];
  navigate: (route: Route) => void;
  back: () => void;
  /** `measures`: mở để luyện riêng đoạn ô nhịp [từ, tới]. `fromSongs`: nút quay lại về Thư viện bài hát (mặc định theo màn đang mở). */
  openLesson: (lessonId: string, measures?: [number, number], fromSongs?: boolean) => void;
  loadProgress: () => Promise<void>;
  recordSession: (session: PracticeSession) => Promise<void>;
  clearProgress: () => Promise<void>;
}

export const useApp = create<AppStore>((set, get) => ({
  route: initialRoute(),
  previous: null,
  progress: {},
  sessions: [],
  progressLoaded: false,
  recent: loadRecentLessons(),
  navigate: (route) => set({ route, previous: get().route }),
  back: () => set({ route: get().previous ?? { name: 'dashboard' }, previous: null }),
  openLesson: (lessonId, measures, songs) => {
    const from = get().route;
    // "Bài tiếp theo" trong màn Luyện tập giữ nguyên trang thư viện đã mở bài.
    const fromSongs = songs ?? (from.name === 'song-library' || (from.name === 'practice' && from.fromSongs));
    set({
      route: { name: 'practice', lessonId, ...(fromSongs ? { fromSongs } : {}), ...(measures ? { measures } : {}) },
      previous: from,
      recent: pushRecentLesson(lessonId),
    });
  },
  loadProgress: async () => {
    try {
      const [progress, sessions] = await Promise.all([progressStorage.getAllProgress(), progressStorage.getAllSessions()]);
      set({ progress, sessions, progressLoaded: true });
    } catch (err) {
      console.warn('[VietPiano] Không đọc được tiến độ', err);
      set({ progressLoaded: true });
    }
  },
  recordSession: async (session) => {
    try {
      const updated = await progressStorage.recordSession(session);
      set({ progress: { ...get().progress, [updated.lessonId]: updated }, sessions: [...get().sessions, session] });
    } catch (err) {
      console.warn('[VietPiano] Không lưu được phiên luyện tập', err);
    }
  },
  clearProgress: async () => {
    await progressStorage.clearAll();
    set({ progress: {}, sessions: [] });
  },
}));
