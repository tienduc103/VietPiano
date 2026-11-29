import { expect, test, type Page } from '@playwright/test';

/**
 * "Cầu vồng hai bàn tay" — logic chạy bằng bàn phím ảo / Web MIDI GIẢ. Đây không phải bằng chứng đàn thật hay micro
 * thật hoạt động chính xác (checklist thử thật ở docs/rainbow-hands.md).
 */
test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem(
      'vietpiano.profiles.v1',
      JSON.stringify({
        profiles: [{ id: 'rb-kid', name: 'Bé Cầu Vồng', age: 6, avatar: '🐻', experience: 'new', goals: ['fun'], dailyMinutes: 10, createdAt: 1 }],
        activeId: 'rb-kid',
      }),
    );
  });
});

const game = (page: Page) => page.getByTestId('rainbow-hands');
const keySel = (midi: number | string) => `[data-testid="rainbow-keyboard"] button[data-midi="${midi}"]`;

/** Bấm các phím trong cùng một tích tắc (hai tay cùng lúc), rồi thả. */
async function pressTogether(page: Page, midis: (string | number)[]) {
  await page.evaluate(
    ({ ms, sel }) => {
      const q = (m: string | number) => document.querySelector(sel.replace('MIDI', String(m)))!;
      for (const m of ms) q(m).dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
      for (const m of ms) q(m).dispatchEvent(new PointerEvent('pointerup', { bubbles: true }));
    },
    { ms: midis, sel: keySel('MIDI') },
  );
}

/** Chơi đúng các nốt đang chờ tới hết vòng hiện tại. */
async function playRound(page: Page, steps: number) {
  for (let i = 0; i < steps; i++) {
    const step = Number(await game(page).getAttribute('data-step'));
    const expected = (await game(page).getAttribute('data-expected'))!.split(',').filter(Boolean);
    expect(expected.length).toBeGreaterThan(0);
    await pressTogether(page, expected);
    if (i < steps - 1) await expect(game(page)).toHaveAttribute('data-step', String(step + 1));
    await page.waitForTimeout(150); // quá khoảng chống nhảy nốt 120 ms
  }
}

test('mở từ mục Trò chơi; hai tay cùng bước: một tay không qua bước, đủ hai tay mới đi; xong 1 vòng → nhiệm vụ hoàn thành + sticker', async ({ page }) => {
  await page.goto('/?screen=games');
  await page.getByTestId('open-rainbow-hands').click();
  await expect(game(page)).toHaveAttribute('data-status', 'ready');
  await expect(page.getByTestId('rainbow-placement')).toContainText('Đô giữa');

  // Phần phụ huynh: 1 vòng (đổi số vòng → ván mới).
  await page.getByTestId('rainbow-open-settings').click();
  await page.getByRole('dialog').getByRole('button', { name: '1 vòng' }).click();
  await page.getByTestId('rainbow-close-modal').click();
  await expect(page.getByTestId('rainbow-round-counter')).toHaveText('Vòng 1/1');

  await page.getByTestId('rainbow-start').click();
  await expect(game(page)).toHaveAttribute('data-status', 'playing');
  await expect(game(page)).toHaveAttribute('data-expected', '48,60');
  await expect(page.getByTestId('rainbow-card-left')).toContainText('ngón 5');
  await expect(page.getByTestId('rainbow-card-right')).toContainText('ngón 1');
  // Mặc định hiện HÌNH nốt (khuông nhỏ) thay chữ Đô Rê Mi: Đô3 khoá Fa (tay trái), Đô4 khoá Sol (tay phải).
  await expect(page.getByTestId('rainbow-note-card-left')).toHaveAttribute('data-midi', '48');
  await expect(page.getByTestId('rainbow-note-card-right')).toHaveAttribute('data-midi', '60');
  await expect(page.getByTestId('rainbow-note-card-right').locator('svg')).toBeVisible();
  await expect(page.getByTestId('rainbow-card-right')).not.toContainText('Đô');

  // Chỉ tay phải → chưa qua bước, nhân vật tay phải sẵn sàng.
  await pressTogether(page, [60]);
  await expect(page.getByTestId('rainbow-char-right')).toHaveAttribute('data-ready', 'true');
  await expect(game(page)).toHaveAttribute('data-step', '0');
  await expect(page.getByTestId('rainbow-feedback')).toContainText('Còn tay trái');
  // Tay trái bấm sai → lời nhắc riêng tay trái, vẫn bước 0.
  await pressTogether(page, [53]);
  await expect(page.getByTestId('rainbow-feedback')).toContainText('Tay trái: thử phím đang sáng');
  await expect(game(page)).toHaveAttribute('data-step', '0');
  await pressTogether(page, [48]);
  await expect(game(page)).toHaveAttribute('data-step', '1');
  await page.waitForTimeout(150);

  await playRound(page, 14);
  await expect(page.getByTestId('rainbow-result')).toBeVisible();
  await expect(page.getByTestId('rainbow-stat-complete')).toContainText('1/1');
  await expect(page.getByTestId('rainbow-stat-acc-right')).toContainText('100%');
  await expect(page.getByTestId('rainbow-stat-acc-left')).toContainText('94%'); // 15 đúng / 16 lần đánh
  await expect(page.getByTestId('rainbow-feedback-text')).toContainText('Con hoàn thành một vòng.');
  await expect(page.getByTestId('rainbow-stickers-earned')).toContainText('Cầu vồng rực rỡ');
  // Điểm dừng rõ ràng: không tự chạy tiếp.
  await page.waitForTimeout(400);
  await expect(game(page)).toHaveAttribute('data-status', 'done');

  // Chơi thêm cần bấm.
  await page.getByTestId('rainbow-more').click();
  await expect(game(page)).toHaveAttribute('data-status', 'playing');
  await expect(game(page)).toHaveAttribute('data-round', '2');

  // Dữ liệu lưu theo hồ sơ.
  await page.getByTestId('rainbow-pause').click();
  await expect(page.getByTestId('rainbow-paused')).toBeVisible();
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('vietpiano.rainbow-hands.v1') ?? '{}'));
  expect(saved['rb-kid'].progress.animalsHome).toBe(1);
  expect(saved['rb-kid'].progress.stickers.length).toBeGreaterThan(0);
});

