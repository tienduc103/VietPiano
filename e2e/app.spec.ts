import { expect, test, type Page } from '@playwright/test';

async function openLesson(page: Page, id: string) {
  await page.goto('/?screen=library');
  await page.getByTestId(`lesson-${id}`).click();
  await expect(page.locator('[data-testid="score"] svg .score-note').first()).toBeVisible();
}

test('thư viện hiển thị đủ nhóm bài học', async ({ page }) => {
  await page.goto('/?screen=library');
  await expect(page.getByRole('heading', { name: 'VietPiano' })).toBeVisible();
  for (const name of ['Nhận biết nốt', 'Gam', 'Bài tập tay phải', 'Bài tập tay trái', 'Bài tập hai tay', 'Bé tự học theo số ngón tay', 'Bài hát']) {
    await expect(page.getByRole('heading', { name, exact: true })).toBeVisible();
  }
  // 38 bài hát + 3 bản phối Happy Birthday (Cơ bản / Trung cấp / Nâng cao).
  await expect(page.locator('[data-testid^="lesson-song-"]')).toHaveCount(41);
});

test('dòng phiên bản hiện ở cuối mọi màn hình', async ({ page }) => {
  // Đọc từ file VERSION lúc build; chưa phát hành thì là "dev".
  const version = /VietPiano · phiên bản (dev|[1-9]\d*\.\d{2}\.\d{6}\.\d{6})$/;
  await page.goto('/?screen=library');
  await expect(page.getByTestId('app-version')).toHaveText(version);
  await page.getByRole('button', { name: 'Cài đặt' }).click();
  await expect(page.getByTestId('app-version')).toHaveText(version);
  await openLesson(page, 'scale-c-major');
  await expect(page.getByTestId('app-version')).toBeInViewport();
  await expect(page.getByTestId('app-version')).toHaveText(version);
});

test('khuông nhạc vẽ đúng số nốt, khoá Fa cho bài tay trái', async ({ page }) => {
  await openLesson(page, 'lh-five-finger');
  await expect(page.locator('.score-note')).toHaveCount(22);
  await expect(page.locator('.score-note.is-current')).toHaveCount(1);
  await expect(page.getByTestId('expected-note')).toHaveText('C3');
});

test('bài cho bé: số ngón tay trên khuông, ô trạng thái và bàn phím ảo', async ({ page }) => {
  await openLesson(page, 'kid-rh-five');
  await expect(page.locator('.score-finger')).toHaveCount(19);
  await expect(page.locator('.score-finger.is-current')).toHaveText('1');
  await expect(page.getByTestId('expected-finger')).toHaveText('ngón 1');
  await expect(page.getByTestId('key-finger')).toHaveText('1');

  await page.keyboard.press('a'); // C4
  await expect(page.getByTestId('expected-finger')).toHaveText('ngón 2');
  await expect(page.locator('button[data-midi="62"] [data-testid="key-finger"]')).toHaveText('2');
  if (process.env.SHOT) await page.screenshot({ path: process.env.SHOT });
});

test('bài hai tay: khuông đôi, nhắc tay và ngón theo từng nốt', async ({ page }) => {
  await openLesson(page, 'bh-echo');
  await expect(page.locator('.score-note')).toHaveCount(24);
  await expect(page.getByTestId('expected-hand')).toHaveText('Tay phải');
  await expect(page.getByTestId('expected-finger')).toHaveText('ngón 1');

  for (const midi of [60, 62, 64]) {
    await page.locator(`button[data-midi="${midi}"]`).dispatchEvent('pointerdown'); // C4 D4 E4 (tay phải)
    await page.waitForTimeout(150);
  }
  await expect(page.getByTestId('expected-note')).toHaveText('C3');
  await expect(page.getByTestId('expected-hand')).toHaveText('Tay trái');
  await expect(page.getByTestId('expected-finger')).toHaveText('ngón 5');
  if (process.env.SHOT) await page.screenshot({ path: process.env.SHOT });
});

test('demo mode: bàn phím máy tính, đúng thì chuyển nốt, sai thì giữ nguyên', async ({ page }) => {
  await openLesson(page, 'scale-c-major');
  await expect(page.getByTestId('expected-note')).toHaveText('C4');

  // A = C4 → đúng
  await page.keyboard.press('a');
  await expect(page.getByTestId('expected-note')).toHaveText('D4');
  await expect(page.getByTestId('progress-text')).toHaveText('1/16');

  // F = F4 → sai, vẫn chờ D4 (chờ qua khoảng chống nhảy nốt 120 ms)
  await page.waitForTimeout(150);
  await page.keyboard.press('f');
  await expect(page.getByTestId('status-title')).toHaveText('Sai');
  await expect(page.getByTestId('expected-note')).toHaveText('D4');

  // Bàn phím ảo trên màn hình (chạm)
  await page.locator('button[data-midi="62"]').dispatchEvent('pointerdown');
  await expect(page.getByTestId('expected-note')).toHaveText('E4');

  // Quay lại & bỏ qua
  await page.getByRole('button', { name: 'Nốt trước' }).click();
  await expect(page.getByTestId('expected-note')).toHaveText('D4');
  await page.getByRole('button', { name: 'Bỏ qua nốt' }).click();
  await expect(page.getByTestId('expected-note')).toHaveText('E4');

  // Chơi lại từ đầu
  await page.getByRole('button', { name: 'Chơi lại từ đầu' }).click();
  await expect(page.getByTestId('expected-note')).toHaveText('C4');
  await expect(page.getByTestId('progress-text')).toHaveText('0/16');
});

test('hoàn thành bài, lưu tiến độ vào IndexedDB và hiện trên thư viện', async ({ page }) => {
  await openLesson(page, 'scale-c-major');
  // C4 D4 E4 F4 | G4 A4 B4 C5 | C5 B4 A4 G4 | F4 E4 D4 C4 (k = C5)
  for (const key of 'asdfghjkkjhgfdsa') {
    await page.keyboard.press(key);
    await page.waitForTimeout(140); // > minAdvanceIntervalMs
  }
  await expect(page.getByRole('dialog', { name: 'Kết quả' })).toBeVisible();
  await expect(page.getByRole('dialog')).toContainText('100%');
  await expect(page.getByTestId('fireworks')).toBeAttached(); // đúng 100% → pháo hoa
  await page.getByRole('button', { name: 'Về thư viện' }).last().click();
  await expect(page.getByTestId('lesson-scale-c-major')).toContainText('100%');

  // Tải lại trang: tiến độ vẫn còn (IndexedDB)
  await page.reload();
  await expect(page.getByTestId('lesson-scale-c-major')).toContainText('100%');
  await expect(page.getByRole('heading', { name: 'Học gần đây' })).toBeVisible();
});

test('ẩn/hiện tên nốt', async ({ page }) => {
  await openLesson(page, 'notes-seven');
  await expect(page.locator('.score-label')).toHaveCount(14);
  await page.getByRole('button', { name: 'Ẩn tên nốt' }).click();
  await expect(page.locator('.score-label')).toHaveCount(0);
  await page.getByRole('button', { name: 'Hiện tên nốt' }).click();
  await expect(page.locator('.score-label')).toHaveCount(14);
});

