import { useCallback, useMemo, useRef, useState, type ChangeEvent } from 'react';
import { lessonManager } from '../core/lessons/LessonManager';
import { getLocalPianoLesson, LOCAL_PIANO_SONGS, saveLocalPianoLesson, type LocalPianoSong } from '../core/lessons/localPianoLesson';
import type { Lesson } from '../core/lessons/types';
import { useApp } from '../store/appStore';
import { PinShortcutButton } from '../components/shortcuts/PinShortcutButton';
import { useSettings } from '../store/settingsStore';
import { activeProfile, useProfiles } from '../store/profileStore';
import { sessionsForProfile } from '../core/profile/LearnerProfile';
import { assessLearner } from '../core/profile/assessment';
import { Button, FullscreenButton, Icon } from '../components/ui';
import { AppVersion } from '../components/AppVersion';
import { ACCENTS, LessonCard } from '../components/LessonLibrary';
import { ScoreExportDialog } from '../components/ScoreExportDialog';

type SongFilter = 'all' | 'grand' | 'single';

const FILTERS: { value: SongFilter; label: string; match: (l: Lesson) => boolean }[] = [
  { value: 'all', label: 'Tất cả', match: () => true },
  { value: 'grand', label: 'Khuông đôi · hai tay', match: (l) => l.clef === 'grand' },
  { value: 'single', label: 'Một tay', match: (l) => l.clef !== 'grand' },
];

/** So tên bài không phân biệt dấu và hoa thường. */
const fold = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').replace(/đ/gi, 'd').toLowerCase();