test('tập từng tay trái, chỉ đi lên: 8 nốt từ Đô3; giữ phím không thêm bước', async ({ page }) => {
  await page.goto('/?screen=rainbow-hands');
  await page.getByTestId('rainbow-open-settings').click();
  const dlg = page.getByRole('dialog');
  await dlg.getByRole('button', { name: 'Tập từng tay' }).click();
  await dlg.getByRole('button', { name: '🐻 Tay trái' }).click();
  await dlg.getByRole('button', { name: '⬆ Đi lên' }).click();
  await dlg.getByRole('button', { name: '1 vòng' }).click();
  await page.getByTestId('rainbow-close-modal').click();
  await page.getByTestId('rainbow-start').click();
  await expect(game(page)).toHaveAttribute('data-expected', '48');

  // Giữ Đô3 (không thả) rồi bấm lại cùng phím: chỉ tính một bước.
  await page.locator(keySel(48)).dispatchEvent('pointerdown');
  await expect(game(page)).toHaveAttribute('data-step', '1');
  await page.waitForTimeout(150);
  await page.locator(keySel(48)).dispatchEvent('pointerdown');
  await page.waitForTimeout(150);
  await expect(game(page)).toHaveAttribute('data-step', '1');
  await page.locator(keySel(48)).dispatchEvent('pointerup');
  await expect(game(page)).toHaveAttribute('data-expected', '50');
  for (const m of [50, 52, 53, 55, 57, 59]) {
    await pressTogether(page, [m]);
    await page.waitForTimeout(150);
  }
  await pressTogether(page, [60]);
  await expect(page.getByTestId('rainbow-result')).toBeVisible();
  await expect(page.getByTestId('rainbow-stat-complete')).toContainText('1/1');
});

test('giữ nhịp: có đếm vào, nhịp tiếp tục chạy khi bé không bấm → nốt thiếu được ghi', async ({ page }) => {
  await page.goto('/?screen=rainbow-hands');
  await page.getByTestId('rainbow-open-settings').click();
  const dlg = page.getByRole('dialog');
  await dlg.getByRole('button', { name: 'Giữ nhịp' }).click();
  await dlg.getByRole('button', { name: 'Tay phải', exact: true }).click();
  await dlg.getByRole('button', { name: '♩=96' }).click();
  await dlg.getByRole('button', { name: '1 vòng' }).click();
  await page.getByTestId('rainbow-close-modal').click();
  await page.getByTestId('rainbow-start').click();
  await expect(page.getByTestId('rainbow-countdown')).toBeVisible();
  await expect(game(page)).toHaveAttribute('data-status', 'playing', { timeout: 4000 });
  // Không bấm gì: đồng hồ không chờ, bước vẫn tiến.
  await expect(game(page)).not.toHaveAttribute('data-step', '0', { timeout: 3000 });
  await expect(page.getByTestId('rainbow-result')).toBeVisible({ timeout: 15000 });
  await expect(page.getByTestId('rainbow-stat-complete')).toContainText('0/1');
});