test('tắt tên nốt / số ngón trên khuông: khối "Cần đánh" và bàn phím ảo tắt theo, vẫn chấm như cũ', async ({ page }) => {
  await openLesson(page, 'kid-rh-five');
  await page.keyboard.press('a'); // C4 → sang D4 (phím Đô luôn ghi tên nên kiểm tra bằng nốt khác)
  const keyD4 = page.locator('button[data-midi="62"]');
  await expect(page.getByTestId('expected-note')).toHaveText('D4');
  await expect(keyD4).toContainText('D4');

  // Tắt tên nốt: số ngón vẫn còn; phím Đô vẫn ghi tên để định hướng.
  await page.getByRole('button', { name: 'Ẩn tên nốt' }).click();
  await expect(page.getByTestId('status')).not.toContainText('Cần đánh');
  await expect(page.getByTestId('expected-note')).toHaveCount(0);
  await expect(page.getByTestId('expected-finger')).toHaveText('ngón 2');
  await expect(keyD4).not.toContainText('D4');
  await expect(keyD4.getByTestId('key-finger')).toHaveText('2');
  await expect(page.locator('button[data-midi="60"]')).toContainText('C4');

  // Tắt luôn số ngón: dưới khuông không còn gợi ý nào.
  await page.getByTestId('score-display').click();
  const fingersSwitch = page.getByTestId('score-display-panel').getByRole('switch', { name: 'Số ngón tay' });
  await fingersSwitch.click();
  await expect(page.getByTestId('expected-finger')).toHaveCount(0);
  await expect(page.getByTestId('expected-hand')).toHaveCount(0);
  await expect(page.getByTestId('key-finger')).toHaveCount(0);
  if (process.env.SHOT) await page.screenshot({ path: process.env.SHOT });

  // Chỉ đổi phần hiển thị: đánh đúng vẫn sang nốt.
  await page.keyboard.press('s'); // D4
  await expect(page.getByTestId('progress-text')).toHaveText(/^2\//);

  // Bật lại thì hiện lại đủ.
  await fingersSwitch.click();
  await page.getByRole('button', { name: 'Hiện tên nốt' }).click();
  await expect(page.getByTestId('expected-note')).toBeVisible();
  await expect(page.getByTestId('expected-finger')).toBeVisible();
  await expect(page.getByTestId('key-finger')).toBeVisible();
});

test('bài hai tay: tắt tên nốt / số ngón → ô Tay phải / Tay trái và hợp âm tay trái tắt theo', async ({ page }) => {
  await openLesson(page, 'song-romance-2-hands');
  await page.getByRole('button', { name: 'Ẩn tên nốt' }).click();
  // Chỉ còn số ngón của hai tay.
  await expect(page.getByTestId('expected-note')).toHaveCount(0);
  await expect(page.getByTestId('expected-finger')).toHaveText('ngón 5');
  await expect(page.getByTestId('expected-left')).toHaveCount(0);
  await expect(page.getByTestId('expected-left-finger')).toHaveText('ngón 5·3·1');

  // Bước 2, tay trái giữ hợp âm: không lộ tên nốt đang giữ.
  await page.locator('[data-midi="69"]').click();
  for (const m of [50, 53, 57]) await page.locator(`[data-midi="${m}"]`).click();
  await expect(page.getByTestId('progress-text')).toHaveText('1/92');
  await expect(page.getByTestId('expected-left')).toHaveText('giữ');

  // Tập riêng tay trái (hợp âm): vẫn còn số ngón.
  await page.getByTestId('hand-left').click();
  await expect(page.getByTestId('expected-note')).toHaveCount(0);
  await expect(page.getByTestId('expected-finger')).toHaveText('ngón 5·3·1');

  // Tắt luôn số ngón: không còn khối hướng dẫn nào, kể cả bản vô hình chừa chỗ.
  await page.getByTestId('score-display').click();
  await page.getByTestId('score-display-panel').getByRole('switch', { name: 'Số ngón tay' }).click();
  await page.getByTestId('score-display').click();
  await expect(page.getByTestId('status')).not.toContainText('Cần đánh');
  await page.getByTestId('hand-both').click();
  await expect(page.getByTestId('hands-guide')).toHaveCount(0);
  await expect(page.getByTestId('status')).not.toContainText('Tay phải');
});

test('tự cuộn khuông nhạc theo tiến độ', async ({ page }) => {
  await openLesson(page, 'song-twinkle');
  const strip = page.locator('[data-testid="score"] > div').last();
  const before = await strip.evaluate((el) => getComputedStyle(el).transform);
  // Twinkle: C4 C4 G4 G4 A4 A4 G4 F4 F4 E4 E4 D4 D4 C4 (a a g g h h g f f d d s s a)
  for (const key of 'aagghhgffddssa') {
    await page.keyboard.press(key);
    await page.waitForTimeout(140);
  }
  await expect(page.getByTestId('progress-text')).toHaveText('14/42');
  await expect.poll(() => strip.evaluate((el) => getComputedStyle(el).transform)).not.toBe(before);
});

test('tự ẩn bàn phím ảo khi đang đánh: chỉ ẩn khi dùng micro, tắt micro thì hiện lại', async ({ page }) => {
  await openLesson(page, 'scale-c-major');
  const keyboard = page.locator('button[data-midi="60"]');
  const modeButton = page.getByTestId('keyboard-mode');
  const score = page.getByTestId('score');
  // Một nút xoay vòng Hiện → Tự ẩn → Ẩn; bề rộng cố định → hàng tiêu đề không xê dịch.
  await expect(modeButton).toHaveAttribute('data-mode', 'on');
  const width = (await modeButton.boundingBox())!.width;
  await modeButton.click();
  await expect(modeButton).toHaveAttribute('data-mode', 'auto');
  expect((await modeButton.boundingBox())!.width).toBe(width);

  // Bàn phím ảo là nguồn nốt → vẫn hiện để bấm được.
  await page.keyboard.press('a');
  await expect(page.getByTestId('progress-text')).toHaveText('1/16');
  await expect(keyboard).toBeVisible();

  // Micro: đánh được nốt → bàn phím ẩn nhưng vẫn giữ chỗ (khuông không đổi kích thước); tắt micro → hiện lại.
  await page.getByRole('button', { name: 'Chơi lại từ đầu' }).click();
  const scoreHeight = (await score.boundingBox())!.height;
  await page.getByTestId('mic-button').click();
  await expect(page.getByTestId('progress-text')).not.toHaveText('0/16', { timeout: 20_000 });
  await expect(keyboard).toBeHidden();
  expect((await score.boundingBox())!.height).toBe(scoreHeight);
  await page.getByTestId('mic-button').click();
  await expect(keyboard).toBeVisible();

  // Chế độ Ẩn: bỏ hẳn bàn phím; bấm tiếp → Hiện.
  await modeButton.click();
  await expect(modeButton).toHaveAttribute('data-mode', 'off');
  await expect(page.getByTestId('practice-keyboard')).toHaveCount(0);
  await modeButton.click();
  await expect(modeButton).toHaveAttribute('data-mode', 'on');
  await expect(keyboard).toBeVisible();
});

test('báo lỗi rõ ràng khi bị từ chối quyền micro', async ({ page }) => {
  await page.addInitScript(() => {
    navigator.mediaDevices.getUserMedia = () => Promise.reject(new DOMException('denied', 'NotAllowedError'));
  });
  await openLesson(page, 'notes-seven');
  await page.getByTestId('mic-button').click();
  await expect(page.getByRole('alert')).toContainText('Chưa được cấp quyền micro');
});

test('micro (âm thanh giả lập gam Đô trưởng) → nhận diện và tự chuyển nốt', async ({ page }) => {
  await openLesson(page, 'scale-c-major');
  await page.getByTestId('mic-button').click();
  await expect(page.getByTestId('mic-button')).toHaveText(/Micro đang bật/);
  // File WAV phát C4 D4 E4 F4 G4 A4 B4 C5 (lặp lại). Nửa đầu bài là gam đi lên.
  await expect(page.getByTestId('progress-text')).toHaveText(/^([4-9]|1\d)\/16$/, { timeout: 20_000 });
  // Không được nhảy quá nhiều nốt: số lần sai phải nhỏ so với số nốt đúng.
  const wrong = Number((await page.getByTitle('Số lần sai').textContent())?.replace(/\D/g, ''));
  expect(wrong).toBeLessThanOrEqual(3);

  // Tắt micro → giải phóng stream
  await page.getByTestId('mic-button').click();
  await expect(page.getByTestId('mic-button')).toHaveText(/Bật micro/);
});

test('nút micro nổi: luôn hiển thị, bấm để bật/tắt micro, hiện nốt đang nghe; tắt được trong Cài đặt', async ({ page }) => {
  await page.goto('/?screen=library');
  const floating = page.getByTestId('floating-mic');
  await expect(floating).toBeVisible();
  await expect(floating).toHaveAttribute('aria-pressed', 'false');
  // Bật micro ngay ở thư viện; micro giả phát gam Đô trưởng → nút hiện tên nốt.
  await floating.click();
  await expect(floating).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByTestId('floating-mic-note')).toContainText(/[A-G]\d/, { timeout: 10_000 });

  await floating.click();
  await expect(floating).toHaveAttribute('aria-pressed', 'false');

  // Luyện tập: nút nằm trong khung khuông nhạc, cùng trạng thái với nút micro chính.
  await page.getByTestId('lesson-scale-c-major').click();
  await expect(page.locator('main [data-testid="floating-mic"]')).toBeVisible();
  await page.getByTestId('floating-mic').click();
  await expect(page.getByTestId('mic-button')).toHaveText(/Micro đang bật/);
  // Micro giả phát gam Đô → bài bắt đầu (đang chơi) → ẩn mọi nút nổi; chơi lại từ đầu → hiện lại.
  await expect(page.getByTestId('progress-text')).not.toHaveText(/^0\//, { timeout: 10_000 });
  await expect(page.getByTestId('floating-mic')).toHaveCount(0);
  await page.getByTestId('mic-button').click();
  await expect(page.getByTestId('mic-button')).toHaveText(/Bật micro/);
  await page.getByRole('button', { name: 'Chơi lại từ đầu' }).click();
  await expect(page.getByTestId('floating-mic')).toHaveAttribute('aria-pressed', 'false');

  await page.getByRole('button', { name: 'Về thư viện' }).first().click();
  await page.getByRole('button', { name: 'Cài đặt' }).click();
  await expect(page.getByTestId('floating-mic')).toBeVisible();
  await page.getByRole('switch', { name: /Hiện nút micro nổi/ }).click();
  await expect(page.getByTestId('floating-mic')).toHaveCount(0);
  await page.getByRole('button', { name: 'Quay lại' }).click();
  await expect(page.getByRole('heading', { name: 'VietPiano' })).toBeVisible();
  await expect(page.getByTestId('floating-mic')).toHaveCount(0);
});

test('ẩn trang (chạy nền) thì tự tắt micro và hiện nút bật lại', async ({ page }) => {
  await openLesson(page, 'notes-seven');
  await page.getByTestId('mic-button').click();
  await expect(page.getByTestId('mic-button')).toHaveText(/Micro đang bật/);
  await page.evaluate(() => {
    Object.defineProperty(document, 'visibilityState', { value: 'hidden', configurable: true });
    document.dispatchEvent(new Event('visibilitychange'));
  });
  await expect(page.getByTestId('mic-button')).toHaveText(/Bật lại micro/);
  await expect(page.getByRole('status').filter({ hasText: 'Micro đã tạm dừng' })).toBeVisible();
});

test('tự căn chỉnh: đo im lặng rồi hiện nốt cần đánh', async ({ page }) => {
  await page.goto('/?screen=library');
  await page.getByRole('button', { name: 'Cài đặt' }).click();
  await page.getByTestId('auto-calibrate').click();
  await expect(page.getByTestId('auto-calibration')).toContainText('Giữ yên lặng');
  // Bước 2: nốt đo đầu tiên là C3 — micro giả chỉ phát gam C4…C5 nên không bao giờ khớp.
  await expect(page.getByTestId('calibration-target')).toHaveText('C3', { timeout: 10_000 });
  await expect(page.getByTestId('auto-calibration')).toContainText('Bước 2/8');
  await page.getByRole('button', { name: 'Huỷ' }).click();
  await expect(page.getByTestId('auto-calibrate')).toBeVisible();
});

test('xuất ảnh khuông nhạc từ thư viện', async ({ page }) => {
  await page.goto('/?screen=library');
  await page.getByTestId('export-song-twinkle').click();
  const dialog = page.getByRole('dialog', { name: 'Xuất ảnh khuông nhạc' });
  await expect(dialog).toBeVisible();
  const preview = dialog.getByTestId('score-sheet-preview');
  await expect(preview).toBeVisible();
  // Ảnh nhiều dòng: rộng 2200px (scale 2), cao hơn một dòng khuông.
  const size = await preview.evaluate((img: HTMLImageElement) => ({ w: img.naturalWidth, h: img.naturalHeight }));
  expect(size.w).toBe(2200);
  expect(size.h).toBeGreaterThan(600);

  const downloadPromise = page.waitForEvent('download');
  await dialog.getByRole('button', { name: 'Tải ảnh PNG' }).click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toMatch(/^vietpiano-.+\.png$/);

  await dialog.getByRole('button', { name: 'Đóng' }).click();
  await expect(dialog).toBeHidden();
});

test('chạy theo nhịp: khuông nhạc tự chạy, đánh nốt nào cũng được tính', async ({ page }) => {
  await openLesson(page, 'scale-c-major');
  await page.getByTestId('mode-tempo').click();
  await expect(page.getByTestId('tempo-status')).toHaveText('Sẵn sàng');
  // Tăng tốc lên 160% (♩=72 → 115) cho test nhanh.
  for (let i = 0; i < 12; i++) await page.getByRole('button', { name: 'Nhanh hơn' }).click();
  await expect(page.getByTestId('tempo-bpm')).toHaveText('♩=115');

  // Bài cần C4 nhưng đánh F4 (sai cao độ) → vẫn bắt đầu chạy và tính là đã đánh.
  await page.keyboard.press('f');
  await expect(page.getByTestId('tempo-status')).toHaveText('Đang chạy');
  await expect(page.getByTestId('tempo-hits')).toHaveText('♪ 1');

  // Không đánh gì nữa: con trỏ vẫn tự chạy, các nốt bị lỡ.
  await expect(page.getByTestId('progress-text')).not.toHaveText('1/16', { timeout: 3000 });
  await expect(page.getByTestId('tempo-missed')).not.toHaveText('lỡ 0');

  // Tạm dừng rồi chơi lại từ đầu.
  await page.getByTestId('tempo-run').click();
  await expect(page.getByTestId('tempo-status')).toHaveText('Tạm dừng');
  await page.getByRole('button', { name: 'Chơi lại từ đầu' }).click();
  await expect(page.getByTestId('progress-text')).toHaveText('0/16');

  // Về chế độ Chờ nốt.
  await page.getByTestId('mode-wait').click();
  await expect(page.getByTestId('expected-note')).toHaveText('C4');
});

test('đếm nốt: mỗi nốt nghe thấy đi một nốt, nốt sai tô đỏ', async ({ page }) => {
  await openLesson(page, 'scale-c-major');
  await page.getByTestId('mode-count').click();
  await expect(page.getByTestId('mode-count')).toHaveAttribute('aria-checked', 'true');

  // Cần C4 nhưng đánh F4 → vẫn chuyển sang D4, nốt đầu tô đỏ.
  await page.keyboard.press('f');
  await expect(page.getByTestId('status-title')).toHaveText('Sai');
  await expect(page.getByTestId('expected-note')).toHaveText('D4');
  await expect(page.locator('.score-note').first()).toHaveClass(/is-wrong/);

  // D4 đúng → sang E4.
  await page.waitForTimeout(150);
  await page.keyboard.press('s');
  await expect(page.getByTestId('expected-note')).toHaveText('E4');
  await expect(page.getByTestId('progress-text')).toHaveText('2/16');
  await expect(page.locator('.score-note').nth(1)).toHaveClass(/is-correct/);

  // Lựa chọn được nhớ khi mở lại bài.
  await openLesson(page, 'scale-c-major');
  await expect(page.getByTestId('mode-count')).toHaveAttribute('aria-checked', 'true');
  await page.getByTestId('mode-wait').click();
});

test('kiểm tra theo nhịp: khuông nhạc chờ nốt, ghi lại máy nghe đúng/sai', async ({ page }) => {
  await page.goto('/?screen=library');
  await page.getByRole('button', { name: 'Cài đặt' }).click();
  await page.getByTestId('calibration-check-open').click();
  await expect(page.locator('[data-testid="calibration-check"] [data-testid="score"] svg .score-note')).toHaveCount(15);
  await page.getByTestId('calibration-check-start').click();
  await expect(page.getByTestId('beat-indicator')).toBeVisible();
  // Micro giả phát gam C4…C5: bài kiểm tra C4 E4 G4 C5 … → nhận C4, E4, G4, C5; D4, F4… là "sai".
  const heard = page.getByTestId('calibration-check-heard');
  await expect(heard).toContainText('đúng', { timeout: 20_000 });
  await expect(heard).toContainText('sai', { timeout: 20_000 });
  await expect(page.getByTestId('calibration-check-status')).toContainText('Đang chờ nốt', { timeout: 20_000 });
  await page.getByRole('button', { name: 'Đóng' }).click();
  await expect(page.getByTestId('calibration-check')).toHaveCount(0);
});

test('hồ sơ người học: gợi ý theo tuổi, đánh giá và tiến độ riêng từng người', async ({ page }) => {
  await page.goto('/?screen=library');
  await page.getByTestId('create-profile').click();
  await page.getByTestId('profile-name').fill('An');
  await page.getByTestId('profile-age').fill('30');
  await page.getByRole('button', { name: 'Chơi được bài hát' }).click();
  await page.getByTestId('profile-save').click();

  await expect(page.getByTestId('profile-An')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByRole('heading', { name: 'Gợi ý cho An' })).toBeVisible();
  await expect(page.locator('[data-testid^="rec-"]')).toHaveCount(6);
  await expect(page.locator('[data-testid^="rec-kid-"]')).toHaveCount(0);
  await expect(page.getByTestId('assess-skill')).toContainText('0 bài đạt');

  // Luyện một bài → đánh giá cập nhật cho An.
  await openLesson(page, 'scale-c-major');
  for (const key of 'asdfghjkkjhgfdsa') {
    await page.keyboard.press(key);
    await page.waitForTimeout(140);
  }
  await expect(page.getByRole('dialog', { name: 'Kết quả' })).toBeVisible();
  await page.getByRole('button', { name: 'Về thư viện' }).last().click();
  await expect(page.getByTestId('assess-skill')).toContainText('1 bài đạt');
  await expect(page.getByTestId('assess-time')).toContainText('1 phiên');
  // 15 nốt được đo (trừ nốt đầu), bấm cách nhau ~140 ms.
  await expect(page.getByTestId('reading-speed')).toHaveText(/Đọc nốt: 0,[1-9] giây\/nốt/);
  await page.getByRole('button', { name: /Xem các tiêu chí khác/ }).click();
  await expect(page.getByTestId('criteria')).toContainText('Đều đặn');
  await expect(page.getByTestId('criteria')).toContainText('Tốc độ đọc nốt');
  await expect(page.getByTestId('criteria')).toContainText('Nốt hay sai');

  // Hồ sơ thứ hai (5 tuổi): gợi ý bài cho bé, tiến độ tách riêng.
  await page.getByRole('button', { name: 'Thêm người học' }).click();
  await page.getByTestId('profile-name').fill('Na');
  await page.getByTestId('profile-age').fill('5');
  await page.getByTestId('profile-save').click();
  await expect(page.getByTestId('profile-Na')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('[data-testid^="rec-"]').first()).toHaveAttribute('data-testid', /^rec-kid-/);
  await expect(page.getByTestId('lesson-scale-c-major')).not.toContainText('100%');

  await page.getByTestId('profile-An').click();
  await expect(page.getByTestId('lesson-scale-c-major')).toContainText('100%');

  // Tải lại: hồ sơ (localStorage) và phiên gắn hồ sơ (IndexedDB) vẫn còn.
  await page.reload();
  await expect(page.getByTestId('profile-An')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByTestId('assess-skill')).toContainText('1 bài đạt');
});

test('đánh thử 15 giây: tự bật micro, mỗi nốt hiện một lần, bấm lại không bị nhân đôi', async ({ page }) => {
  await page.goto('/?screen=library');
  await page.getByRole('button', { name: 'Cài đặt' }).click();
  const btn = page.getByTestId('listen-test');
  await btn.click();
  await expect(page.getByTestId('mic-button').first()).toHaveText(/Micro đang bật/);
  await expect(btn).toHaveText(/Dừng \(còn \d+ giây\)/);
  // Dừng rồi chạy lại: trước đây mỗi lần bấm gắn thêm một bộ nghe → mỗi nốt hiện hai lần.
  await btn.click();
  await expect(btn).toHaveText('Đánh thử (15 giây)');
  await btn.click();
  const notes = page.locator('[data-testid="heard-notes"] span.rounded-lg');
  await expect(notes).toHaveCount(5, { timeout: 15_000 });
  const labels = await notes.allTextContents();
  // Micro giả phát gam đi lên → không có hai nốt liền nhau giống nhau.
  for (let i = 1; i < labels.length; i++) expect(labels[i]).not.toBe(labels[i - 1]);
});

// TẠM THỜI tắt nút nổi tải lại cứng (thay bằng nút Cập nhật bản mới nhất) — bật lại nút thì bỏ .skip.
test('nút nổi tạm tắt; nút Cập nhật bản mới nhất: đã mới nhất thì không tải lại, có bản mới thì xoá cache + tải lại', async ({ page }) => {
  await page.goto('/?screen=library');
  await expect(page.getByTestId('floating-reload')).toHaveCount(0);
  const btn = page.getByTestId('update-app');
  await expect(btn).toBeVisible();
  await page.evaluate(() => ((window as unknown as { __marker: boolean }).__marker = true));
  // version.json của server trùng phiên bản đang chạy → báo, không tải lại.
  await btn.click();
  await expect(btn).toHaveText(/Đã là bản mới nhất/);
  expect(await page.evaluate(() => (window as unknown as { __marker?: boolean }).__marker)).toBe(true);
  // Giả server có bản mới.
  await page.route('**/version.json*', (route) => route.fulfill({ contentType: 'application/json', body: '{"version":"9.99.999999.999999"}' }));
  await page.getByRole('button', { name: 'Cài đặt' }).click();
  await page.evaluate(async () => {
    await caches.open('test-cache');
  });
  await page.getByTestId('update-app').click();
  await page.waitForFunction(() => !(window as unknown as { __marker?: boolean }).__marker);
  await expect(page.getByTestId('app-version')).toBeVisible();
  expect(await page.evaluate(() => caches.has('test-cache'))).toBe(false);
});

test('trang chủ báo có phiên bản mới: không có bản mới thì không hiện; Để sau ẩn; Cập nhật ngay xoá cache + tải lại', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByTestId('dashboard')).toBeVisible();
  await page.waitForTimeout(500);
  await expect(page.getByTestId('update-banner')).toHaveCount(0);

  await page.route('**/version.json*', (route) => route.fulfill({ contentType: 'application/json', body: '{"version":"9.99.999999.999999"}' }));
  await page.reload();
  const banner = page.getByTestId('update-banner');
  await expect(banner).toContainText('Đã có phiên bản mới 9.99.999999.999999');
  await banner.getByRole('button', { name: 'Để sau' }).click();
  await expect(banner).toHaveCount(0);

  await page.reload();
  await page.evaluate(async () => {
    (window as unknown as { __marker: boolean }).__marker = true;
    await caches.open('test-cache');
  });
  await page.getByTestId('update-banner-apply').click();
  await page.waitForFunction(() => !(window as unknown as { __marker?: boolean }).__marker);
  await expect(page.getByTestId('dashboard')).toBeVisible();
  expect(await page.evaluate(() => caches.has('test-cache'))).toBe(false);
});

