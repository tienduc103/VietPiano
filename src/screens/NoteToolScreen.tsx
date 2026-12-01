import { useState } from 'react';
import { AppVersion } from '../components/AppVersion';
import { ComparePanel, ExplorePanel } from '../components/musicIntro/ExplorePanels';
import { MelodyPanel } from '../components/musicIntro/MelodyPanel';
import { ChallengePanel, EarPanel } from '../components/musicIntro/PracticePanels';
import { PrefsDialog } from '../components/musicIntro/ToolParts';
import { InputSourceBar } from '../components/curriculum/common';
import { PinShortcutButton } from '../components/shortcuts/PinShortcutButton';
import { Button, FullscreenButton, Icon } from '../components/ui';
import { useApp, type NoteToolTab } from '../store/appStore';

const TABS: { id: NoteToolTab; label: string; icon: string }[] = [
  { id: 'explore', label: 'Khám phá', icon: '🔎' },
  { id: 'compare', label: 'So sánh', icon: '⚖️' },
  { id: 'melody', label: 'Tạo giai điệu', icon: '✍️' },
  { id: 'ear', label: 'Luyện nghe', icon: '👂' },
  { id: 'challenge', label: 'Thử thách', icon: '🏅' },
];

/** Công cụ Khám phá nốt: một màn, năm chế độ dùng chung mặt bàn khuông – phím đàn – bốn mũi tên. */
export function NoteToolScreen({ tab: initialTab }: { tab?: NoteToolTab }) {
  const navigate = useApp((s) => s.navigate);
  const [tab, setTab] = useState<NoteToolTab>(initialTab ?? 'explore');
  const [prefsOpen, setPrefsOpen] = useState(false);
  const arrowsEnabled = !prefsOpen;
  return (
    <div className="h-full overflow-y-auto" data-testid="note-tool">
      <div className="mx-auto max-w-6xl px-4 pt-[calc(0.75rem+env(safe-area-inset-top,0px)+var(--fullscreen-top-gap))] pb-20">
        <header className="flex flex-wrap items-center gap-2 pl-10">
          <Button variant="ghost" className="px-2" midiNav="back" aria-label="Về Nhập môn âm nhạc" onClick={() => navigate({ name: 'music-intro' })} data-testid="note-tool-back">
            <Icon name="back" />
          </Button>
          <h1 className="text-2xl font-extrabold">Công cụ Khám phá nốt</h1>
          <div className="flex-1" />
          <InputSourceBar />
          <Button onClick={() => setPrefsOpen(true)} aria-label="Tuỳ chọn hỗ trợ" data-testid="tool-prefs-open">
            <Icon name="settings" />
          </Button>
          <PinShortcutButton target={{ type: 'page', id: 'note-tool' }} />
          <FullscreenButton />
        </header>
        <nav className="my-3 flex flex-wrap gap-1.5" aria-label="Chế độ công cụ">
          {TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              aria-current={tab === t.id ? 'page' : undefined}
              onClick={() => setTab(t.id)}
              data-testid={`tool-tab-${t.id}`}
              className={`min-h-12 rounded-xl px-4 font-bold transition-colors ${tab === t.id ? 'bg-gradient-to-r from-violet-600 to-fuchsia-500 text-white' : 'bg-white text-violet-900 ring-1 ring-violet-200 dark:bg-slate-800 dark:text-violet-100 dark:ring-violet-800'}`}
            >
              <span aria-hidden>{t.icon}</span> {t.label}
            </button>
          ))}
        </nav>
        {tab === 'explore' && <ExplorePanel arrowsEnabled={arrowsEnabled} />}
        {tab === 'compare' && <ComparePanel arrowsEnabled={arrowsEnabled} />}
        {tab === 'melody' && <MelodyPanel arrowsEnabled={arrowsEnabled} />}
        {tab === 'ear' && <EarPanel arrowsEnabled={arrowsEnabled} />}
        {tab === 'challenge' && <ChallengePanel arrowsEnabled={arrowsEnabled} />}
      </div>
      {prefsOpen && <PrefsDialog onClose={() => setPrefsOpen(false)} />}
      <AppVersion className="pb-[max(0.5rem,env(safe-area-inset-bottom))]" />
    </div>
  );
}
