import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { CURRICULUM } from '../core/curriculum/content/curriculum';
import { GUEST_PROFILE } from '../core/curriculum/progress';
import { text } from '../core/curriculum/types';
import { achievements, currentLevel, lessonStatus, levelProgress } from '../core/curriculum/unlock';
import type { TodayItem } from '../core/technique/recommend';
import { useApp, type Route } from '../store/appStore';
import { useCurriculum } from '../store/curriculumStore';
import { activeProfile, useProfiles } from '../store/profileStore';
import { useSettings } from '../store/settingsStore';
import { useUiMode } from '../hooks/useUiMode';
import { Button, FullscreenButton, Icon, formatDuration } from '../components/ui';
import { AppVersion } from '../components/AppVersion';
import { UpdateBanner } from '../components/UpdateBanner';
import { MicError } from '../components/MicPanel';
import { ProfileSwitcher } from '../components/ProfileSwitcher';
import { LessonLibrary } from '../components/LessonLibrary';
import { SmartShortcutBar } from '../components/shortcuts/SmartShortcutBar';

const scrollToLibrary = (behavior: ScrollBehavior) => document.getElementById('library')?.scrollIntoView({ behavior, block: 'start' });

type UiModeSetting = 'auto' | 'kids' | 'adult';
const UI_MODE_LABEL: Record<UiModeSetting, string> = { auto: 'Tự động', kids: 'Trẻ em', adult: 'Người lớn' };
/** Nút giao diện xoay vòng Tự động → Trẻ em → Người lớn → Tự động. */
const UI_MODE_NEXT: Record<UiModeSetting, UiModeSetting> = { auto: 'kids', kids: 'adult', adult: 'auto' };

/** Lộ trình nhập môn cho bé, theo thứ tự: âm thanh cao/thấp/dài/ngắn → Chương 0 (khuông, phím đàn) → từng nốt → trộn nốt → đố hình nốt. */
const INTRO_STEPS: { route: Route; icon: string; label: string; testId: string }[] = [
  { route: { name: 'sound-explore' }, icon: '🚀', label: 'Âm thanh', testId: 'open-sound-explore' },
  { route: { name: 'music-intro' }, icon: '🎼', label: 'Chương 0', testId: 'open-music-intro' },
  { route: { name: 'supplement' }, icon: '🎵', label: 'Làm quen nốt', testId: 'open-supplement' },
  { route: { name: 'note-discovery' }, icon: '🎹', label: 'Khám phá nốt', testId: 'open-note-discovery' },
  { route: { name: 'note-quiz' }, icon: '❓', label: 'Đố bé nốt gì?', testId: 'open-note-quiz' },
];

/**
 * Trang chủ (docs/architecture.md → screens): đầu trang gọn (logo · giao diện · toàn màn hình · ⚙), hồ sơ + lối tắt,
 * thẻ "Hôm nay" (buổi giáo trình tiếp theo + bài kỹ thuật hôm nay của Smart Practice), lưới mục lớn, thành tích,
 * rồi Thư viện bài ở cuối. `focus="library"` (route `library`) cuộn thẳng xuống thư viện.
 * Trẻ em / Người lớn chỉ khác trình bày: trẻ em ô to hơn, ẩn số liệu; Kỹ thuật + AI Coach thành hàng nút nhỏ.
 */