test.skip('nút nổi tải lại cứng: có trên mọi màn hình, gỡ service worker, xoá cache, tải lại trang', async ({ page }) => {
  await page.goto('/?screen=library');
  await expect(page.getByTestId('floating-reload')).toBeVisible();
  await openLesson(page, 'scale-c-major');
  await expect(page.getByTestId('floating-reload')).toBeVisible();
  await page.getByRole('button', { name: 'Về thư viện' }).click();
  await page.getByRole('button', { name: 'Cài đặt' }).click();
  await expect(page.getByTestId('floating-reload')).toBeVisible();
  await page.evaluate(async () => {
    (window as unknown as { __beforeReload: boolean }).__beforeReload = true;
    await caches.open('test-cache');
  });
  await page.getByRole('button', { name: 'Tải lại bản mới nhất' }).click();
  await page.waitForFunction(() => !(window as unknown as { __beforeReload?: boolean }).__beforeReload);
  await expect(page.getByTestId('app-version')).toBeVisible();
  expect(await page.evaluate(() => caches.has('test-cache'))).toBe(false);
});

test.skip('nút nổi tải lại kéo được: kéo không tải lại trang, vị trí được nhớ, đặt lại trong Cài đặt', async ({ page }) => {
  await page.goto('/?screen=library');
  const fab = page.getByTestId('floating-reload');
  await page.evaluate(() => ((window as unknown as { __marker: boolean }).__marker = true));
  const start = (await fab.boundingBox())!;
  await page.mouse.move(start.x + 24, start.y + 24);
  await page.mouse.down();
  await page.mouse.move(start.x + 200, start.y + 324, { steps: 8 });
  await page.mouse.up();
  const moved = (await fab.boundingBox())!;
  expect(moved.x).toBeCloseTo(start.x + 176, -1);
  expect(moved.y).toBeCloseTo(start.y + 300, -1);
  // Kéo xong không phải bấm → trang không tải lại.
  expect(await page.evaluate(() => (window as unknown as { __marker?: boolean }).__marker)).toBe(true);
  // Vị trí giữ nguyên sau khi tải lại trang.
  await page.reload();
  const after = (await fab.boundingBox())!;
  expect(after.x).toBeCloseTo(moved.x, -1);
  expect(after.y).toBeCloseTo(moved.y, -1);
  await page.getByRole('button', { name: 'Cài đặt' }).click();
  await page.getByRole('button', { name: 'Đưa về góc trên trái' }).click();
  const reset = (await fab.boundingBox())!;
  expect(reset.x).toBeCloseTo(start.x, -1);
  expect(reset.y).toBeCloseTo(start.y, -1);
});