/** Trang riêng: mọi bài hát (bấm chữ "Bài hát" ở Thư viện bài), gồm tuyển tập khuông đôi có pedal và chọn tay. */
export function SongLibraryScreen() {
  const navigate = useApp((s) => s.navigate);
  const openLesson = useApp((s) => s.openLesson);
  const allProgress = useApp((s) => s.progress);
  const sessions = useApp((s) => s.sessions);
  const profiles = useProfiles((s) => s.profiles);
  const profile = useProfiles(activeProfile);
  const labelStyle = useSettings((s) => s.settings.labelStyle);
  const progress = useMemo(
    () => (profile ? assessLearner(profile, sessionsForProfile(sessions, profile.id, profiles), lessonManager.all(), Date.now(), undefined, labelStyle).progress : allProgress),
    [profile, profiles, sessions, labelStyle, allProgress],
  );

  const songs = lessonManager.songs();
  const [filter, setFilter] = useState<SongFilter>('all');
  const [query, setQuery] = useState('');
  const [exporting, setExporting] = useState<Lesson | null>(null);
  const closeExport = useCallback(() => setExporting(null), []);
  const needle = fold(query.trim());
  const shown = songs.filter((l) => FILTERS.find((f) => f.value === filter)!.match(l) && (!needle || fold(l.title).includes(needle)));
  const referenceNeedle = needle.replace(/['’]/g, '');
  const references = filter === 'all'
    ? LOCAL_PIANO_SONGS.filter((song) => !lessonManager.get(song.personalId) && fold(`${song.title} ${song.artist ?? ''}`).replace(/['’]/g, '').includes(referenceNeedle))
    : [];
  const showReference = references.length > 0;

  return (
    <div className="h-full overflow-y-auto" data-testid="song-library">
      <div className="mx-auto max-w-6xl px-6 pt-[calc(1.5rem+env(safe-area-inset-top,0px)+var(--fullscreen-top-gap))] pb-10">
        <header className="flex flex-wrap items-center gap-3 pl-10">
          <Button variant="ghost" className="px-2" aria-label="Về thư viện" onClick={() => navigate({ name: 'library' })} midiNav="back">
            <Icon name="back" />
          </Button>
          <div className="min-w-0 flex-1">
            <h1 className="text-2xl font-extrabold">Thư viện bài hát</h1>
            <p className="text-slate-500 dark:text-slate-400">{songs.length} bài · bài khuông đôi chọn được Hai tay / Tay phải / Tay trái, đàn MIDI chấm cả pedal.</p>
          </div>
          <PinShortcutButton target={{ type: 'page', id: 'song-library' }} />
          <FullscreenButton />
        </header>

        <div className="mt-6 flex flex-wrap items-center gap-3">
          <div className="inline-flex rounded-xl bg-slate-200/80 p-1 ring-1 ring-slate-200/60 dark:bg-slate-800 dark:ring-slate-700/80" role="radiogroup" aria-label="Lọc bài hát">
            {FILTERS.map((f) => (
              <button
                key={f.value}
                type="button"
                role="radio"
                aria-checked={filter === f.value}
                data-testid={`song-filter-${f.value}`}
                onClick={() => setFilter(f.value)}
                className={`min-h-12 cursor-pointer rounded-lg px-3 text-sm font-semibold whitespace-nowrap transition-all duration-150 ${
                  filter === f.value ? 'bg-white text-indigo-700 shadow-xs ring-1 ring-slate-900/5 dark:bg-slate-900 dark:text-indigo-300 dark:ring-white/10' : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
                }`}
              >
                {f.label} ({songs.filter(f.match).length})
              </button>
            ))}
          </div>
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Tìm tên bài…"
            aria-label="Tìm tên bài"
            data-testid="song-search"
            className="min-h-12 min-w-48 flex-1 rounded-xl bg-white px-4 shadow-xs ring-1 ring-slate-200/90 outline-none focus:ring-2 focus:ring-indigo-500 dark:bg-slate-800 dark:ring-slate-700"
          />
        </div>

        {references.map((song) => (
          <LocalPianoSongCard key={song.id} song={song} onOpen={openLesson} />
        ))}
        {shown.length > 0 && (
          <div className="mt-5 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {shown.map((l) => (
              <LessonCard key={l.id} accent={ACCENTS[l.clef === 'grand' ? 0 : 1]} lesson={l} progress={progress[l.id]} onOpen={() => openLesson(l.id)} onExport={() => setExporting(l)} />
            ))}
          </div>
        )}
        {shown.length === 0 && !showReference && (
          <p className="mt-10 text-center text-slate-500 dark:text-slate-400" data-testid="song-empty">
            Không tìm thấy bài nào.
          </p>
        )}
        <AppVersion className="mt-8" />
      </div>
      {exporting && <ScoreExportDialog lesson={exporting} labelStyle={labelStyle} onClose={closeExport} />}
    </div>
  );
}

/** Thẻ bài có bản quyền: nhập tệp MIDI piano của người học, lưu trên thiết bị, rồi mở Luyện tập. */
function LocalPianoSongCard({ song, onOpen }: { song: LocalPianoSong; onOpen: (id: string) => void }) {
  const midiPicker = useRef<HTMLInputElement>(null);
  const [importing, setImporting] = useState(false);
  const [midiError, setMidiError] = useState('');
  const localLesson = getLocalPianoLesson(song.id);

  async function importMidi(event: ChangeEvent<HTMLInputElement>) {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = '';
    if (!file || importing) return;
    setImporting(true);
    setMidiError('');
    try {
      const { importPianoMidi } = await import('../core/lessons/importPianoMidi');
      const lesson = importPianoMidi(await file.arrayBuffer(), { id: song.id, title: song.title });
      saveLocalPianoLesson(lesson);
      onOpen(lesson.id);
    } catch (error) {
      const message = error instanceof Error ? error.message : '';
      setMidiError(message ? `Không thể nhập MIDI. ${message}` : 'Không thể đọc tệp MIDI này.');
    } finally {
      setImporting(false);
    }
  }

  const linkClass = 'inline-flex min-h-12 items-center font-semibold text-indigo-700 underline dark:text-indigo-300';
  return (
    <article className="mt-5 rounded-xl bg-white p-4 ring-1 ring-slate-200/90 dark:bg-slate-900 dark:ring-slate-700" data-testid={`local-song-${song.slug}`}>
      <h2 className="font-bold">{song.title}{song.artist ? ` · ${song.artist}` : ''}</h2>
      <p className="text-sm text-slate-600 dark:text-slate-400">
        {localLesson ? 'Bản MIDI đã lưu trên thiết bị này.' : 'Chọn tệp MIDI piano của bạn để luyện tập ngay trên thiết bị này.'}
      </p>
      <div className="mt-3 flex flex-wrap gap-2">
        {localLesson && (
          <Button variant="primary" onClick={() => onOpen(localLesson.id)}>Luyện tập</Button>
        )}
        <Button variant={localLesson ? 'ghost' : 'primary'} disabled={importing} onClick={() => midiPicker.current?.click()}>
          {importing ? 'Đang đọc MIDI…' : localLesson ? 'Đổi tệp MIDI' : 'Nhập tệp MIDI'}
        </Button>
        <input ref={midiPicker} type="file" accept=".mid,.midi,audio/midi" onChange={importMidi} data-testid={`piano-midi-file-${song.slug}`} hidden />
      </div>
      {midiError && <p role="alert" className="mt-2 text-sm text-rose-700 dark:text-rose-300">{midiError}</p>}
      {(song.scoreUrl || song.midiUrl) && (
        <div className="mt-2 flex flex-wrap gap-x-4">
          {song.scoreUrl && <a href={song.scoreUrl} target="_blank" rel="noreferrer" className={linkClass}>Xem bản piano dễ</a>}
          {song.midiUrl && <a href={song.midiUrl} target="_blank" rel="noreferrer" className={linkClass}>Xem bản MIDI piano</a>}
        </div>
      )}
    </article>
  );
}
