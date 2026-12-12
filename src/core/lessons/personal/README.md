# Bài nhạc cá nhân

Thư mục này đã `.gitignore` (trừ file README này): bài trong đây **không** được commit, **không** có trên bản deploy GitHub Pages.
Dùng cho bài còn bản quyền mà người dùng chỉ tập riêng trên máy mình (`npm run dev`, `npm run dev:https`, `npm run serve:lan`).

Mỗi file `*.ts` xuất `lessons` — cùng dạng bài trong `library.ts`, nối vào cuối Thư viện:

```ts
import type { LessonDef } from '../library';

export const lessons: LessonDef[] = [
  {
    id: 'my-ten-bai',            // tiền tố my- để khỏi trùng bài chung
    title: 'Tên bài',
    description: 'Mô tả ngắn.',
    category: 'song',
    clef: 'treble',
    timeSignature: [3, 4],
    keySignature: 'F',           // tuỳ chọn
    difficulty: 3,
    hand: 'right',
    tempo: 80,
    source: 'Bài cá nhân — chỉ dùng riêng trên máy, không phát hành',
    notation: 'C4 D4/h | E4/hd',
  },
];
```

## Từ tệp MIDI

```
npm run personal:midi -- "<đường dẫn tệp.mid>" --id my-sleeping-city --title "Sleeping City" [--tempo 72] [--difficulty 3]
```

Ghi `personal/<id>.ts` (xuất `parsedLessons`, bài đã ở dạng nốt). Mã `my-sleeping-city` / `my-im-not-the-only-one` khớp
`personalId` trong `localPianoLesson.ts` → thẻ "Nhập tệp MIDI" của bài đó tự ẩn, bài nằm sẵn trong Thư viện bài hát.

`lessons.test.ts` kiểm tra luôn cả bài cá nhân (đủ phách mỗi ô, MIDI 36–88).

Lưu ý: Vitest lưu cache bản biên dịch của `library.ts` (`node_modules/.vitest-cache`) — thêm / xoá file ở đây mà test chưa thấy
thì xoá thư mục cache đó. Vite dev tự nhận file mới.