test('micro câm khi tắt echoCancellation (lỗi iOS PWA): tự chuyển chế độ dự phòng và nghe được nốt', async ({ page }) => {
  // Mô phỏng iOS: bộ thu thô (echoCancellation: false) trả toàn mẫu 0; có xử lý giọng nói thì có tiếng.
  await page.addInitScript(() => {
    const md = navigator.mediaDevices;
    const real = md.getUserMedia.bind(md);
    const w = window as unknown as { __gumCalls: boolean[] };
    w.__gumCalls = [];
    md.getUserMedia = async (c?: MediaStreamConstraints) => {
      const ec = typeof c?.audio === 'object' && (c.audio as MediaTrackConstraints).echoCancellation === true;
      w.__gumCalls.push(ec);
      if (ec) return real(c);
      const ctx = new AudioContext();
      const gain = ctx.createGain();
      gain.gain.value = 0;
      const dest = ctx.createMediaStreamDestination();
      ctx.createOscillator().connect(gain);
      gain.connect(dest);
      return dest.stream;
    };
  });
  await page.goto('/?screen=library');
  await page.getByRole('button', { name: 'Cài đặt' }).click();
  await page.getByTestId('mic-button').click();
  // Sau ~2.5 s im lặng → tự thử lại ở chế độ dự phòng, không báo lỗi.
  await expect(page.getByTestId('mic-fallback')).toBeVisible({ timeout: 8000 });
  await expect(page.getByRole('alert')).toHaveCount(0);
  await expect(page.getByTestId('floating-mic-note')).toContainText(/[A-G]\d/, { timeout: 10_000 });
  expect(await page.evaluate(() => (window as unknown as { __gumCalls: boolean[] }).__gumCalls)).toEqual([false, true]);

  // Tắt rồi bật lại: dùng ngay chế độ dự phòng, không phải chờ bộ canh.
  await page.getByTestId('mic-button').click();
  await expect(page.getByTestId('mic-button')).toHaveText(/Bật micro/);
  await page.getByTestId('mic-button').click();
  await expect(page.getByTestId('mic-fallback')).toBeVisible();
  expect(await page.evaluate(() => (window as unknown as { __gumCalls: boolean[] }).__gumCalls)).toEqual([false, true, true]);
});

