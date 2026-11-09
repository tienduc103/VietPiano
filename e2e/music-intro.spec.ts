import { expect, test, type Page } from '@playwright/test';

const tab = (page: Page, id: string) => page.getByTestId(`tool-tab-${id}`).click();
async function openTool(page: Page, id?: string) {
  await page.goto('/?screen=note-tool');
  await expect(page.getByTestId('note-tool')).toBeVisible();
  if (id) await tab(page, id);
}
const key = (page: Page, midi: number) => page.locator(`[data-testid="tool-keyboard"] [data-midi="${midi}"]`).first();

test('Công cụ: bốn mũi tên đổi khuông, phím, thông tin; phím thật; đổi khoá; bán âm', async ({ page }) => {
  await openTool(page);
  await expect(page.getByTestId('info-name')).toHaveText('Đô 4 (C4)');
  await expect(page.getByTestId('info-midi')).toHaveText('60');
  await expect(page.getByTestId('info-place')).toHaveText('Dòng kẻ phụ 1 dưới khuông');
  await expect(page.locator('[data-testid="note-staff"] svg .vf-stavenote')).toHaveCount(1);
  await expect(key(page, 60)).toHaveAttribute('data-expected', 'true');

  // Nút cảm ứng ↑.
  await page.getByTestId('arrow-up').click();
  await expect(page.getByTestId('info-name')).toHaveText('Rê 4 (D4)');
  await expect(key(page, 60)).not.toHaveAttribute('data-expected', 'true');
  await expect(key(page, 62)).toHaveAttribute('data-expected', 'true');

  // Phím thật.
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('ArrowDown');
  await expect(page.getByTestId('info-name')).toHaveText('Si 3 (B3)');
  await page.keyboard.press('ArrowUp');

  // ←→ đổi trường độ, giữ cao độ.
  await page.keyboard.press('ArrowRight');
  await expect(page.getByTestId('info-duration')).toHaveText('Nốt trắng');
  await expect(page.getByTestId('info-beats')).toHaveText('2 phách');
  await expect(page.getByTestId('info-seconds')).toHaveText('2 giây');
  await expect(page.getByTestId('info-midi')).toHaveText('60');
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('ArrowRight');
  await expect(page.getByTestId('info-duration')).toHaveText('Nốt tròn');

  // Đổi khoá: cùng MIDI, khác vị trí.
  await page.getByRole('button', { name: 'Khoá Fa' }).click();
  await expect(page.getByTestId('info-midi')).toHaveText('60');
  await expect(page.getByTestId('info-place')).toHaveText('Dòng kẻ phụ 1 trên khuông');

  // Bàn phím ảo đổi cao độ, giữ trường độ.
  await key(page, 64).click();
  await expect(page.getByTestId('info-name')).toHaveText('Mi 4 (E4)');
  await expect(page.getByTestId('info-duration')).toHaveText('Nốt tròn');

  await page.getByTestId('reset-note').click();
  await expect(page.getByTestId('info-name')).toHaveText('Đô 4 (C4)');

  // Bán âm: dấu thăng.
  await page.getByTestId('toggle-semitone').click();
  await page.keyboard.press('ArrowUp');
  await expect(page.getByTestId('info-name')).toHaveText('Đô♯ 4 (C♯4)');
});

test('Phím mũi tên không xung đột: hộp thoại đang mở và ô nhập giữ hành vi mặc định', async ({ page }) => {
  await openTool(page);
  await page.getByTestId('tool-prefs-open').click();
  await page.keyboard.press('ArrowUp');
  await page.getByTestId('tool-prefs-close').click();
  await expect(page.getByTestId('info-name')).toHaveText('Đô 4 (C4)');

  await tab(page, 'melody');
  await page.getByTestId('melody-name').focus();
  await page.keyboard.press('ArrowUp');
  await page.getByTestId('melody-name').blur();
  await expect(page.getByTestId('info-name')).toHaveText('Đô 4 (C4)');
});

test('So sánh: chỉnh độc lập A/B, kết luận, luyện tập', async ({ page }) => {
  await openTool(page, 'compare');
  await expect(page.locator('[data-testid="note-staff"] svg .vf-stavenote')).toHaveCount(2);
  await page.getByRole('button', { name: 'Nốt B', exact: true }).click();
  await page.keyboard.press('ArrowUp'); // B: Sol → La
  await page.getByRole('button', { name: 'Nốt A', exact: true }).click();
  await expect(key(page, 60)).toHaveAttribute('data-expected', 'true');
  await expect(key(page, 69)).toHaveAttribute('data-highlighted', 'true');
  await page.getByTestId('compare-go').click();
  await expect(page.getByTestId('compare-verdict')).toContainText('B cao hơn A.');
  await expect(page.getByTestId('compare-verdict')).toContainText('A = 1 phách, B = 2 phách. B dài gấp đôi A.');
  for (const id of ['listen-a', 'listen-b', 'listen-ab', 'listen-together']) await page.getByTestId(id).click();

  await page.getByTestId('compare-practice').click();
  await expect(page.getByTestId('compare-prompt')).not.toBeEmpty();
});

