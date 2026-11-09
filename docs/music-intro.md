# Chương 0 "Khám phá âm nhạc và đàn piano" + Công cụ Khám phá nốt

Nhánh `feature/music-intro`. Tên hiển thị của công cụ là **"Công cụ Khám phá nốt"** (route `note-tool`), để không trùng giáo trình 11 buổi
"Khám phá nốt nhạc" (`note-discovery`).

## Bản đồ

| Phần | Vị trí |
| --- | --- |
| Cao độ, ký âm, vị trí trên khuông | `core/musicIntro/pitch.ts` |
| Mô hình nốt, trường độ, `noteInfo`, phím mũi tên | `core/musicIntro/note.ts` |
| Phát lại (`TimelinePlayer` trên `soundOutput`), chấm thời gian giữ phím | `core/musicIntro/playback.ts` |
| So sánh hai nốt + câu hỏi | `core/musicIntro/compare.ts` |
| Giai điệu: dữ liệu, bộ biên tập có hoàn tác, dàn ô nhịp có dấu nối | `core/musicIntro/melody.ts` |
| Chơi lại bằng đàn (bọc `PracticeEngine`) | `core/musicIntro/replay.ts` |
| Luyện nghe ngược | `core/musicIntro/earTraining.ts` |
| Thử thách 10 loại | `core/musicIntro/challenges.ts` |
| Kỹ năng, tiến độ, lưu trữ, tuỳ chọn | `core/musicIntro/progress.ts` |
| Nội dung 7 bài (chỉ dữ liệu) + hàm chấm | `core/musicIntro/chapter.ts` |
| Khuông ngắn VexFlow | `core/score/noteStaff.ts` |
| Dấu nối | `LessonNote.tie` + `StaveTie` trong `ScoreRenderer` |
| Store | `store/musicIntroStore.ts` |
| Âm thanh, nguồn nốt, phím mũi tên | `hooks/useToolAudio.ts` |
| UI | `components/musicIntro/`, `screens/{MusicIntro,IntroLesson,NoteTool}Screen.tsx` |

Route: `music-intro` (`?screen=music-intro`), `music-intro-lesson`, `note-tool` (`?screen=note-tool`). Đường vào: đầu màn "Làm quen từng nốt"
(khối Chương 0), Lối tắt cá nhân (trang `music-intro`, `note-tool`).

## Dùng lại, không viết mới

`soundOutput` (không có engine âm thanh mới), `useNoteInput` (micro + MIDI + bàn phím ảo + bàn phím máy tính, chống tiếng vọng), `PracticeEngine`
(Wait Mode của "Chơi lại" và bước chơi theo chuỗi), `PianoKeyboard`, `renderScore`, `IllustrationView` / `OptionImage`, `InputSourceBar`, `VoiceBar`, cô giáo giọng nói.

## Quyết định kỹ thuật

| # | Quyết định | Lý do |
| --- | --- | --- |
| D1 | Chương 0 là module riêng, chạy bằng trình `IntroLessonScreen`, không thêm vào `SUPPLEMENT` | Hoạt động kéo nốt, chạm khuông, công cụ mũi tên không có trong `LessonPlayer`; thêm kiểu mới sẽ đụng validate, Luyện tập sau buổi, trò của buổi, lối tắt thông minh. Người học vẫn thấy chương nằm đầu "Làm quen từng nốt" |
| D2 | Tiến độ ở khoá localStorage mới theo hồ sơ (`vietpiano.music-intro.v1:`, `vietpiano.melodies.v1:`, `vietpiano.melody-draft.v1:`; tuỳ chọn `vietpiano.note-tool.prefs.v1` theo thiết bị) | Không đụng dữ liệu cũ nên không cần migration; cùng cách lưu với trò chơi |
| D3 | Một nguồn dữ liệu: MIDI + `spelling` + `duration`; mọi hiển thị / âm thanh suy từ `noteInfo` và `melodyTimeline` | Đặc tả mục X.1 |
| D4 | Dữ liệu giai điệu giữ trường độ nguyên vẹn; dấu nối chỉ sinh ở bước dàn trang. Phần dấu lặng lấp ô cuối không thuộc dữ liệu | Không cắt ngắn âm; nốt nối kêu một lần |
| D5 | Tên nốt thống nhất **Fa**, đổi "Pha" trong nội dung cũ (22 dòng) | `notes.ts`, giọng đọc `pitchToSpeech`, "Khoá Fa" đều là Fa |
| D6 | "Đạt" chỉ là đề xuất; chương không khoá gì | Đặc tả mục XI, quyết định sản phẩm cũ |
| D7 | Sai không trừ nặng: điểm bước 1 / 0,7 / 0,4 theo số lần sai; thử thách luôn ≥ 1 sao | Đặc tả mục VII |
| D8 | Dung sai giữ phím: ±45% (mới học), ±30% (luyện thêm), tối thiểu 180 ms | Giả định, cần chỉnh sau khi thử trên đàn thật |
| D9 | Tiếp tục sau tạm dừng: nốt đang kêu chỉ kêu nốt phần còn lại | Không lặp lại cả nốt, tổng thời lượng vẫn đúng |

## Giới hạn hiện tại