/** Web MIDI giả: một đàn "Test Piano"; `window.__midi.note(m)` gửi Note On, `.unplug()` rút dây. */
async function fakeMidi(page: Page) {
  await page.addInitScript(() => {
    const input = { id: 'p1', name: 'Test Piano', manufacturer: 'Test', state: 'connected', onmidimessage: null as null | ((e: unknown) => void) };
    const access = {
      inputs: new Map([[input.id, input]]),
      outputs: new Map(),
      onstatechange: null as null | ((e: unknown) => void),
    };
    Object.defineProperty(Navigator.prototype, 'requestMIDIAccess', { configurable: true, value: () => Promise.resolve(access) });
    (window as unknown as Record<string, unknown>).__midi = {
      note: (midi: number) => {
        input.onmidimessage?.({ data: new Uint8Array([0x90, midi, 90]), timeStamp: performance.now() });
        input.onmidimessage?.({ data: new Uint8Array([0x80, midi, 0]), timeStamp: performance.now() });
      },
      unplug: () => {
        input.state = 'disconnected';
        access.onstatechange?.({ port: input });
      },
    };
  });
}

const midiNote = (page: Page, midi: number) =>
  page.evaluate((m) => (window as unknown as { __midi: { note(m: number): void } }).__midi.note(m), midi);

test('đàn MIDI: bật trong Cài đặt, thấy tên đàn, nốt từ đàn chuyển nốt trong Wait Mode', async ({ page }) => {
  await fakeMidi(page);
  await page.goto('/?screen=library');
  await page.getByRole('button', { name: 'Cài đặt' }).click();
  await page.getByRole('switch', { name: /Dùng đàn MIDI/ }).click();
  await expect(page.getByTestId('midi-status')).toContainText('Đã kết nối: Test Piano');
  await midiNote(page, 60);
  await expect(page.getByTestId('midi-last-note')).toHaveText('C4');
  // Nút nổi: đổi sang "Đã kết nối MIDI" + phím vừa bấm trên đàn.
  await expect(page.getByTestId('floating-midi-note')).toContainText('Đã kết nối MIDI');
  await expect(page.getByTestId('floating-midi-note')).toContainText('C4');

  await page.getByRole('button', { name: 'Quay lại' }).click();
  await openLesson(page, 'scale-c-major');
  await expect(page.getByTestId('midi-badge')).toHaveText('MIDI: Test Piano');
  await midiNote(page, 60);
  await expect(page.getByTestId('expected-note')).toHaveText('D4');
  // Đang chơi trong bài → nút nổi ẩn.
  await expect(page.getByTestId('floating-midi-note')).toHaveCount(0);
  await page.waitForTimeout(150);
  await midiNote(page, 65);
  await expect(page.getByTestId('status-title')).toHaveText('Sai');
  await expect(page.getByTestId('progress-text')).toHaveText('1/16');

  // Rút dây → nhãn báo chưa thấy đàn; cài đặt được nhớ sau khi tải lại.
  await page.evaluate(() => (window as unknown as { __midi: { unplug(): void } }).__midi.unplug());
  await expect(page.getByTestId('midi-badge')).toHaveText('Chưa thấy đàn MIDI');
  await expect(page.getByTestId('floating-midi-note')).toHaveCount(0);
  await page.reload();
  await page.getByTestId('lesson-scale-c-major').click();
  await expect(page.getByTestId('midi-badge')).toHaveText('MIDI: Test Piano');
});

test('Romance hai tay: hướng dẫn cả hai tay; bàn phím ảo / đàn MIDI chấm cả hai tay, micro chỉ tay phải', async ({ page }) => {
  await fakeMidi(page);
  await openLesson(page, 'song-romance-2-hands');
  // Micro tắt → bàn phím ảo chấm cả hai tay; hướng dẫn tay phải A4 ngón 5, tay trái Rê thứ ngón 5·3·1.
  await expect(page.getByTestId('hands-notice')).toContainText('Bàn phím ảo: chấm cả hai tay');
  await expect(page.getByTestId('expected-note')).toHaveText('A4');
  await expect(page.getByTestId('expected-finger')).toHaveText('ngón 5');
  await expect(page.getByTestId('expected-left')).toHaveText('D3F3A3');
  await expect(page.getByTestId('expected-left-finger')).toHaveText('ngón 5·3·1');
  await page.locator('[data-midi="69"]').click();
  await expect(page.getByTestId('progress-text')).toHaveText('0/92');
  for (const m of [50, 53, 57]) await page.locator(`[data-midi="${m}"]`).click();
  await expect(page.getByTestId('progress-text')).toHaveText('1/92');
  // Bước 2: tay trái giữ hợp âm.
  await expect(page.getByTestId('expected-left')).toHaveText('giữ D3 F3 A3');

  // Bật micro (không có đàn MIDI) → chỉ chấm tay phải.
  await page.getByTestId('mic-button').click();
  await expect(page.getByTestId('hands-notice')).toContainText('chỉ chấm giai điệu tay phải');
  await page.getByTestId('mic-button').click();

  await page.goto('/?screen=library');
  await page.getByRole('button', { name: 'Cài đặt' }).click();
  await page.getByRole('switch', { name: /Dùng đàn MIDI/ }).click();
  await expect(page.getByTestId('midi-status')).toContainText('Đã kết nối: Test Piano');
  await openLesson(page, 'song-romance-2-hands');
  await expect(page.getByTestId('hands-notice')).toContainText('Đàn MIDI: chấm cả hai tay');

  // Nốt đầu: A4 kèm hợp âm Rê thứ (D3 F3 A3) — đúng tay phải chưa đủ để chuyển nốt.
  await midiNote(page, 69);
  await expect(page.getByTestId('hands-guide')).toContainText('Tay phải ✓');
  await expect(page.getByTestId('progress-text')).toHaveText('0/92');
  for (const m of [50, 53, 57]) await midiNote(page, m);
  await expect(page.getByTestId('progress-text')).toHaveText('1/92');
  // Nốt thứ hai không có tay trái: một phím là đủ.
  await page.waitForTimeout(150);
  await midiNote(page, 69);
  await expect(page.getByTestId('progress-text')).toHaveText('2/92');
});

test('bài hai tay thay phiên: có pedal, chọn tay — mỗi tay chỉ chấm nốt của tay đó, micro vẫn chấm được', async ({ page }) => {
  await openLesson(page, 'bh-echo');
  await expect(page.locator('.score-pedal').first()).toBeAttached();
  await expect(page.getByTestId('hands-notice')).toContainText('Hai tay thay phiên');
  await expect(page.getByTestId('progress-text')).toHaveText('0/24');

  // Tay trái: 12 nốt, bắt đầu từ ô 2 (C3 ngón 5); tay phải đánh kèm không tính sai.
  await page.getByTestId('hand-left').click();
  await expect(page.getByTestId('score')).toHaveClass(/score-dim-right/);
  await expect(page.getByTestId('progress-text')).toHaveText('0/12');
  await expect(page.getByTestId('expected-note')).toHaveText('C3');
  await expect(page.getByTestId('expected-finger')).toHaveText('ngón 5');
  await expect(page.locator('.score-note.score-lh.is-current')).toHaveCount(1);
  await page.locator('[data-midi="60"]').click();
  await expect(page.getByTitle('Số lần sai')).toHaveText('✗ 0');
  await page.locator('[data-midi="48"]').click();
  await expect(page.getByTestId('progress-text')).toHaveText('1/12');

  // Bật micro: không có hợp âm nên vẫn đủ 12 nốt.
  await page.getByTestId('mic-button').click();
  await expect(page.getByTestId('hands-notice')).toContainText('Tập tay trái bằng micro');
  await expect(page.getByTestId('hands-notice')).not.toContainText('bỏ qua');
  await expect(page.getByTestId('progress-text')).toHaveText(/\/12$/);
  await page.getByTestId('mic-button').click();

  // Tay phải: 12 nốt, nốt tay trái không tính sai.
  await page.getByTestId('hand-right').click();
  await expect(page.getByTestId('score')).toHaveClass(/score-dim-left/);
  await expect(page.getByTestId('progress-text')).toHaveText('0/12');
  await page.locator('[data-midi="48"]').click();
  await expect(page.getByTitle('Số lần sai')).toHaveText('✗ 0');
  await page.locator('[data-midi="60"]').click();
  await expect(page.getByTestId('progress-text')).toHaveText('1/12');
});