test('đàn MIDI rút dây giữa chừng → tạm dừng "Mất kết nối", không tính lỗi; cắm lại tiếp tục đúng bước', async ({ page }) => {
  await page.addInitScript(() => {
    const input = { id: 'p', name: 'Digital Piano', manufacturer: 'Yamaha Corporation', state: 'connected', onmidimessage: null as null | ((e: unknown) => void) };
    const access = { inputs: new Map([[input.id, input]]), outputs: new Map(), onstatechange: null as null | ((e: unknown) => void) };
    Object.defineProperty(Navigator.prototype, 'requestMIDIAccess', { configurable: true, value: () => Promise.resolve(access) });
    (window as unknown as Record<string, unknown>).__midi = {
      send: (data: number[]) => input.onmidimessage?.({ data: new Uint8Array(data), timeStamp: performance.now() }),
      plug: (on: boolean) => {
        input.state = on ? 'connected' : 'disconnected';
        access.onstatechange?.({ port: input });
      },
    };
    const key = 'vietpiano.settings.v1';
    const s = JSON.parse(localStorage.getItem(key) ?? '{}') as Record<string, unknown>;
    localStorage.setItem(key, JSON.stringify({ ...s, midiEnabled: true }));
  });
  type W = { __midi: { send(d: number[]): void; plug(on: boolean): void } };
  const tapMidi = (n: number) =>
    page.evaluate((note) => {
      const m = (window as unknown as W).__midi;
      m.send([0x90, note, 80]);
      m.send([0x80, note, 0]);
    }, n);

  await page.goto('/?screen=rainbow-hands');
  await page.getByTestId('rainbow-start').click();
  await expect(game(page)).toHaveAttribute('data-status', 'playing');
  await tapMidi(48);
  await tapMidi(60);
  await expect(game(page)).toHaveAttribute('data-step', '1');
  await page.waitForTimeout(150);
  await tapMidi(50); // tay trái xong phần bước 1

  await page.evaluate(() => (window as unknown as W).__midi.plug(false));
  await expect(game(page)).toHaveAttribute('data-pause', 'input-lost');
  await expect(page.getByTestId('rainbow-paused')).toContainText('không phải lỗi của bé');
  await page.evaluate(() => (window as unknown as W).__midi.plug(true));
  await page.getByTestId('rainbow-resume').click();
  await expect(game(page)).toHaveAttribute('data-status', 'playing');
  // Phần đánh dở bị bỏ: vẫn chờ cả hai nốt của bước 1.
  await expect(game(page)).toHaveAttribute('data-expected', '50,62');

  // Có đàn MIDI → bàn phím ảo ẩn theo mặc định; bật "Hiện bàn phím ảo" ở Phần phụ huynh → hiện, không mở ván mới.
  await expect(page.getByTestId('rainbow-keyboard')).toHaveCount(0);
  await page.getByTestId('rainbow-open-settings').click();
  await page.getByRole('switch', { name: 'Hiện bàn phím ảo' }).click();
  await page.getByTestId('rainbow-close-modal').click();
  await expect(page.getByTestId('rainbow-keyboard')).toBeVisible();
  await expect(game(page)).toHaveAttribute('data-expected', '50,62');
});