- Chưa có game "Xếp Nốt Nhạc" trong app nên chưa nối giai điệu vào game.
- Giai điệu tự tạo luyện qua "Chơi lại bằng đàn" trong công cụ, chưa mở được ở màn Luyện tập (`PracticeEngine` của Thư viện không có dấu lặng).
- Chưa có xuất / nhập MIDI (đặc tả cho phép để sau).
- Dấu nối chỉ tách ở vạch nhịp, chưa nhóm theo phách trong ô.
- Nốt ngoài dải bình thường (rất nhiều dòng kẻ phụ) làm vùng nhìn nới ra, khuông nhỏ lại.
- Âm thanh, độ trễ và cảm ứng chỉ mới kiểm thử trên Chromium; micro ở công cụ dùng chung bộ nhận diện cũ.

## Cần thử trên thiết bị thật

Chưa có bằng chứng thử trên iPad hay đàn MIDI thật; e2e dùng Chromium và Web MIDI giả.

- [ ] iPad Safari: chạm bốn mũi tên, kéo nốt ở bài 0.2, cuộn bàn phím bằng nút ‹ ›, tiếng đàn sau lần chạm đầu.
- [ ] iPad: chữ và nút trong cả sáng lẫn tối, hướng ngang.
- [ ] iPad + micro: bài 0.6 và "Chơi lại bằng đàn" (trường độ phải báo "không đo").
- [ ] Đàn MIDI thật: Note On / Off, giữ hợp âm, rút cáp giữa chừng không kẹt phím.
- [ ] Đàn MIDI thật: dung sai giữ phím ở D8 có hợp lý ở 60 và 120 BPM.
- [ ] Nghe mẫu luyện trường độ có kết thúc rõ ở loa iPad.
- [ ] Giọng cô giáo đọc đúng các câu chương 0.

## Nhật ký milestone (08/11/2026)

Kiểm thử chung ở cuối mục. "Hoàn thành" nghĩa là đã có code + kiểm thử tự động; phần cần phần cứng ghi ở checklist trên.

| Milestone | Đã làm | File chính | Trạng thái | Còn lại |
| --- | --- | --- | --- | --- |
| M0 Khảo sát | Đọc kiến trúc, giáo trình, khuông, bàn phím, audio, MIDI, lưu trữ; chốt D1–D3 | tài liệu này | Hoàn thành | — |
| M1 Dữ liệu | Cao độ, ký âm, vị trí khuông, trường độ, khoá, MIDI | `pitch.ts`, `note.ts` | Hoàn thành | — |
| M2 Công cụ cơ bản | Khuông, thông tin, bàn phím 88 phím cuộn, bốn mũi tên, phím thật, bán âm | `ToolBench`, `ToolParts`, `ExplorePanels`, `noteStaff.ts` | Hoàn thành | — |
| M3 Âm thanh | Tempo 40–160, công thức thời lượng, chống chồng tiếng, đếm phách, thanh thời lượng | `playback.ts`, `useToolAudio.ts` | Hoàn thành | Nghe thử trên iPad |
| M4 Bài 0.1–0.4 | Bước quan sát, tự nhấn, tìm phím, hiện dòng, chạm, kéo, công cụ | `chapter.ts`, `IntroSteps` | Hoàn thành | Kéo trên iPad |
| M5 Bài 0.5–0.7 | Đổi khoá, nốt – phím, 9 nhiệm vụ chấm điểm, kiểm tra đầu vào | `chapter.ts`, `IntroLessonScreen` | Hoàn thành | — |
| M6 So sánh | A/B độc lập, kết luận, 4 cách nghe, 7 loại câu hỏi | `compare.ts`, `ComparePanel` | Hoàn thành | — |
| M7 Giai điệu | Bộ biên tập, hoàn tác, ô nhịp + dấu nối, phát / tạm dừng, lưu / mở / nhân bản / xoá, tự lưu nháp | `melody.ts`, `MelodyPanel` | Một phần | Chưa mở ở màn Luyện tập, chưa có game đích |
| M8 Luyện nghe | Cao độ, trường độ, kết hợp, chuỗi; 3 độ khó, tự chọn độ khó, thống kê, nhận xét | `earTraining.ts`, `EarPanel` | Hoàn thành | — |
| M9 MIDI + piano ảo | Note On / Off, phím giữ, đổi nốt khi khám phá, chấm theo nốt mục tiêu khi luyện, đo giữ phím | `useToolAudio.ts`, `replay.ts` | Một phần | Chưa thử trên đàn thật |
| M10 Tích hợp | Khối Chương 0, lối tắt, 10 kỹ năng, thử thách, giọng cô | `SupplementScreen`, `registry.ts`, `progress.ts` | Một phần | Như M7 |
| M11 Kiểm thử | 69 unit test, 12 e2e, hồi quy toàn bộ (171 e2e) | `musicIntro.test.ts`, `e2e/music-intro.spec.ts` | Hoàn thành | — |
| M12 Hoàn thiện | Rà nhạc lý, tài liệu | tài liệu này, `architecture.md` | Một phần | Checklist thiết bị |

Lỗi đã sửa khi kiểm thử: đường viền vùng chạm khuông (VexFlow đặt `stroke` và `pointer-events` ở `<svg>`), bàn phím làm trang tràn ngang, nốt A/B đổi chỗ khi đổi nốt đang chỉnh, tiếp tục bài dở mất điểm các bước trước.
