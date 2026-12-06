# SESSION HANDOFF — VietPiano

Cập nhật: 01/12/2026 bởi phiên Claude Code `vietpiano-db` (Safe Session Consolidation).
RULESET: VADS 1.1 @ vads-v1.1 (7d6d2cb23d3b) + UIUX: chưa khai báo + QA: chưa khai báo. Preflight: OK (mã thoát 0).

Phiên mới: đọc file này + `CLAUDE.md` + `docs/architecture.md` là đủ để tiếp tục, không cần lịch sử trò chuyện.

## Dọn dẹp 06/12/2026 (D-34, D-35)

- Canon in D (trung cấp): tay trái ô 1–12 đúng bản in (Rê4 / Si3); tách tay theo ô (`melodyFloorNear`) — commit `463f20d`. D-34 (hạ cả nửa ô) không cần nữa.
- Đã xoá: bài cá nhân `personal/long-long-ago.ts` (trùng bài công khai), 2 stash cũ, worktree + nhánh `release/long-long-ago`, `aidm/task-28` (đã nằm trong main).
- D-35 (Approved → Implemented): 2 worktree Gemini `them_khuong_*` đã xoá cùng nhánh; thay đổi chưa commit đã bỏ hẳn (người dùng xoá luôn bản lưu patch, 06/12).
- Chỉ còn một worktree: `D:/Projects/VietPiano` [main].

## Quyết định D-33 (02/12/2026, Approved → Implemented)

- Chủ dự án xác nhận có quyền đăng bản chép “Long, long Ago” từ PPS Music, trang 15, và duyệt phát hành bài trên GitHub Pages.
- Bản phát hành đưa bài vào thư viện chung, hỗ trợ dấu nối ở nốt Đô cuối và lấy gốc từ `origin/main`. Phạm vi duyệt là bài này và phần mã cần để luyện, phát và xuất đúng bản chép.

## 0000. Quyết định D-32 (01/12/2026)

- `aidm/task-28` → ĐÃ GỘP vào main (`2fd8ce1`): `docs/MILESTONES.md` kèm ghi chú "ảnh chụp 05/11, chưa cập nhật". Worktree của AI Dev Manager giữ nguyên.
- 2 worktree Gemini `them_khuong_*`: người dùng chọn GIỮ NGUYÊN (Deferred). Đã bị main thay thế; bài "March of Camels" nghi còn bản quyền — không gộp.
- v2.48 đã phát hành (ô Chương 0 ở hàng Nhập môn trang chủ). Commit gộp MILESTONES chưa push (chỉ tài liệu).

## 000. Quyết định D-31 (01/12/2026, Verified)

- Phát hành `v2.47.261201.162354` (`d7304af`, có tag) = v2.46 + Chương 0 / Công cụ Khám phá nốt; deploy GitHub Pages run 46616061800 thành công.
- Đã gỡ worktree `D:/Projects/VietPiano-intro` + nhánh `feature/music-intro` (đã nằm trọn trong main).
- Còn lại: worktree Gemini `them_khuong_*` (thay đổi chưa commit) và `aidm/task-28` — chờ quyết định.

## 00. Gộp feature/music-intro (01/12/2026, Implemented → Verified trên máy, CHƯA push)

- Gộp main vào nhánh (`e73d551`), giải 8 xung đột bằng cách giữ cả hai bên, rồi fast-forward `main`.
- Kiểm chứng: typecheck, 2525 unit test, build, `npm run voice` 1965/1965 câu (không tạo file mới), e2e toàn bộ 206 đạt / 2 skip.
- `main` đi trước `origin/main` 3 commit (+ commit ghi chú này). Push = deploy → chờ duyệt (+ `npm run release`).
- Worktree `D:/Projects/VietPiano-intro` + nhánh `feature/music-intro` đã nằm trọn trong main → gỡ được khi được duyệt.
- Chưa thử iPad / đàn MIDI thật (checklist docs/music-intro.md). Chương 0 chưa có ô trong hàng "Nhập môn" của trang chủ (chỉ vào từ màn Làm quen từng nốt).