test('hai tay ngược chiều: tay trái tự lùi xuống Đô2–Đô3 như bài mẫu, tay trái đi xuống khi tay phải đi lên; đủ vòng → tổng kết', async ({ page }) => {
  await page.goto('/?screen=rainbow-hands');
  await page.getByTestId('rainbow-open-settings').click();
  const dlg = page.getByRole('dialog');
  await dlg.getByRole('button', { name: 'Hai tay ngược chiều' }).click();
  await dlg.getByRole('button', { name: '1 vòng' }).click();
  await expect(page.getByTestId('rainbow-contrary-shift')).toContainText('Đô2–Đô3');
  await expect(dlg).toContainText('tech-l3-scale-c-contrary');
  await page.getByTestId('rainbow-close-modal').click();
  await expect(page.getByTestId('rainbow-placement')).toContainText('Tay trái: đặt ngón 1 (ngón cái) lên Đô3');
  await page.getByTestId('rainbow-start').click();
  await expect(game(page)).toHaveAttribute('data-mode', 'contrary');
  await expect(game(page)).toHaveAttribute('data-expected', '48,60');
  await expect(page.getByTestId('rainbow-direction')).toHaveText('↔ Tách ra');

  await pressTogether(page, [48, 60]);
  await expect(game(page)).toHaveAttribute('data-step', '1');
  await expect(game(page)).toHaveAttribute('data-expected', '47,62');
  await expect(page.getByTestId('rainbow-card-left')).toContainText('⬇');
  await expect(page.getByTestId('rainbow-note-card-left')).toHaveAttribute('data-midi', '47'); // Si2: tay trái đi xuống
  await expect(page.getByTestId('rainbow-card-right')).toContainText('⬆');
  await page.waitForTimeout(150);
  // Tay trái đi nhầm hướng (lên Rê3) → nhắc riêng tay trái, giữ bước.
  await pressTogether(page, [50]);
  await expect(page.getByTestId('rainbow-feedback')).toContainText('Tay trái: thử phím đang sáng');
  await expect(game(page)).toHaveAttribute('data-step', '1');

  await playRound(page, 14);
  await expect(page.getByTestId('rainbow-result')).toBeVisible();
  await expect(page.getByTestId('rainbow-stat-complete')).toContainText('1/1');
  await expect(page.getByTestId('rainbow-stat-acc-right')).toContainText('100%');
  await expect(page.getByTestId('rainbow-stat-sync')).toContainText('15 · 15');
});

test('trường độ: hình nốt + đếm vào + nhịp chạy; giữ phím nốt trắng đủ phách → "Giữ đủ"', async ({ page }) => {
  await page.goto('/?screen=rainbow-hands');
  await page.getByTestId('rainbow-open-settings').click();
  const dlg = page.getByRole('dialog');
  await dlg.getByRole('button', { name: /Trường độ/ }).click();
  await dlg.getByRole('button', { name: 'Tay phải', exact: true }).click();
  await dlg.getByRole('button', { name: 'Toàn nốt trắng' }).click();
  await dlg.getByRole('button', { name: '♩=96' }).click();
  await dlg.getByRole('button', { name: '1 vòng' }).click();
  await page.getByTestId('rainbow-close-modal').click();
  await expect(page.getByTestId('rainbow-mode-detail')).toContainText('Toàn nốt trắng');
  await page.getByTestId('rainbow-start').click();
  await expect(page.getByTestId('rainbow-duration-current')).toHaveAttribute('data-duration', 'h');
  await expect(page.getByTestId('rainbow-duration-current')).toContainText('Trắng');
  await expect(page.getByTestId('rainbow-duration-current').locator('svg')).toBeVisible();
  await expect(page.getByTestId('rainbow-countdown')).toBeVisible();
  // Cửa sổ của nốt đầu mở → bấm Đô4 và GIỮ hơn 1 phách rưỡi (trắng ở ♩=96 = 1,25 s, cần ≥ 0,94 s).
  await expect(game(page)).toHaveAttribute('data-status', 'playing', { timeout: 5000 });
  await page.locator(keySel(60)).dispatchEvent('pointerdown');
  await expect(page.getByTestId('rainbow-hold-right')).toHaveAttribute('data-hold', 'holding');
  await page.waitForTimeout(1100);
  await page.locator(keySel(60)).dispatchEvent('pointerup');
  await expect(page.getByTestId('rainbow-hold-right')).toHaveAttribute('data-hold', 'full');
  // Nhịp vẫn chạy khi bé không bấm.
  await expect(game(page)).not.toHaveAttribute('data-step', '0', { timeout: 3000 });
});

