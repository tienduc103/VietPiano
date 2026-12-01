import { AppVersion } from '../components/AppVersion';
import { PinShortcutButton } from '../components/shortcuts/PinShortcutButton';
import { Button, FullscreenButton, Icon } from '../components/ui';
import { INTRO_LESSONS, INTRO_LESSON_IDS, FINAL_LESSON_ID } from '../core/musicIntro/chapter';
import { chapterSummary, SKILLS, skillPercent } from '../core/musicIntro/progress';
import { useApp, type Route } from '../store/appStore';
import { useMusicIntro } from '../store/musicIntroStore';

/** Khối "Chương 0" đặt đầu màn "Làm quen từng nốt": bảy bài + đường vào công cụ. */
export function ChapterZeroCards({ onOpen }: { onOpen: (r: Route) => void }) {
  const lessons = useMusicIntro((s) => s.progress.lessons);
  return (
    <ol className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4" aria-label="Bài trong chương 0">
      {INTRO_LESSONS.map((l) => {
        const r = lessons[l.id];
        const status = r?.completed ? 'Đã xong' : r && r.stepIndex > 0 ? 'Đang học' : 'Chưa học';
        return (
          <li key={l.id}>
            <button
              type="button"
              onClick={() => onOpen({ name: 'music-intro-lesson', lessonId: l.id })}
              data-testid={`intro-card-${l.id}`}
              data-status={status}
              className={`grid h-full min-h-28 w-full content-start gap-1 rounded-2xl p-4 text-left text-white shadow-md transition-transform active:scale-95 ${r?.completed ? 'bg-gradient-to-br from-emerald-600 to-teal-500' : 'bg-gradient-to-br from-indigo-600 to-violet-500'}`}
            >
              <span className="text-sm font-semibold opacity-90"><span aria-hidden>{l.icon}</span> Bài {l.number}</span>
              <span className="text-lg leading-tight font-extrabold">{l.title}</span>
              <span className="text-xs opacity-90">{status}{r && r.bestScore > 0 ? ` · ${r.bestScore}%` : ''}</span>
            </button>
          </li>
        );
      })}
    </ol>
  );
}

/** Chương 0 + bộ công cụ + bảng kỹ năng (mỗi nhóm một điểm riêng). */
export function MusicIntroScreen() {
  const navigate = useApp((s) => s.navigate);
  const progress = useMusicIntro((s) => s.progress);
  const summary = chapterSummary(progress, INTRO_LESSON_IDS, FINAL_LESSON_ID);
  return (
    <div className="h-full overflow-y-auto" data-testid="music-intro">
      <div className="mx-auto max-w-6xl px-6 pt-[calc(1.5rem+env(safe-area-inset-top,0px)+var(--fullscreen-top-gap))] pb-16">
        <header className="flex flex-wrap items-center gap-3 pl-10">
          <Button variant="ghost" className="px-2" midiNav="back" aria-label="Về Làm quen từng nốt" onClick={() => navigate({ name: 'supplement' })} data-testid="music-intro-back">
            <Icon name="back" />
          </Button>
          <div className="min-w-0 flex-1">
            <div className="text-sm text-slate-500 dark:text-slate-400">Làm quen từng nốt · Chương 0</div>
            <h1 className="text-2xl font-extrabold">Khám phá âm nhạc và đàn piano</h1>
          </div>
          <span className="rounded-full bg-violet-100 px-3 py-1 text-sm font-bold text-violet-800 dark:bg-violet-950 dark:text-violet-200" data-testid="intro-progress">Đã xong {summary.doneLessons}/{summary.total}</span>
          <PinShortcutButton target={{ type: 'page', id: 'music-intro' }} />
          <FullscreenButton />
        </header>

        <div className="mt-5 flex flex-wrap gap-3">
          <Button variant="primary" onClick={() => navigate({ name: 'note-tool' })} data-testid="open-note-tool">🔎 Mở công cụ Khám phá nốt</Button>
          <Button onClick={() => navigate({ name: 'music-intro-lesson', lessonId: FINAL_LESSON_ID, placement: true })} data-testid="open-placement">📝 Đã biết rồi? Làm bài kiểm tra đầu vào</Button>
          <Button onClick={() => navigate({ name: 'lesson', lessonId: 'sup-c' })} data-testid="intro-to-first-note">🎵 Sang bài nốt Đô</Button>
        </div>
        {progress.placement && (
          <p className="mt-3 font-semibold" data-testid="placement-status">
            Kiểm tra đầu vào: {progress.placement.score}% — {progress.placement.passed ? 'đạt, có thể bỏ qua chương này (các bài vẫn mở).' : 'chưa đạt, hãy học các bài dưới đây.'}
          </p>
        )}
        {summary.complete && <p className="mt-3 rounded-xl bg-emerald-100 p-3 font-bold text-emerald-900 dark:bg-emerald-900/40 dark:text-emerald-100" data-testid="chapter-complete">🎉 Bạn đã hoàn thành chương nhập môn!</p>}

        <section className="mt-6" aria-label="Các bài học">
          <ChapterZeroCards onOpen={navigate} />
        </section>

        <section className="mt-8" aria-label="Kỹ năng" data-testid="skills">
          <h2 className="text-lg font-extrabold">Kỹ năng của bạn</h2>
          <div className="mt-2 grid gap-2 sm:grid-cols-2">
            {SKILLS.map((s) => {
              const pct = skillPercent(progress.skills[s.id]);
              return (
                <div key={s.id} className="rounded-xl bg-white/90 p-3 dark:bg-slate-800/90" data-testid={`skill-${s.id}`}>
                  <div className="flex justify-between text-sm font-semibold">
                    <span>{s.label}</span>
                    <span>{pct === null ? 'Chưa làm' : `${pct}%`}</span>
                  </div>
                  <div className="mt-1 h-2 overflow-hidden rounded-full bg-violet-100 dark:bg-slate-700"><div className={`h-full ${pct !== null && pct < 70 ? 'bg-amber-400' : 'bg-emerald-500'}`} style={{ width: `${pct ?? 0}%` }} /></div>
                </div>
              );
            })}
          </div>
          {summary.weakSkills.length > 0 && <p className="mt-2 text-sm" data-testid="weak-skills">Nên ôn thêm: {summary.weakSkills.map((id) => SKILLS.find((s) => s.id === id)?.label).join(', ')}.</p>}
        </section>
      </div>
      <AppVersion className="pb-[max(0.5rem,env(safe-area-inset-bottom))]" />
    </div>
  );
}