## 0. Quyết định D-30 (01/12/2026, đã duyệt → Implemented → Verified)

- Release + push: `v2.46.261201.114221` (commit `0cef1b8`, có tag), deploy GitHub Pages run 46577662300 **thành công**.
- Gỡ worktree + nhánh `redesign_ui_ux_professional` (đã nằm trong main; `git worktree remove` + `git branch -d`, không --force).
- `feature/music-intro`: GIỮ, gộp lại ở một phiên riêng (rebase lên main, giải 7 xung đột, `npm run voice`). Chưa làm.
- Các mục bảng 1 / 4 dưới đây là trạng thái TRƯỚC D-30 (main nay đã khớp origin/main).

## 1. Trạng thái tổng thể

- Nhánh làm việc: `main`, cây làm việc sạch sau consolidation. `origin/main` = `f7587fe` (v2.45, đã deploy).
- `main` đi trước `origin/main` 6 commit (5 commit dưới + commit bàn giao này), **CHƯA push** (push = deploy GitHub Pages → cần chủ dự án duyệt):

| Commit | Nội dung | Kiểm chứng |
| --- | --- | --- |
| `be72a74` | chore(vads): khối quy tắc VADS 1.1 (D-29) | có sẵn trước phiên này |
| `e79f1af` | Đố bé nốt gì?: ⚡ Tốc độ chơi + tốc độ cô đọc | unit + build + e2e note-quiz đạt |
| `2a18170` | Trang chủ: thẻ Hôm nay + lưới mục + hàng Nhập môn 4 bước | unit + build + e2e app đạt |
| `030dc53` | Thư viện: bài cá nhân `src/core/lessons/personal/` (.gitignore, không deploy) | unit + build + e2e song-library đạt |
| `d1a0596` | Flappy Note: giai điệu Twinkle Twinkle | unit + build + e2e flappy-note đạt |

Bốn commit cuối là các thay đổi đang dở ở `main` (13–29/11) của các phiên trước, chưa từng commit. Đã đối chiếu: nội dung 4 commit
khớp byte-đúng với bản sao lưu trước khi commit. Chưa chạy `npm run release` (chưa tăng VERSION).

## 2. Kết quả kiểm thử (01/12/2026, trên `main` sau consolidation)

- `npm test`: 138 file / 2456 test đạt.
- `npm run build`: đạt (typecheck + bundle + service worker).
- e2e liên quan (app, note-quiz, flappy-note, song-library): 62 đạt, 2 skip.
- e2e toàn bộ (`npm run test:e2e`): 194 đạt, 2 skip, 0 lỗi (16,9 phút — lâu hơn mức 8–10 phút ghi trong CLAUDE.md).
- Chưa kiểm thử trên iPad thật / đàn MIDI thật cho các thay đổi này.

## 3. Phiên đã kiểm tra

- Công cụ `ListAgents` chỉ thấy MỘT phiên VietPiano: `vietpiano-db` (phiên này). Các phiên khác thuộc dự án khác
  (viet-optical, viet-music, viet-remote, viettv, ai-dev-manager, w0/w1-*, feature-ai) — không đụng tới.
- Không có tiến trình node / vite / playwright nào đang chạy cho VietPiano lúc kiểm kê.
- `git stash@{0}` (13/11, "WIP on main: 873ee7d"): bản sớm của thay đổi trang chủ — bản mới hơn đã nằm trong `2a18170`.
  Giữ nguyên, không drop (xoá stash cần duyệt).

## 4. Worktree / nhánh chưa tích hợp (GIỮ LẠI, không tự gộp)

