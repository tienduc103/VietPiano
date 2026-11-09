import { DURATION_BEATS, type Lesson } from '../lessons/types';

/** Tổng số phách của bài (chỉ dùng trong test). */
export function lessonNotesBeats(lesson: Pick<Lesson, 'notes'>): number {
  return lesson.notes.reduce((s, n) => s + DURATION_BEATS[n.duration], 0);
}