test('Tạo giai điệu: thêm, nối qua vạch nhịp, chỉnh, hoàn tác, lưu rồi mở lại sau khi tải lại, chơi lại', async ({ page }) => {
  await openTool(page, 'melody');
  const notes = page.locator('[data-testid="melody-staff"] svg .score-note');
  const add = () => page.getByTestId('melody-add').click();

  await page.keyboard.press('ArrowRight'); // nốt trắng
  await add(); // C4 trắng
  await page.keyboard.press('ArrowLeft');
  await page.keyboard.press('ArrowUp');
  await add(); // D4 đen
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('ArrowUp');
  await add(); // E4 trắng: vượt vạch nhịp → 2 đoạn + dấu nối
  await expect(page.locator('[data-item="2"]')).toHaveCount(2);
  await expect(page.locator('[data-testid="melody-staff"] svg .vf-stavetie')).toHaveCount(1);

  // Chọn nốt thứ 2 bằng chạm rồi đổi.
  const box = await notes.nth(1).boundingBox();
  await page.mouse.click(box!.x + box!.width / 2, box!.y + box!.height / 2);
  await expect(page.locator('[data-item="1"]').first()).toHaveClass(/is-current/);
  await page.keyboard.press('ArrowUp');
  await expect(page.getByTestId('info-name')).toHaveText('Mi 4 (E4)');
  await page.getByTestId('melody-undo').click();
  await expect(page.getByTestId('info-name')).toHaveText('Rê 4 (D4)');
  await page.getByTestId('melody-redo').click();
  await page.getByTestId('melody-undo').click();
  await page.getByTestId('melody-deselect').click();

  await page.getByTestId('melody-rest').click();
  await page.getByTestId('melody-play').click();
  await expect(page.getByTestId('melody-pause')).toBeVisible();
  await page.getByTestId('melody-pause').click();
  await page.getByTestId('melody-resume').click();
  await page.getByTestId('melody-stop').click();
  await expect(page.getByTestId('melody-play')).toBeVisible();

  await page.getByTestId('melody-name').fill('Bài của bé');
  await page.getByTestId('melody-save').click();
  await expect(page.getByTestId('melody-message')).toContainText('Bài của bé');

  await page.reload();
  await tab(page, 'melody');
  await expect(page.getByTestId('melody-saved-row')).toHaveCount(1);
  await page.getByTestId('melody-new').click();
  await page.getByTestId('melody-open').click();
  await expect(page.getByTestId('melody-name')).toHaveValue('Bài của bé');
  await expect(page.locator('[data-item="2"]')).toHaveCount(2);
  await page.getByTestId('melody-saved-dup').first().click();
  await expect(page.getByTestId('melody-saved-row')).toHaveCount(2);

  // Chơi lại bằng đàn: theo nốt mục tiêu, sai không đổi đáp án.
  await page.getByTestId('melody-replay').click();
  await expect(page.getByTestId('replay-progress')).toHaveText('Nốt 1/3');
  await key(page, 72).click();
  await expect(page.getByTestId('replay-progress')).toHaveText('Nốt 1/3');
  await page.waitForTimeout(150);
  for (const m of [60, 62, 64]) {
    await key(page, m).click();
    await page.waitForTimeout(160);
  }
  await expect(page.getByTestId('replay-summary')).toContainText('Trường độ');
});

test('Luyện nghe: phải nghe trước, không lộ đáp án, chấm và lưu số liệu', async ({ page }) => {
  await openTool(page, 'ear');
  await expect(page.getByTestId('ear-check')).toBeDisabled();
  await expect(page.getByTestId('ear-answer')).toHaveCount(0);
  await page.getByTestId('ear-listen').click();
  await expect(page.getByTestId('ear-check')).toBeEnabled();
  for (let i = 0; i < 3; i++) {
    await page.getByTestId('ear-check').click();
    if (await page.getByTestId('ear-next').isVisible()) break;
    await page.getByTestId('arrow-up').click();
  }
  await expect(page.getByTestId('ear-next')).toBeVisible();
  await expect(page.getByTestId('ear-result')).toContainText('Cao độ');
  await expect(page.getByTestId('ear-stats')).toContainText('/1');
});