test('nhanh – chậm: máy đưa ra tốc độ; đúng khoảng → "Vừa đúng"; chờ lâu → cá sấu; nhanh quá → sét; 3 lần → bị bắt rồi chơi tiếp', async ({ page }) => {
  await page.goto('/?screen=rainbow-hands');
  await page.getByTestId('rainbow-open-settings').click();
  const dlg = page.getByRole('dialog');
  await dlg.getByRole('button', { name: /Nhanh – chậm/ }).click();
  await dlg.getByRole('button', { name: '⬆ Đi lên' }).click();
  await dlg.getByRole('button', { name: 'cả vòng', exact: true }).click();
  await dlg.getByRole('button', { name: 'Chuẩn' }).click();
  await dlg.getByRole('button', { name: '1 vòng' }).click();
  // Chỉ "Nhanh" (350–800 ms): tắt "Chậm".
  await dlg.getByRole('switch', { name: /Chậm \(/ }).click();
  await page.getByTestId('rainbow-close-modal').click();
  await page.getByTestId('rainbow-start').click();
  await expect(page.getByTestId('rainbow-speed-panel')).toHaveAttribute('data-speed', 'fast');
  await expect(page.getByTestId('rainbow-speed-target')).toHaveText('Nhanh');

  const tap = (m: number) => pressTogether(page, [m]);
  await tap(60); // nốt đầu chặng: không chấm
  await page.waitForTimeout(500);
  await tap(62);
  await expect(page.getByTestId('rainbow-speed-feedback')).toContainText('Vừa đúng');
  // Chờ lâu → cá sấu đến ngay lúc đang chờ.
  await expect(page.getByTestId('rainbow-hazard')).toHaveAttribute('data-hazard', 'crocodile', { timeout: 3000 });
  await expect(page.getByTestId('rainbow-danger')).toHaveAttribute('data-danger', '1');
  await tap(64);
  // Nhanh quá (≈ 150 ms) → sét; lần thứ ba → bị bắt, nguy hiểm về 0, vẫn chơi tiếp.
  await page.waitForTimeout(160);
  await tap(65);
  await expect(page.getByTestId('rainbow-hazard')).toHaveAttribute('data-hazard', 'lightning');
  await page.waitForTimeout(160);
  await tap(67);
  await expect(page.getByTestId('rainbow-hazard')).toHaveAttribute('data-caught', 'true');
  await expect(page.getByTestId('rainbow-danger')).toHaveAttribute('data-danger', '0');
  await expect(game(page)).toHaveAttribute('data-status', 'playing');
  for (const m of [69, 71, 72]) {
    await page.waitForTimeout(500);
    await tap(m);
  }
  await expect(page.getByTestId('rainbow-result')).toBeVisible();
  await expect(page.getByTestId('rainbow-speed-ok')).toContainText('/7');
  await expect(page.getByTestId('rainbow-speed-caught')).not.toHaveText('0');
});

test('trường độ + hai tay ngược chiều: tay trái tự lùi Đô2–Đô3, hình nốt cả hai tay, hướng "Tách ra"', async ({ page }) => {
  await page.goto('/?screen=rainbow-hands');
  await page.getByTestId('rainbow-open-settings').click();
  const dlg = page.getByRole('dialog');
  await dlg.getByRole('button', { name: /Trường độ/ }).click();
  await dlg.getByRole('button', { name: 'Hai tay', exact: true }).click();
  await dlg.getByRole('button', { name: '↔ Ngược chiều' }).click();
  await dlg.getByRole('button', { name: 'Trắng – đen – đen' }).click();
  await dlg.getByRole('button', { name: '1 vòng' }).click();
  await expect(page.getByTestId('rainbow-contrary-shift')).toContainText('Đô2–Đô3');
  await expect(dlg).toContainText('tech-l3-scale-c-contrary');
  await page.getByTestId('rainbow-close-modal').click();
  await expect(page.getByTestId('rainbow-mode-detail')).toContainText('hai tay ngược chiều');
  await expect(page.getByTestId('rainbow-placement')).toContainText('Tay trái: đặt ngón 1 (ngón cái) lên Đô3');
  await page.getByTestId('rainbow-start').click();
  await expect(game(page)).toHaveAttribute('data-expected', '48,60');
  await expect(page.getByTestId('rainbow-direction')).toHaveText('↔ Tách ra');
  await expect(page.getByTestId('rainbow-duration-current')).toHaveAttribute('data-duration', 'h');
  await expect(page.getByTestId('rainbow-hold-left')).toBeVisible();
  await expect(page.getByTestId('rainbow-hold-right')).toBeVisible();
  // Hai tay bấm cùng lúc ngay khi cửa sổ nốt đầu mở, giữ đủ nốt trắng.
  await expect(game(page)).toHaveAttribute('data-status', 'playing', { timeout: 6000 });
  await page.evaluate((sel) => {
    for (const m of [48, 60]) document.querySelector(sel.replace('MIDI', String(m)))!.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
  }, keySel('MIDI'));
  await page.waitForTimeout(1700);
  await page.evaluate((sel) => {
    for (const m of [48, 60]) document.querySelector(sel.replace('MIDI', String(m)))!.dispatchEvent(new PointerEvent('pointerup', { bubbles: true }));
  }, keySel('MIDI'));
  await expect(page.getByTestId('rainbow-hold-left')).toHaveAttribute('data-hold', 'full');
  await expect(page.getByTestId('rainbow-hold-right')).toHaveAttribute('data-hold', 'full');
});

test('cách hiện nốt: mặc định hình nốt; phụ huynh chọn "Chữ Đô Rê Mi" → hiện lại tên nốt, không mở ván mới', async ({ page }) => {
  await page.goto('/?screen=rainbow-hands');
  await page.getByTestId('rainbow-start').click();
  await expect(page.getByTestId('rainbow-note-card-right')).toBeVisible();
  await expect(page.locator(keySel(60))).not.toContainText('Đô');
  await pressTogether(page, [48, 60]);
  await expect(game(page)).toHaveAttribute('data-step', '1');
  await page.getByTestId('rainbow-open-settings').click();
  await page.getByRole('dialog').getByRole('button', { name: 'Chữ Đô Rê Mi' }).click();
  await page.getByTestId('rainbow-close-modal').click();
  await expect(game(page)).toHaveAttribute('data-step', '1');
  await expect(page.getByTestId('rainbow-note-card-right')).toHaveCount(0);
  await expect(page.getByTestId('rainbow-card-right')).toContainText('Rê');
  await expect(page.getByTestId('rainbow-card-left')).toContainText('tiếp: Mi');
});

test('hình nốt lớn giữa cầu vồng; bé chọn "Chỉ khoá Sol" → nốt tay trái cũng vẽ khoá Sol (thấy đủ dòng kẻ phụ)', async ({ page }) => {
  await page.goto('/?screen=rainbow-hands');
  // Mặc định: lẫn khoá — tay trái khoá Fa.
  await expect(page.getByTestId('rainbow-clef-choice')).toBeVisible();
  await page.getByTestId('rainbow-clef-choice').getByRole('button', { name: /Chỉ khoá Sol/ }).click();
  await page.getByTestId('rainbow-start').click();
  const center = page.getByTestId('rainbow-center-notes');
  await expect(center).toBeVisible();
  // Nằm trong cảnh cầu vồng.
  const scene = await page.getByTestId('rainbow-scene').boundingBox();
  const box = await center.boundingBox();
  expect(box!.y).toBeGreaterThan(scene!.y);
  expect(box!.y + box!.height).toBeLessThanOrEqual(scene!.y + scene!.height + 1);
  await expect(page.getByTestId('rainbow-note-card-left')).toHaveAttribute('data-clef', 'treble');
  await expect(page.getByTestId('rainbow-note-card-left')).toHaveAttribute('data-midi', '48');
  await expect(page.getByTestId('rainbow-note-card-left').locator('svg')).toBeVisible();
  // Đô3 trên khoá Sol: nốt nằm thấp dưới khuông nhưng vẫn trong thẻ (không bị cắt).
  const fit = await page.getByTestId('rainbow-note-card-left').evaluate((el) => {
    const svg = el.querySelector('svg')!;
    const [, vy, , vh] = svg.getAttribute('viewBox')!.split(' ').map(Number);
    // Đầu nốt là ký tự font Bravura: lấy toạ độ đặt chữ (khung chữ gồm cả khoảng trống font, không dùng được).
    const head = Number(svg.querySelector('.vf-notehead text')!.getAttribute('y'));
    return { head, vy, vBottom: vy + vh };
  });
  expect(fit.head).toBeLessThanOrEqual(fit.vBottom - 8);
  expect(fit.head).toBeGreaterThanOrEqual(fit.vy + 8);
  // Đổi lại trong Phần phụ huynh: khoá Sol + khoá Fa (không mở ván mới).
  await pressTogether(page, [48, 60]);
  await expect(game(page)).toHaveAttribute('data-step', '1');
  await page.getByTestId('rainbow-open-settings').click();
  await page.getByRole('dialog').getByRole('button', { name: 'Khoá Sol + khoá Fa' }).click();
  await page.getByTestId('rainbow-close-modal').click();
  await expect(game(page)).toHaveAttribute('data-step', '1');
  await expect(page.getByTestId('rainbow-note-card-left')).toHaveAttribute('data-clef', 'bass');
  await expect(page.getByTestId('rainbow-note-card-right')).toHaveAttribute('data-clef', 'treble');
});

