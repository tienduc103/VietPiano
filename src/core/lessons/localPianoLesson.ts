import type { Lesson } from './types';

/** Bài có bản quyền: app KHÔNG chứa nốt nhạc, người học tự chọn tệp MIDI piano, bài chỉ lưu trên thiết bị. */
export type LocalPianoSong = {
  /** Mã ngắn, dùng cho data-testid. */
  slug: string;
  id: string;
  title: string;
  artist?: string;
  scoreUrl?: string;
  midiUrl?: string;
  storageKey: string;
  /** Mã bài cá nhân (`personal/`, `npm run personal:midi`) — có bài này thì thẻ nhập MIDI ẩn, bài chạy sẵn. */
  personalId: string;
};

export const LOCAL_PIANO_SONGS: readonly LocalPianoSong[] = [
  {
    slug: 'im-not-the-only-one',
    id: 'song-im-not-the-only-one-local',
    title: 'I’m Not the Only One',
    artist: 'Sam Smith',
    scoreUrl: 'https://www.sheetmusicplus.com/en/product/i-m-not-the-only-one-20059920.html',
    midiUrl: 'https://synthesiagame.com/store/Song/90',
    storageKey: 'vietpiano.piano-midi.im-not-the-only-one.v1',
    personalId: 'my-im-not-the-only-one',
  },
  {
    slug: 'sleeping-city',
    id: 'song-sleeping-city-local',
    title: 'Sleeping City',
    storageKey: 'vietpiano.piano-midi.sleeping-city.v1',
    personalId: 'my-sleeping-city',
  },
];

/** Giữ tên cũ cho bài đầu tiên. */
export const LOCAL_PIANO_LESSON_ID = LOCAL_PIANO_SONGS[0].id;

const songFor = (id: string) => LOCAL_PIANO_SONGS.find((song) => song.id === id);

export function isLocalPianoLessonId(id: string): boolean {
  return songFor(id) !== undefined;
}

function load(song: LocalPianoSong): Lesson | undefined {
  try {
    const value = localStorage.getItem(song.storageKey);
    if (!value) return undefined;
    const lesson = JSON.parse(value) as Lesson | null;
    if (lesson?.id === song.id && Array.isArray(lesson.notes) && lesson.notes.length) return lesson;
  } catch {
    // Trình duyệt có thể chặn bộ nhớ cục bộ hoặc dữ liệu cũ bị hỏng.
  }
  return undefined;
}

const localLessons = new Map<string, Lesson>();
for (const song of LOCAL_PIANO_SONGS) {
  const lesson = load(song);
  if (lesson) localLessons.set(song.id, lesson);
}

export function getLocalPianoLesson(id: string = LOCAL_PIANO_LESSON_ID): Lesson | undefined {
  return localLessons.get(id);
}

export function saveLocalPianoLesson(lesson: Lesson): void {
  const song = songFor(lesson.id);
  if (!song) throw new Error('Bài này không nhận tệp MIDI trên thiết bị.');
  try {
    localStorage.setItem(song.storageKey, JSON.stringify(lesson));
  } catch {
    throw new Error('Không lưu được bài trên thiết bị. Kiểm tra quyền lưu trữ của trình duyệt rồi thử lại.');
  }
  localLessons.set(song.id, lesson);
}