test('Thử thách: thao tác đúng được sao; sai có gợi ý', async ({ page }) => {
  await openTool(page, 'challenge');
  await expect(page.getByTestId('challenge-prompt')).toHaveText('Đưa nốt lên cao hai bậc.');
  await expect(page.getByTestId('challenge-goal')).toHaveText('Lý thuyết');
  await page.getByTestId('challenge-check').click();
  await expect(page.getByTestId('challenge-hint-text')).not.toBeEmpty();
  await page.keyboard.press('ArrowUp');
  await page.keyboard.press('ArrowUp');
  await page.getByTestId('challenge-check').click();
  await expect(page.getByTestId('challenge-done')).toContainText('★');
  await page.getByTestId('challenge-next').click();
  await expect(page.getByTestId('challenge-prompt')).toHaveText('Đưa nốt xuống thấp ba bậc.');
});

const next = (page: Page) => page.getByTestId('intro-next').click();

test('Chương 0 nằm đầu "Làm quen từng nốt"; bài 0.1 từ đầu tới cuối; tiếp tục từ bước đang học', async ({ page }) => {
  await page.goto('/?screen=supplement');
  await expect(page.getByTestId('chapter-zero')).toBeVisible();
  await expect(page.locator('[data-testid^="intro-card-"]')).toHaveCount(7);
  await expect(page.locator('[data-testid^="supplement-lesson-"]')).toHaveCount(7);
  await page.getByTestId('intro-card-intro-1').click();

  await expect(page.getByTestId('intro-step-title')).toHaveText('Phím trắng và phím đen');
  await next(page);
  await next(page);
  // Tự nhấn 5 phím.
  await expect(page.getByTestId('intro-next')).toBeDisabled();
  for (const m of [60, 62, 64, 65, 67]) await key(page, m).click();
  await expect(page.getByTestId('step-done')).toBeVisible();
  await next(page);
  await next(page);

  // Tìm đủ 3 nốt Đô; bấm sai có gợi ý.
  await key(page, 62).click();
  await expect(page.getByTestId('intro-hint')).toBeVisible();
  for (const m of [48, 60, 72]) await key(page, m).click();
  await expect(page.getByTestId('found-count')).toHaveText('Đã tìm 3/3');
  await next(page);

  // Rời bài giữa chừng → mở lại đúng bước.
  await page.getByTestId('intro-exit').click();
  await page.getByTestId('intro-card-intro-1').click();
  await expect(page.getByTestId('intro-step-title')).toHaveText('Âm nào cao nhất?');
  await page.getByTestId('intro-choice-0').click();
  await expect(page.getByTestId('intro-hint')).toBeVisible();
  await page.getByTestId('intro-choice-1').click();
  await next(page);
  for (const m of [60, 64, 67]) {
    await key(page, m).click();
    await page.waitForTimeout(150);
  }
  await next(page);
  await expect(page.getByTestId('intro-result')).toBeVisible();
  await page.getByTestId('intro-result-back').click();
  // Rời giữa bài rồi tiếp tục: phần đã làm vẫn được tính.
  await expect(page.getByTestId('intro-card-intro-1')).toHaveAttribute('data-status', 'Đã xong');
  await expect(page.getByTestId('skill-keys')).not.toContainText('Chưa làm');
  await expect(page.getByTestId('skill-clef')).toContainText('Chưa làm');
});

test('Bài 0.2: hiện dòng kẻ, chạm dòng/khe, đưa nốt vào vị trí', async ({ page }) => {
  await page.goto('/?screen=music-intro');
  await page.getByTestId('intro-card-intro-2').click();
  for (let i = 0; i < 5; i++) await page.getByTestId('reveal-next').click();
  await expect(page.locator('[data-testid="staff-reveal"] [data-line]')).toHaveCount(5);
  await next(page);
  for (const zone of [0, 4, 1, 7]) await page.locator(`[data-testid="tap-area"] [data-zone="${zone}"]`).click();
  await expect(page.getByTestId('step-done')).toBeVisible();
  await next(page);
  await next(page);
  await next(page);
  for (const step of [2, 5, 8]) {
    await expect(page.getByTestId('drag-area')).toHaveAttribute('data-pos', '-1');
    for (let k = -1; k < step; k++) await page.keyboard.press('ArrowUp');
    await expect(page.getByTestId('drag-area')).toHaveAttribute('data-pos', String(step));
    await page.getByTestId('drag-check').click();
  }
  await expect(page.getByTestId('step-done')).toBeVisible();
});