test('Romance hai tay: chọn tay — tập riêng tay trái (hợp âm đủ nốt, micro bỏ hợp âm) và tay phải', async ({ page }) => {
  await openLesson(page, 'song-romance-2-hands');
  await expect(page.getByTestId('hand-both')).toHaveAttribute('aria-checked', 'true');

  // Tay trái: 16 hợp âm đoạn A + 46 nốt rải đoạn B (ô cuối một nốt) = 62 bước; khuông Sol làm mờ.
  await page.getByTestId('hand-left').click();
  await expect(page.getByTestId('hands-notice')).toContainText('Bàn phím ảo: tập tay trái');
  await expect(page.getByTestId('score')).toHaveClass(/score-dim-right/);
  await expect(page.getByTestId('progress-text')).toHaveText('0/62');
  await expect(page.getByTestId('expected-note')).toHaveText('D3F3A3');
  await expect(page.getByTestId('expected-finger')).toHaveText('ngón 5·3·1');
  await expect(page.locator('.score-acc.is-current')).toHaveCount(1);
  // Nốt tay phải đánh kèm bị bỏ qua, không tính sai; hợp âm phải đủ ba nốt.
  await page.locator('[data-midi="69"]').click();
  await expect(page.getByTitle('Số lần sai')).toHaveText('✗ 0');
  for (const m of [57, 50]) await page.locator(`[data-midi="${m}"]`).click();
  await expect(page.getByTestId('progress-text')).toHaveText('0/62');
  await page.locator('[data-midi="53"]').click();
  await expect(page.getByTestId('progress-text')).toHaveText('1/62');

  // Bật micro → micro chỉ nhận một nốt mỗi lúc: bỏ 16 hợp âm, còn 46 nốt rải.
  await page.getByTestId('mic-button').click();
  await expect(page.getByTestId('hands-notice')).toContainText('bỏ qua 16 hợp âm');
  await expect(page.getByTestId('progress-text')).toHaveText(/\/46$/);
  await page.getByTestId('mic-button').click();

  // Tay phải: 92 nốt giai điệu, nốt tay trái không tính sai; lựa chọn được nhớ khi mở lại bài.
  await page.getByTestId('hand-right').click();
  await expect(page.getByTestId('hands-notice')).toContainText('Tập tay phải');
  await expect(page.getByTestId('score')).toHaveClass(/score-dim-left/);
  await expect(page.getByTestId('progress-text')).toHaveText('0/92');
  await page.locator('[data-midi="50"]').click();
  await expect(page.getByTitle('Số lần sai')).toHaveText('✗ 0');
  await page.locator('[data-midi="69"]').click();
  await expect(page.getByTestId('progress-text')).toHaveText('1/92');
  await openLesson(page, 'song-romance-2-hands');
  await expect(page.getByTestId('hand-right')).toHaveAttribute('aria-checked', 'true');
});

test('Für Elise hai tay: có pedal, tay trái nghỉ ở ô chỉ có tay phải, rải hợp âm chấm cả hai tay', async ({ page }) => {
  await openLesson(page, 'song-fur-elise-2-hands');
  await expect(page.locator('.score-pedal').first()).toBeAttached();
  await expect(page.getByTestId('hands-notice')).toContainText('Bàn phím ảo: chấm cả hai tay');
  // Ô lấy đà + ô 1: chỉ tay phải.
  const right = [76, 75, 76, 75, 76, 71, 74, 72];
  for (const [i, m] of right.entries()) {
    await expect(page.getByTestId('expected-left')).toHaveText('nghỉ');
    await page.locator(`[data-midi="${m}"]`).click();
    await expect(page.getByTestId('progress-text')).toHaveText(`${i + 1}/70`);
    await page.waitForTimeout(150);
  }
  // Ô 2: La4 kèm rải La thứ A2 E3 A3 tay trái.
  await expect(page.getByTestId('expected-left')).toHaveText('A2E3A3');
  await page.locator('[data-midi="69"]').click();
  for (const m of [45, 52, 57]) await page.locator(`[data-midi="${m}"]`).click();
  await expect(page.getByTestId('progress-text')).toHaveText('9/70');
});

test('Nghe mẫu ở màn Luyện tập: con trỏ chạy theo tiếng đàn, không chấm nốt lúc đang phát, bấm lại để dừng', async ({ page }) => {
  await openLesson(page, 'song-fur-elise-2-hands');
  const listen = page.getByTestId('listen-sample');
  await expect(listen).toHaveText('Nghe mẫu');
  await listen.click();
  await expect(listen).toHaveText('Dừng');
  await expect(page.getByTestId('status-title')).toHaveText('Đang nghe mẫu');
  // Nhịp 60: sau ~1 giây con trỏ đã qua ô lấy đà (E5 D#5) sang các nốt ô 1.
  await expect(page.getByTestId('expected-note')).not.toHaveText('E5', { timeout: 3000 });
  await page.waitForTimeout(400);
  // Đánh trong lúc phát mẫu → không chấm.
  await page.locator('[data-midi="76"]').click();
  await expect(page.getByTestId('progress-text')).toHaveText('0/70');
  await listen.click();
  await expect(listen).toHaveText('Nghe mẫu');
  await expect(page.getByTestId('expected-note')).toHaveText('E5');
  await page.locator('[data-midi="76"]').click();
  await expect(page.getByTestId('progress-text')).toHaveText('1/70');
});

test('đàn MIDI: trình duyệt không có Web MIDI (như iPad) thì báo rõ', async ({ page }) => {
  await page.addInitScript(() => {
    delete (Navigator.prototype as unknown as Record<string, unknown>).requestMIDIAccess;
  });
  await page.goto('/?screen=library');
  await page.getByRole('button', { name: 'Cài đặt' }).click();
  await expect(page.getByTestId('midi-unsupported')).toContainText('không hỗ trợ MIDI');
  await expect(page.getByRole('switch', { name: /Dùng đàn MIDI/ })).toHaveCount(0);
});

// ── Giáo trình ───────────────────────────────────────────────────────

test('trang chủ là Dashboard giáo trình; Curriculum Browser có 6 cấp, cấp 1 có 20 buổi', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByTestId('dashboard')).toBeVisible();
  await expect(page.getByTestId('current-level')).toHaveText('Cấp 1 — Làm quen Piano');
  await expect(page.getByTestId('level-progress')).toContainText('0/20 buổi');
  await expect(page.getByTestId('next-lesson')).toHaveText('Buổi 1: Khám phá bàn phím');
  await page.getByTestId('open-curriculum').click();
  for (let n = 1; n <= 6; n++) await expect(page.getByTestId(`level-${n}`)).toBeVisible();
  await expect(page.locator('[data-testid^="cur-lesson-"]')).toHaveCount(20);
  await expect(page.getByTestId('cur-lesson-l1-01-keyboard')).toHaveAttribute('data-status', 'available');
  await expect(page.getByTestId('cur-lesson-l1-02-find-c')).toHaveAttribute('data-status', 'suggest-later');
  await page.getByTestId('level-6').click();
  await expect(page.locator('[data-testid^="cur-lesson-"]')).toHaveCount(20);
  await expect(page.getByTestId('coming-soon')).toHaveCount(0);
  // Thư viện bài nằm ngay dưới phần giáo trình của trang chủ; nút "Thư viện" cuộn xuống.
  await page.getByRole('button', { name: 'Về trang chủ' }).click();
  await expect(page.getByTestId('dashboard').getByTestId('library')).toBeAttached();
  // 38 bài hát + 3 bản phối Happy Birthday (Cơ bản / Trung cấp / Nâng cao).
  await expect(page.locator('[data-testid^="lesson-song-"]')).toHaveCount(41);
  // Mép trên thư viện có thể đã lọt vào cuối màn hình (trang chủ ngắn) — so vị trí thay vì "có trong khung nhìn".
  const libraryTop = async () => (await page.getByTestId('library').boundingBox())?.y ?? Infinity;
  expect(await libraryTop()).toBeGreaterThan(400);
  await page.getByTestId('open-library').click();
  await expect.poll(libraryTop).toBeLessThan(100);
});