| Worktree | Nhánh | So với main | Trạng thái | Đề xuất |
| --- | --- | --- | --- | --- |
| `D:/Projects/VietPiano-intro` | `feature/music-intro` | +1 / −53 | sạch; commit 09/11 "Chương 0 + Công cụ Khám phá nốt" | Merge thử: **7 file xung đột** (`App.tsx`, `shortcuts/registry.ts`, `shortcuts/types.ts`, `SupplementScreen.tsx`, `docs/supplement.md`, `scripts/voice.ts`, `public/voice/index.json`). Cần chủ dự án quyết còn muốn tính năng này không; nếu có → một phiên riêng rebase + `npm run voice` lại |
| `C:/Users/Tien/.aidm-worker/worktrees/vietpiano/t28` | `aidm/task-28` | +1 / −66 | sạch; `docs/MILESTONES.md` (05/11, AI Dev Manager) | Merge sạch nhưng là kế hoạch cũ chưa duyệt → chờ quyết định |
| `.gemini/antigravity/worktrees/VietPiano/redesign_ui_ux_professional` | `redesign_ui_ux_professional` | +0 / −33 | sạch, đã nằm hết trong main | Có thể gỡ worktree + nhánh (đã an toàn) — cần duyệt |
| `.gemini/antigravity/worktrees/VietPiano/them_khuong_nh_c_mau_xanh` | cùng tên | +0 / −80 | **thay đổi chưa commit** (04/11, Gemini: tên bài xanh lá cho bài sách thiếu nhi) | Có vẻ đã bị thay bởi "Bài chép từ sách PPS" (v2.41). Giữ nguyên |
| `.gemini/antigravity/worktrees/VietPiano/them_khuong_nhac_xanh_la` | cùng tên | +0 / −80 | **thay đổi chưa commit** (04/11, Gemini, biến thể của nhánh trên) | Giữ nguyên |

Sao lưu (ngoài repo, không commit): `D:/Projects/VietPiano-backups/2026-12-01/` — patch + tar file mới của `main` (trước khi commit)
và của 2 worktree Gemini có thay đổi chưa commit. Khôi phục: `git apply <file>.patch` trong worktree tương ứng.

## 5. Nhiệm vụ / quyết định còn mở (từ memory + docs)

- Chờ duyệt PUSH 6 commit ở mục 1 (+ `npm run release` trước khi deploy).
- Chờ quyết định Đô Rê Mi hay C4 cho 2 giáo trình dẫn dắt (labelStyle 'letter').
- Happy Birthday 3 cấp: chờ duyệt hoà âm, chờ thử đàn MIDI thật (docs/happy-birthday.md).
- Lối tắt thông minh S1–S8 chờ duyệt (docs/smart-shortcuts.md); AI Coach D12 chờ duyệt (docs/ai-coach/).
- "Đố bé nốt gì?": quyết định chờ duyệt ở docs/note-quiz.md.
- Cầu vồng hai bàn tay, Khám phá âm thanh: chưa thử iPad / MIDI thật / trẻ thật.
- Nhật ký Biểu diễn là TẠM THỜI — gỡ theo docs/perform-log.md khi người dùng báo.
- Dòng phiên bản dọc mép trái (`AppVersionSide`) là tạm thời — xoá khi người dùng báo.

## 6. Blocker

- Không có blocker kỹ thuật. Các việc còn lại đều chờ quyết định của chủ dự án (push/deploy, nhánh music-intro, dọn worktree).

## 7. Ưu tiên cho phiên tiếp theo

1. Sau khi được duyệt: `npm run release` → push `main` → kiểm tra GitHub Actions deploy.
2. Quyết định số phận `feature/music-intro` (tích hợp lại bằng phiên riêng, hoặc lưu trữ).
3. Dọn worktree đã tích hợp (`redesign_ui_ux_professional`) khi được duyệt; worktree Gemini chỉ dọn khi chủ dự án xác nhận bỏ.
4. Thử thiết bị thật cho các tính năng v2.29–v2.45.

## 8. Final gate

**READY_WITH_BLOCKERS** (01/12/2026). Mã nguồn đã bảo toàn, `main` sạch, unit / build / e2e toàn bộ đạt.
Còn chờ quyết định: push 6 commit, nhánh `feature/music-intro` (7 xung đột), `aidm/task-28`, dọn worktree, 2 worktree Gemini có thay đổi chưa commit.
