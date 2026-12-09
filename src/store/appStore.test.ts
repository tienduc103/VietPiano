import { describe, expect, it } from 'vitest';
import { initialRoute } from './appStore';

describe('initialRoute — mở thẳng màn qua URL', () => {
  it('"?screen=practice&lesson=…" mở màn Luyện tập bài đó; bài hát (song-*) ← về Thư viện bài hát', () => {
    expect(initialRoute('?screen=practice&lesson=song-canon-in-d-intermediate')).toEqual({
      name: 'practice',
      lessonId: 'song-canon-in-d-intermediate',
      fromSongs: true,
    });
    expect(initialRoute('?screen=practice&lesson=l1-01')).toEqual({ name: 'practice', lessonId: 'l1-01' });
  });

  it('thiếu mã bài → trang chủ; màn cũ không đổi', () => {
    expect(initialRoute('?screen=practice')).toEqual({ name: 'dashboard' });
    expect(initialRoute('?screen=song-library')).toEqual({ name: 'song-library' });
    expect(initialRoute('')).toEqual({ name: 'dashboard' });
  });
});