test('Bài 0.3 dùng công cụ thật; bài 0.5 đổi khoá', async ({ page }) => {
  await page.goto('/?screen=music-intro');
  await page.getByTestId('intro-card-intro-3').click();
  await next(page);
  for (const k of ['ArrowUp', 'ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown']) await page.keyboard.press(k);
  await expect(page.getByTestId('step-done')).toBeVisible();
  await page.getByTestId('intro-exit').click();

  await page.getByTestId('intro-card-intro-5').click();
  await next(page);
  await next(page);
  await expect(page.getByTestId('clef-compare')).toHaveAttribute('data-clef', 'treble');
  await page.getByRole('button', { name: 'Khoá Fa' }).click();
  await expect(page.getByTestId('clef-compare')).toHaveAttribute('data-clef', 'bass');
  await expect(page.getByTestId('step-done')).toBeVisible();
});

test('Kiểm tra đầu vào: chưa đạt chỉ gợi ý, không ghi đè tiến độ bài', async ({ page }) => {
  await page.goto('/?screen=music-intro');
  await page.getByTestId('open-placement').click();
  for (let i = 0; i < 9; i++) await page.getByTestId('intro-skip').click();
  await expect(page.getByTestId('intro-score')).toHaveText('0%');
  await page.getByTestId('intro-result-back').click();
  await expect(page.getByTestId('placement-status')).toContainText('chưa đạt');
  await expect(page.getByTestId('intro-card-intro-7')).toHaveAttribute('data-status', 'Chưa học');
});

test('Giao diện iPad: nút mũi tên đủ lớn, trang không tràn ngang', async ({ page }) => {
  await openTool(page);
  for (const a of ['up', 'down', 'left', 'right']) {
    const b = await page.getByTestId(`arrow-${a}`).boundingBox();
    expect(b!.width).toBeGreaterThanOrEqual(48);
    expect(b!.height).toBeGreaterThanOrEqual(48);
  }
  const overflow = await page.getByTestId('note-tool').evaluate((el) => el.scrollWidth - el.clientWidth);
  expect(overflow).toBeLessThanOrEqual(0);
});

async function fakeMidi(page: Page) {
  await page.addInitScript(() => {
    const input = { id: 'p', name: 'Digital Piano', manufacturer: 'Yamaha', state: 'connected', onmidimessage: null as null | ((e: unknown) => void) };
    const access = { inputs: new Map([[input.id, input]]), outputs: new Map(), onstatechange: null };
    Object.defineProperty(Navigator.prototype, 'requestMIDIAccess', { configurable: true, value: () => Promise.resolve(access) });
    (window as unknown as Record<string, unknown>).__send = (data: number[]) => input.onmidimessage?.({ data: new Uint8Array(data), timeStamp: performance.now() });
    localStorage.setItem('vietpiano.settings.v1', JSON.stringify({ ...JSON.parse(localStorage.getItem('vietpiano.settings.v1') ?? '{}'), midiEnabled: true }));
  });
}
const send = (page: Page, data: number[]) => page.evaluate((d) => (window as unknown as { __send(x: number[]): void }).__send(d), data);

test('Đàn MIDI: Note On đổi nốt đang chọn, Note Off nhả đúng; chơi lại chấm theo nốt mục tiêu', async ({ page }) => {
  await fakeMidi(page);
  await openTool(page);
  await expect(page.getByTestId('midi-badge')).toContainText('MIDI:');
  await page.keyboard.press('ArrowRight'); // nốt trắng
  await send(page, [0x90, 67, 100]);
  await expect(page.getByTestId('info-name')).toHaveText('Sol 4 (G4)');
  await expect(page.getByTestId('info-duration')).toHaveText('Nốt trắng');
  await send(page, [0x90, 64, 100]);
  await expect(page.getByTestId('info-name')).toHaveText('Mi 4 (E4)');
  await expect(key(page, 67)).toHaveAttribute('data-highlighted', 'true');
  await send(page, [0x80, 67, 0]);
  await send(page, [0x80, 64, 0]);
  await expect(key(page, 67)).not.toHaveAttribute('data-highlighted', 'true');

  await tab(page, 'melody');
  await page.getByTestId('melody-add').click();
  await page.getByTestId('melody-replay').click();
  await expect(page.getByTestId('replay-progress')).toHaveText('Nốt 1/1');
  await send(page, [0x90, 72, 100]);
  await send(page, [0x80, 72, 0]);
  await expect(page.getByTestId('replay-summary')).toHaveCount(0);
  await page.waitForTimeout(150);
  await send(page, [0x90, 60, 100]);
  await page.waitForTimeout(900);
  await send(page, [0x80, 60, 0]);
  await expect(page.getByTestId('replay-summary')).toContainText('đạt 1/1');
});
