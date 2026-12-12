// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { LessonManager } from './LessonManager';
import { getLocalPianoLesson, isLocalPianoLessonId, LOCAL_PIANO_SONGS, saveLocalPianoLesson } from './localPianoLesson';
import type { Lesson } from './types';

const lesson = (id: string, title: string): Lesson => ({
  id, title, category: 'song', description: '', timeSignature: [4, 4], tempo: 80, difficulty: 2, clef: 'treble', hand: 'right',
  notes: [{ duration: 'w', midi: 60, pitch: 'C4' }],
});

describe('bài nhập MIDI trên thiết bị', () => {
  it('có Sleeping City, mỗi bài một mã và một khoá lưu riêng', () => {
    const sleeping = LOCAL_PIANO_SONGS.find((s) => s.title === 'Sleeping City');
    expect(sleeping).toBeDefined();
    expect(new Set(LOCAL_PIANO_SONGS.map((s) => s.id)).size).toBe(LOCAL_PIANO_SONGS.length);
    expect(new Set(LOCAL_PIANO_SONGS.map((s) => s.storageKey)).size).toBe(LOCAL_PIANO_SONGS.length);
    expect(isLocalPianoLessonId(sleeping!.id)).toBe(true);
    expect(isLocalPianoLessonId('song-ode-to-joy')).toBe(false);
  });

  it('lưu bài nào thì chỉ bài đó có bản trên máy; LessonManager trả đúng bài', () => {
    const [first, sleeping] = [LOCAL_PIANO_SONGS[0], LOCAL_PIANO_SONGS.find((s) => s.slug === 'sleeping-city')!];
    saveLocalPianoLesson(lesson(sleeping.id, sleeping.title));
    expect(getLocalPianoLesson(sleeping.id)?.title).toBe('Sleeping City');
    expect(getLocalPianoLesson(first.id)).toBeUndefined();
    expect(JSON.parse(localStorage.getItem(sleeping.storageKey)!).id).toBe(sleeping.id);

    const manager = new LessonManager([], getLocalPianoLesson);
    expect(manager.get(sleeping.id)?.title).toBe('Sleeping City');
    expect(manager.get(first.id)).toBeUndefined();
  });

  it('từ chối lưu bài không thuộc danh sách', () => {
    expect(() => saveLocalPianoLesson(lesson('song-khac', 'Khác'))).toThrow();
  });
});