test('hàng nút đầu trang chủ nằm trên một dòng ở iPad ngang', async ({ page }) => {
  for (const width of [1024, 1180, 1366]) {
    await page.setViewportSize({ width, height: 768 });
    await page.goto('/');
    const header = page.getByTestId('dashboard-header');
    await expect(header).toBeVisible();
    const fit = await header.evaluate((el) => {
      const boxes = Array.from({ length: el.children.length }, (_, i) => el.children[i].getBoundingClientRect());
      const mid = (b: DOMRect) => b.top + b.height / 2;
      return {
        rows: Math.max(...boxes.map(mid)) - Math.min(...boxes.map(mid)),
        overflow: Math.max(...boxes.map((b) => b.right)) - el.getBoundingClientRect().right,
      };
    });
    expect(fit.rows).toBeLessThan(2);
    expect(fit.overflow).toBeLessThanOrEqual(0);
  }
});

test('trang chủ: thẻ Hôm nay có bài kỹ thuật, hàng Nhập môn 5 bước mở thẳng từng màn; trẻ em giữ lối vào Kỹ thuật / Coach', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByTestId('home-stats')).toBeVisible();
  await page.getByTestId('today-technique').click();
  await expect(page.getByTestId('technique-screen')).toHaveAttribute('data-tab', 'today');
  await page.getByRole('button', { name: 'Về trang chủ' }).click();
  for (const [button, screen] of [
    ['open-sound-explore', 'sound-explore'],
    ['open-music-intro', 'music-intro'],
    ['open-note-quiz', 'note-quiz'],
    ['open-technique', 'technique-screen'],
  ] as const) {
    await page.getByTestId(button).click();
    await expect(page.getByTestId(screen)).toBeVisible();
    await page.goto('/');
  }
  // Trẻ em: ô to + hàng nút nhỏ; số liệu ẩn.
  const uiToggle = page.getByTestId('ui-mode-toggle');
  await uiToggle.click();
  await expect(page.getByTestId('dashboard')).toHaveAttribute('data-ui-mode', 'kids');
  await expect(page.getByTestId('home-stats')).toHaveCount(0);
  await expect(page.getByTestId('open-technique')).toBeVisible();
  await page.getByTestId('open-coach').click();
  await expect(page.getByTestId('open-coach')).toHaveCount(0);
});

test('?screen=library mở trang chủ, cuộn sẵn tới thư viện; "Về thư viện" từ bài luyện cũng vậy', async ({ page }) => {
  await page.goto('/?screen=library');
  await expect(page.getByTestId('current-level')).toBeAttached();
  await expect(page.getByTestId('library')).toBeInViewport();
  await page.getByTestId('lesson-scale-c-major').click();
  await page.getByRole('button', { name: 'Về thư viện' }).first().click();
  await expect(page.getByTestId('library')).toBeInViewport();
});

test('tạo hồ sơ người học ngay ở trang chủ và trang giáo trình', async ({ page }) => {
  await page.goto('/');
  await page.getByTestId('create-profile').click();
  await page.getByTestId('profile-name').fill('Bi');
  await page.getByTestId('profile-age').fill('6');
  await page.getByTestId('profile-save').click();
  await expect(page.getByTestId('profile-Bi')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByTestId('dashboard')).toContainText('Chào Bi!');
  await expect(page.getByTestId('dashboard')).toHaveAttribute('data-ui-mode', 'kids');

  await page.getByTestId('open-curriculum').click();
  await expect(page.getByTestId('profile-Bi')).toHaveAttribute('aria-pressed', 'true');
  await page.getByRole('button', { name: 'Thêm người học' }).click();
  await page.getByTestId('profile-name').fill('Lan');
  await page.getByTestId('profile-age').fill('30');
  await page.getByTestId('profile-save').click();
  await expect(page.getByTestId('profile-Lan')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByTestId('cur-lesson-l1-01-keyboard')).toHaveAttribute('data-status', 'available');

  await page.getByRole('button', { name: 'Về trang chủ' }).click();
  await expect(page.getByTestId('dashboard')).toContainText('Chào Lan!');
  await expect(page.getByTestId('dashboard')).toHaveAttribute('data-ui-mode', 'adult');
  await page.getByTestId('profile-Bi').click();
  await expect(page.getByTestId('dashboard')).toHaveAttribute('data-ui-mode', 'kids');
});

test('buổi 1: giới thiệu → luyện tập → kiểm tra 5 lượt → kết quả; tiến độ còn sau khi tải lại, buổi 2 mở ra', async ({ page }) => {
  await page.goto('/');
  await page.getByTestId('continue-learning').click();
  await expect(page.getByTestId('lesson-title')).toHaveText('Khám phá bàn phím');
  await page.getByTestId('start-lesson').click();
  // 3 trang giới thiệu, có bàn phím minh hoạ tô sáng nhóm phím đen.
  await expect(page.locator('[data-testid="illustration-keyboard"] [data-highlighted]').first()).toBeVisible();
  for (let i = 0; i < 3; i++) await page.getByTestId('intro-next').click();

  const press = async (midi: number) => {
    await page.locator(`[data-testid="key-quiz"] [data-midi="${midi}"]`).click();
    await page.waitForTimeout(320); // > minIntervalMs của QuizEngine
  };
  // Khởi động (thử lại tới khi đúng): phím đen, phím trắng, nhóm 2, nhóm 3 — đánh sai một lần ở lượt đầu.
  await expect(page.getByTestId('quiz-prompt')).toHaveText('Bấm một phím đen bất kỳ');
  await press(60);
  await expect(page.getByTestId('feedback')).toContainText('Chưa đúng');
  await expect(page.getByTestId('quiz-prompt')).toHaveText('Bấm một phím đen bất kỳ');
  for (const m of [61, 60, 61, 66]) await press(m);
  await expect(page.getByTestId('exercise-verdict')).toHaveText('Xong bài luyện tập (không tính điểm)');
  await page.getByTestId('exercise-next').click();

  // Kiểm tra: nhóm 2, nhóm 3, nhóm 2, nhóm 3, nhóm 2 — sai 1 lượt vẫn đạt (4/5).
  for (const m of [61, 66, 60, 68, 63]) await press(m);
  await expect(page.getByTestId('exercise-score')).toHaveText('80/100');
  await expect(page.getByTestId('exercise-verdict')).toHaveText('Đạt');
  await page.getByTestId('exercise-next').click();

  await expect(page.getByTestId('lesson-score')).toHaveText('80/100');
  await expect(page.getByTestId('lesson-verdict')).toHaveText('Đạt');
  await expect(page.getByTestId('lesson-mistakes')).toContainText('Bấm một phím trong nhóm 2 phím đen');
  await expect(page.getByTestId('lesson-next')).toBeVisible();

  // Tải lại trang: tiến độ đọc lại từ IndexedDB.
  await page.goto('/');
  await expect(page.getByTestId('level-progress')).toContainText('1/20 buổi');
  await expect(page.getByTestId('next-lesson')).toHaveText('Buổi 2: Tìm nốt Đô');
  await expect(page.getByTestId('achievements').locator('[data-earned="true"]').first()).toContainText('Buổi học đầu tiên');
  await page.getByTestId('open-curriculum').click();
  await expect(page.getByTestId('cur-lesson-l1-01-keyboard')).toHaveAttribute('data-status', 'completed');
  await expect(page.getByTestId('cur-lesson-l1-02-find-c')).toHaveAttribute('data-status', 'available');
});

test('buổi chưa đủ điều kiện vẫn mở được (chỉ gợi ý); Kids Mode đổi lời giới thiệu', async ({ page }) => {
  await page.goto('/');
  // Nút giao diện xoay vòng: Tự động → Trẻ em → Người lớn → Tự động.
  const uiToggle = page.getByTestId('ui-mode-toggle');
  await expect(uiToggle).toHaveText('Tự động');
  await uiToggle.click();
  await expect(uiToggle).toHaveText('Trẻ em');
  await uiToggle.click();
  await expect(uiToggle).toHaveText('Người lớn');
  await expect(page.getByTestId('dashboard')).toHaveAttribute('data-ui-mode', 'adult');
  await uiToggle.click();
  await expect(uiToggle).toHaveText('Tự động');
  await uiToggle.click();
  await expect(page.getByTestId('dashboard')).toHaveAttribute('data-ui-mode', 'kids');
  await page.getByTestId('open-curriculum').click();
  await page.getByTestId('cur-lesson-l1-06-staff').click();
  await expect(page.getByTestId('suggest-before')).toContainText('Buổi 5');
  await page.getByTestId('start-lesson').click();
  await expect(page.getByTestId('lesson-player')).toHaveAttribute('data-ui-mode', 'kids');
  await page.getByTestId('intro-next').click();
  await page.getByTestId('intro-next').click();
  await expect(page.getByTestId('intro-step').getByText('Mi ngồi trên dòng 1, Fa nằm trong khe, Sol ôm dòng 2!')).toBeVisible();
});