export function DashboardScreen({ focus }: { focus?: 'library' }) {
  const navigate = useApp((s) => s.navigate);
  const records = useCurriculum((s) => s.records);
  const loaded = useCurriculum((s) => s.loaded);
  const profile = useProfiles(activeProfile);
  const uiMode = useSettings((s) => s.settings.uiMode);
  const update = useSettings((s) => s.update);
  const mode = useUiMode();
  const kids = mode === 'kids';

  const level = currentLevel(CURRICULUM, records);
  const progress = level ? levelProgress(level, records) : null;
  const all = useMemo(() => Object.values(records), [records]);
  const practiceMs = all.reduce((a, r) => a + r.practiceMs, 0);
  const badges = achievements(CURRICULUM, records);
  const next = progress?.next ?? null;
  const nextStatus = next ? lessonStatus(next, records) : null;
  const recent = [...all].filter((r) => r.lastPracticedAt > 0).sort((a, b) => b.lastPracticedAt - a.lastPracticedAt)[0];
  const pct = progress ? Math.round((progress.completed / progress.total) * 100) : 0;
  const levelIndex = level ? CURRICULUM.levels.findIndex((l) => l.levelId === level.levelId) + 1 : 0;

  useEffect(() => {
    if (focus === 'library') scrollToLibrary('instant');
  }, [focus]);

  const curriculumTile = (
    <Tile
      className="from-indigo-500 to-violet-500"
      icon="📘"
      title="Giáo trình"
      hint={level ? `Cấp ${levelIndex}/${CURRICULUM.levels.length} · ${pct}%` : `${CURRICULUM.levels.length} cấp độ`}
      onClick={() => navigate({ name: 'curriculum', ...(level ? { levelId: level.levelId } : {}) })}
      testId="open-curriculum"
      kids={kids}
    />
  );
  const libraryTile = (
    <Tile className="from-sky-500 to-cyan-400" icon="📚" title="Thư viện bài" hint="Bài tập, bài hát, bản phối hai tay" onClick={() => scrollToLibrary('smooth')} testId="open-library" kids={kids} />
  );
  const gamesTile = (
    <Tile className="from-orange-500 to-rose-400" icon="🎮" title="Trò chơi" hint="Săn nốt, Flappy, Bóng bay, F1…" onClick={() => navigate({ name: 'games' })} testId="open-games" kids={kids} />
  );

  /** Nhập môn: một hàng gồm 5 bước theo thứ tự — mỗi bước mở thẳng màn của nó (không thêm màn trung gian). */
  const introRow = (
    <section
      className={`flex flex-wrap items-center gap-3 rounded-3xl bg-gradient-to-br from-emerald-500 to-green-500 p-4 text-white shadow-md lg:flex-nowrap ${kids ? 'mb-3' : 'mt-3'}`}
      data-testid="intro-tile"
    >
      <div className="flex shrink-0 items-center gap-3 lg:w-60">
        <span aria-hidden className={kids ? 'text-5xl' : 'text-4xl'}>
          🌱
        </span>
        <div>
          <div className={`font-extrabold ${kids ? 'text-2xl' : 'text-xl'}`}>Nhập môn</div>
          <div className="text-sm opacity-90">{kids ? 'Đi lần lượt nhé!' : 'Cho bé 4–6 tuổi, theo thứ tự'}</div>
        </div>
      </div>
      <div className="grid min-w-0 flex-1 basis-full grid-cols-2 gap-2 sm:grid-cols-5 lg:basis-auto">
        {INTRO_STEPS.map((s, i) => (
          <button
            key={s.testId}
            type="button"
            onClick={() => navigate(s.route)}
            data-testid={s.testId}
            className={`flex items-center gap-2 rounded-2xl bg-white/20 px-3 text-left font-semibold hover:bg-white/30 active:bg-white/40 ${kids ? 'min-h-16 text-lg' : 'min-h-12 text-sm'}`}
          >
            <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-white/30 text-xs tabular-nums">{i + 1}</span>
            <span aria-hidden className={kids ? 'text-2xl' : 'text-lg'}>
              {s.icon}
            </span>
            <span className="min-w-0 leading-tight">{s.label}</span>
          </button>
        ))}
      </div>
    </section>
  );

  return (
    <div className="h-full overflow-y-auto" data-testid="dashboard" data-ui-mode={mode}>
      <div className="mx-auto max-w-6xl px-6 pt-[calc(1.5rem+env(safe-area-inset-top,0px)+var(--fullscreen-top-gap))] pb-10">
        <header className="flex items-center gap-2 pl-10" data-testid="dashboard-header">
          <img src={`${import.meta.env.BASE_URL}favicon.svg`} alt="" className="h-10 w-10 shrink-0" />
          <div className="min-w-0 flex-1">
            <h1 className="bg-gradient-to-r from-violet-600 via-fuchsia-500 to-orange-400 bg-clip-text text-2xl font-extrabold tracking-tight text-transparent dark:from-violet-300 dark:via-fuchsia-300 dark:to-orange-300">
              VietPiano
            </h1>
            <p className="truncate text-sm text-slate-500 dark:text-slate-400">
              {profile ? `${profile.avatar} Chào ${profile.name}!` : 'Học piano từng bước — nghe đàn của bạn qua micro hoặc MIDI.'}
            </p>
          </div>
          {/* Một nút xoay vòng Tự động → Trẻ em → Người lớn; bề rộng cố định để header không nhảy khi đổi chữ. */}
          <button
            type="button"
            data-testid="ui-mode-toggle"
            data-value={uiMode}
            aria-label={`Giao diện: ${UI_MODE_LABEL[uiMode]} — bấm để đổi`}
            title="Đổi giao diện: Tự động → Trẻ em → Người lớn"
            onClick={() => update({ uiMode: UI_MODE_NEXT[uiMode] })}
            className="min-h-12 w-28 shrink-0 rounded-xl bg-violet-100 px-2 text-sm font-semibold whitespace-nowrap text-fuchsia-700 hover:bg-violet-200 dark:bg-slate-700 dark:text-fuchsia-300 dark:hover:bg-slate-600"
          >
            {UI_MODE_LABEL[uiMode]}
          </button>
          <FullscreenButton className="shrink-0" />
          <Button className="min-w-12 shrink-0 px-2!" title="Cài đặt" onClick={() => navigate({ name: 'settings' })} data-testid="open-settings">
            <Icon name="settings" />
            <span className="sr-only">Cài đặt</span>
          </Button>
        </header>

        <UpdateBanner />

        <div className="mt-4 empty:hidden">
          <MicError />
        </div>

        {/* Thanh hồ sơ + lối tắt cùng một hàng: lối tắt lấp phần trống bên phải, tự dồn vào menu ⋯ khi hẹp. */}
        <div className="mt-6 flex flex-wrap items-center gap-2" data-testid="profile-row">
          <ProfileSwitcher className="" hint="Lưu tiến độ giáo trình riêng cho từng người và tự chọn giao diện Trẻ em / Người lớn theo tuổi. Dữ liệu chỉ lưu trên máy này." />
          <SmartShortcutBar />
        </div>

        {level && progress && (
          <section className="mt-6 grid gap-4 lg:grid-cols-[3fr_2fr]" data-testid="today">
            <div className="rounded-3xl bg-gradient-to-br from-violet-600 to-fuchsia-500 p-5 text-white shadow-lg shadow-fuchsia-500/30">
              <div className="text-xs font-bold tracking-widest uppercase opacity-90">★ Hôm nay · đang học</div>
              <h2 className="text-2xl font-extrabold" data-testid="current-level">
                {text(level.title)}
              </h2>
              <div className="mt-3 h-3 overflow-hidden rounded-full bg-white/30">
                <div className="h-full rounded-full bg-white transition-[width] duration-500" style={{ width: `${pct}%` }} />
              </div>
              <div className="mt-1 text-sm tabular-nums" data-testid="level-progress">
                {progress.completed}/{progress.total} buổi · {pct}%
              </div>
              {next ? (
                <div className="mt-4 flex flex-wrap items-end gap-x-4 gap-y-3 rounded-2xl bg-white/15 p-4">
                  <div className="min-w-0 flex-1 basis-64">
                  <div className="text-sm opacity-90">{nextStatus === 'in-progress' ? 'Đang học dở' : 'Buổi tiếp theo'}</div>
                  <div className="text-xl font-bold" data-testid="next-lesson">
                    Buổi {next.number}: {text(next.title)}
                  </div>
                  <p className="mt-1 text-sm opacity-90">{text(next.ageVariants[mode]?.description ?? next.description)}</p>
                  </div>
                  <Button variant="secondary" className="min-w-44 shrink-0 text-lg" onClick={() => navigate({ name: 'lesson', lessonId: next.lessonId })} data-testid="continue-learning">
                    <Icon name="play" />
                    {kids ? 'Học thôi!' : nextStatus === 'in-progress' ? 'Tiếp tục học' : 'Bắt đầu'}
                  </Button>
                </div>
              ) : (
                <p className="mt-4 text-xl font-bold">🎓 Đã hoàn thành cấp độ này!</p>
              )}
            </div>
            <div className="grid content-start gap-3">
              <TechniqueToday kids={kids} profileKey={profile?.id ?? GUEST_PROFILE} onOpen={() => navigate({ name: 'technique', tab: 'today' })} />
              {kids ? (
                <Suggestion icon="❓" iconBg="bg-amber-100 dark:bg-amber-900/50" title="Đố bé nốt gì?" hint="Chạm vào hình nốt đúng" onClick={() => navigate({ name: 'note-quiz' })} />
              ) : (
                <div className="grid grid-cols-3 gap-2" data-testid="home-stats">
                  <Stat label="Thời gian luyện" value={formatDuration(practiceMs)} title="Thời gian luyện giáo trình" />
                  <Stat label="Buổi đã đạt" value={`${all.filter((r) => r.passed).length}`} />
                  <Stat label="Gần nhất" value={recent ? new Date(recent.lastPracticedAt).toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit' }) : '—'} title="Lần học gần nhất" />
                </div>
              )}
            </div>
          </section>
        )}

        <h2 className="mt-6 mb-3 text-base font-semibold text-slate-500 dark:text-slate-400">Tất cả</h2>
        {kids && introRow}
        <section className={`grid gap-3 ${kids ? 'grid-cols-3' : 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-5'}`} data-testid="home-tiles">
          {curriculumTile}
          {kids ? gamesTile : libraryTile}
          {kids ? libraryTile : gamesTile}
          {!kids && (
            <>
              <Tile className="from-purple-500 to-pink-500" icon="✋" title="Kỹ thuật ngón tay" hint="5 ngón, 8 ngón, chuyển ngón" onClick={() => navigate({ name: 'technique' })} testId="open-technique" kids={false} />
              <Tile className="from-slate-600 to-slate-500" icon="🤖" title="AI Piano Coach" hint="Chấm bài theo bản nhạc" onClick={() => navigate({ name: 'coach' })} testId="open-coach" kids={false} />
            </>
          )}
        </section>
        {!kids && introRow}
        {kids && (
          <div className="mt-3 flex flex-wrap gap-2">
            <Button onClick={() => navigate({ name: 'technique' })} data-testid="open-technique">
              <span aria-hidden>✋</span> Kỹ thuật ngón tay
            </Button>
            <Button onClick={() => navigate({ name: 'coach' })} data-testid="open-coach">
              <span aria-hidden>🤖</span> AI Piano Coach
            </Button>
          </div>
        )}

        <section className="mt-6 flex items-center gap-3">
          <h2 className="shrink-0 text-base font-semibold">
            Thành tích{' '}
            <span className="text-sm font-normal text-slate-500 dark:text-slate-400">
              {badges.filter((b) => b.earned).length}/{badges.length}
            </span>
          </h2>
          {/* Một dòng, cuộn ngang; thành tích đã đạt lên trước */}
          <div className="flex min-w-0 flex-1 gap-1.5 overflow-x-auto whitespace-nowrap py-1" data-testid="achievements">
            {[...badges].sort((a, b) => Number(b.earned) - Number(a.earned)).map((b) => (
              <span
                key={b.id}
                title={b.title}
                className={`shrink-0 rounded-full px-3 py-1 text-xs font-semibold ${b.earned ? 'bg-amber-100 text-amber-900 ring-2 ring-amber-300 dark:bg-amber-900/50 dark:text-amber-100' : 'bg-slate-100 text-slate-400 dark:bg-slate-800 dark:text-slate-500'}`}
                data-earned={b.earned}
              >
                {b.earned ? '🏅 ' : '○ '}
                {b.title}
              </span>
            ))}
          </div>
        </section>

        {!loaded && <p className="mt-6 text-sm text-slate-500">Đang tải tiến độ…</p>}

        <LessonLibrary />
      </div>
      <AppVersion className="pb-[max(0.5rem,env(safe-area-inset-bottom))]" />
    </div>
  );
}

/** Ô lớn của lưới mục: nền màu, biểu tượng to, tên + một dòng gợi ý. */
function Tile({ className, icon, title, hint, onClick, testId, kids }: { className: string; icon: string; title: string; hint: string; onClick: () => void; testId: string; kids: boolean }) {
  return (
    <button
      type="button"
      onClick={onClick}
      data-testid={testId}
      className={`flex flex-col items-start justify-between rounded-3xl bg-gradient-to-br p-4 text-left text-white shadow-md transition hover:brightness-110 active:brightness-95 ${kids ? 'min-h-36' : 'min-h-28'} ${className}`}
    >
      <span aria-hidden className={kids ? 'text-5xl' : 'text-4xl'}>
        {icon}
      </span>
      <span>
        <span className={`block font-extrabold ${kids ? 'text-2xl' : 'text-xl'}`}>{title}</span>
        <span className="block text-sm opacity-90">{hint}</span>
      </span>
    </button>
  );
}

function Suggestion({ icon, iconBg, title, hint, reason, onClick, testId }: { icon: string; iconBg: string; title: ReactNode; hint: string; reason?: string; onClick: () => void; testId?: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      data-testid={testId}
      className="flex min-h-16 items-center gap-3 rounded-2xl bg-white/80 px-4 py-3 text-left shadow-sm ring-1 ring-violet-100 hover:bg-violet-50 dark:bg-slate-800/80 dark:ring-violet-900 dark:hover:bg-slate-700"
    >
      <span aria-hidden className={`grid h-11 w-11 shrink-0 place-items-center rounded-xl text-2xl ${iconBg}`}>
        {icon}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block font-bold">{title}</span>
        <span className="block text-xs text-slate-500 dark:text-slate-400">{hint}</span>
        {reason && <span className="mt-0.5 block text-xs text-slate-500 dark:text-slate-400">{reason}</span>}
      </span>
    </button>
  );
}

/**
 * Bài kỹ thuật đầu tiên của "Bài luyện hôm nay" (Smart Practice, chỉ đề xuất theo luật — AI cục bộ sắp xếp ở màn
 * Kỹ thuật). Bấm → mở tab Hôm nay của màn Kỹ thuật (Bắt đầu / Đổi bài ở đó, không ghi phản hồi từ trang chủ).
 * Nạp module lúc chạy để kho kết quả Coach không vào gói chính; tính năng tắt / lỗi → không hiện gì.
 */
function TechniqueToday({ kids, profileKey, onOpen }: { kids: boolean; profileKey: string; onOpen: () => void }) {
  const [item, setItem] = useState<TodayItem | null>(null);
  useEffect(() => {
    let live = true;
    void (async () => {
      try {
        const [{ smartPractice }, { smartPracticeStore }] = await Promise.all([import('../hooks/useSmartPractice'), import('../core/smartPractice/store')]);
        if (!smartPracticeStore.loadSettings().enabled) return;
        const plan = await smartPractice.getPracticeRecommendations(profileKey, { audience: kids ? 'kids' : 'adult' });
        if (live) setItem(plan.fatigue ? null : (plan.items[0] ?? null));
      } catch {
        if (live) setItem(null);
      }
    })();
    return () => {
      live = false;
    };
  }, [profileKey, kids]);
  if (!item) return null;
  return (
    <Suggestion
      icon="✋"
      iconBg="bg-pink-100 dark:bg-pink-900/50"
      title={kids ? 'Khởi động ngón tay' : item.title}
      hint={`${item.minutes} phút · Kỹ thuật hôm nay`}
      {...(kids ? {} : { reason: item.reason })}
      onClick={onOpen}
      testId="today-technique"
    />
  );
}

function Stat({ label, value, title }: { label: string; value: string; title?: string }) {
  return (
    <div className="rounded-2xl bg-white/80 px-3 py-2 shadow-sm ring-1 ring-violet-100 dark:bg-slate-800/80 dark:ring-violet-900" title={title}>
      <div className="truncate text-xs text-slate-500 dark:text-slate-400">{label}</div>
      <div className="truncate text-xl font-bold tabular-nums">{value}</div>
    </div>
  );
}