test('buổi 3: trắc nghiệm số ngón rồi chơi C–D–E ở Wait Mode bằng bàn phím máy tính', async ({ page }) => {
  await page.goto('/?screen=curriculum');
  await page.getByTestId('cur-lesson-l1-03-fingers').click();
  await page.getByTestId('start-lesson').click();
  await expect(page.getByTestId('hand-figure')).toBeVisible();
  for (let i = 0; i < 3; i++) await page.getByTestId('intro-next').click();
  // Đáp án: 1, 2, 3, 5 → chỉ số 0, 1, 2, 4.
  for (const i of [0, 1, 2, 4]) {
    await page.getByTestId(`choice-${i}`).click();
    await page.waitForTimeout(1000);
  }
  await expect(page.getByTestId('exercise-score')).toHaveText('100/100');
  await page.getByTestId('exercise-next').click();
  await expect(page.getByTestId('play-kind')).toContainText('Chờ nốt');
  await expect(page.getByTestId('expected-note')).toHaveText('C4');
  // C D E E D C: phím a s d d s a.
  for (const k of ['a', 's', 'd', 'd', 's', 'a']) {
    await page.keyboard.press(k);
    await page.waitForTimeout(160);
  }
  await expect(page.getByTestId('exercise-verdict')).toHaveText('Đạt');
  await page.getByTestId('exercise-next').click();
  await expect(page.getByTestId('lesson-verdict')).toHaveText('Đạt');
});

test('tiết tấu: metronome đếm vào rồi chạy, hiện phách, chấm thời điểm gõ phím; luyện tập chỉnh được BPM', async ({ page }) => {
  await page.goto('/?screen=curriculum');
  await page.getByTestId('cur-lesson-l1-11-quarter').click();
  await page.getByTestId('start-lesson').click();
  await page.getByTestId('intro-next').click();
  await expect(page.getByTestId('play-kind')).toContainText('Tiết tấu');
  await page.getByTestId('timed-run').click();
  await expect(page.getByTestId('count-in')).toBeVisible();
  await expect(page.getByTestId('beat-indicator')).toBeVisible({ timeout: 6000 });
  await page.keyboard.press('a');
  await expect(page.getByTestId('timing-label')).toBeVisible();
  await page.getByRole('button', { name: 'Luyện tập', exact: true }).click();
  await page.getByRole('button', { name: 'Theo nhịp' }).click();
  await expect(page.getByTestId('tempo-control')).toContainText('♩ = 60');
  await page.getByRole('button', { name: 'Chậm hơn' }).click();
  await expect(page.getByTestId('tempo-control')).toContainText('♩ = 54');
});

test('cấp 2: có 20 buổi, nhịp 3/4 đếm vào 3 phách', async ({ page }) => {
  await page.goto('/?screen=curriculum');
  await page.getByTestId('level-2').click();
  await expect(page.locator('[data-testid^="cur-lesson-l2-"]')).toHaveCount(20);
  await expect(page.getByTestId('cur-lesson-l2-01-g-position')).toHaveAttribute('data-status', 'suggest-later');
  await page.getByTestId('cur-lesson-l2-12-dotted-half').click();
  await page.getByTestId('start-lesson').click();
  await page.getByTestId('intro-next').click();
  await expect(page.getByTestId('play-kind')).toContainText('Tiết tấu');
  await page.getByTestId('timed-run').click();
  await expect(page.getByTestId('count-in')).toBeVisible();
  await expect(page.getByTestId('beat-indicator').locator('span')).toHaveCount(3, { timeout: 6000 });
});

test('Romance hai tay: khuông nhạc đứng yên theo chiều dọc khi chuyển nốt (không phóng to – thu nhỏ, không nhảy)', async ({ page }) => {
  await openLesson(page, 'song-romance-2-hands');
  const box = () => page.locator('[data-testid="score"] svg').evaluate((el) => {
    const r = el.getBoundingClientRect();
    return `${Math.round(r.top)},${Math.round(r.height)}`;
  });
  const first = await box();
  // Có bước tay trái "giữ" hợp âm, bước không ghi ngón, và nốt sai (ô trạng thái thêm dòng "bạn đánh …").
  for (let i = 0; i < 14; i++) {
    await page.keyboard.press(i % 4 === 0 ? 'z' : 'ArrowRight');
    await page.waitForTimeout(120);
    expect(await box()).toBe(first);
  }
});

/** Vị trí + cỡ khuông nhạc: đổi là khuông nhảy lên xuống / phóng to thu nhỏ. Chờ qua ResizeObserver rồi mới đo. */
async function scoreBox(page: Page) {
  await page.waitForTimeout(120);
  return page.locator('[data-testid="score"] svg').evaluate((el) => {
    const r = el.getBoundingClientRect();
    return `${Math.round(r.top)},${Math.round(r.height)}`;
  });
}

test('đàn MIDI, cửa sổ laptop: đạp / nhả pedal và đánh nốt không làm hàng điều khiển xuống dòng, khuông nhạc đứng yên', async ({ page }) => {
  await page.setViewportSize({ width: 1536, height: 730 });
  await page.addInitScript(() => {
    const input = { id: 'p1', name: 'Test Piano', manufacturer: 'Test', state: 'connected', onmidimessage: null as null | ((e: unknown) => void) };
    const access = { inputs: new Map([[input.id, input]]), outputs: new Map(), onstatechange: null };
    Object.defineProperty(Navigator.prototype, 'requestMIDIAccess', { configurable: true, value: () => Promise.resolve(access) });
    (window as unknown as Record<string, unknown>).__midi = {
      send: (data: number[]) => input.onmidimessage?.({ data: new Uint8Array(data), timeStamp: performance.now() }),
    };
    localStorage.setItem('vietpiano.settings.v1', JSON.stringify({ midiEnabled: true }));
  });
  const send = (d: number[]) => page.evaluate((x) => (window as unknown as { __midi: { send(d: number[]): void } }).__midi.send(x), d);
  await openLesson(page, 'song-romance-2-hands');
  await expect(page.getByTestId('pedal-state')).toHaveText('Pedal: nhả');
  const first = await scoreBox(page);
  // Nút nổi "Đã kết nối MIDI" nằm trong khung khuông nhạc, không rơi xuống che nút micro.
  const floating = (await page.getByTestId('floating-mic').boundingBox())!;
  const frame = (await page.getByTestId('score').boundingBox())!;
  expect(floating.y).toBeGreaterThanOrEqual(frame.y);
  expect(floating.y + floating.height).toBeLessThanOrEqual(frame.y + frame.height);
  // Vừa một dòng: khung nhạc không bị mất chỗ cho hàng điều khiển.
  const rowTops = () =>
    page.getByTestId('status').evaluate((el) => new Set(Array.from(el.closest('section')!.children).filter((c) => c.getBoundingClientRect().height > 0).map((c) => {
      const r = c.getBoundingClientRect();
      return Math.round(r.top + r.height / 2);
    })).size);
  expect(await rowTops()).toBe(1);
  for (const value of [127, 0, 127]) {
    await send([0xb0, 64, value]);
    expect(await scoreBox(page)).toBe(first);
  }
  await expect(page.getByTestId('pedal-state')).toHaveText('Pedal: đạp');
  // Đi qua đoạn có Bb (ô tay phải rộng hơn), kèm một nốt sai.
  for (let i = 0; i < 20; i++) {
    await page.keyboard.press(i % 6 === 0 ? 'z' : 'ArrowRight');
    expect(await scoreBox(page)).toBe(first);
  }
  expect(await rowTops()).toBe(1);
});

test('tay trái rộng hẹp theo từng nốt (Alberti, hợp âm, giữ): khuông nhạc đứng yên ở mọi tay', async ({ page }) => {
  await page.setViewportSize({ width: 1536, height: 800 });
  await page.goto('/?screen=song-library');
  await page.getByTestId('lesson-rep-sonata-k545').click();
  await expect(page.locator('[data-testid="score"] svg .score-note').first()).toBeVisible();
  const first = await scoreBox(page);
  for (let i = 0; i < 24; i++) {
    await page.keyboard.press('ArrowRight');
    expect(await scoreBox(page)).toBe(first);
  }
  // Bản chừa chỗ vô hình không được trùng test id với bản thật.
  await expect(page.getByTestId('hands-guide')).toHaveCount(1);
  await expect(page.getByTestId('expected-note')).toHaveCount(1);
});

test('link "?screen=practice&lesson=…" mở thẳng màn Luyện tập bài đó; mã bài sai → báo không tìm thấy', async ({ page }) => {
  await page.goto('/?screen=practice&lesson=song-canon-in-d-intermediate');
  await expect(page.getByText('Canon in D (trung cấp)').first()).toBeVisible();
  await expect(page.getByTestId('expected-note')).toHaveCount(1);
  await page.goto('/?screen=practice&lesson=khong-co-bai-nay');
  await expect(page.getByText('Không tìm thấy bài học.')).toBeVisible();
});
