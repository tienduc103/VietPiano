import { expect, test, type Page } from '@playwright/test';
import { timelineToMidi } from '../src/core/curriculum/piece';

/** Web MIDI giả: một đàn "Test Piano"; `window.__midi.send([...])` gửi một thông điệp MIDI thô. */
async function fakeMidi(page: Page) {
  await page.addInitScript(() => {
    const input = { id: 'p1', name: 'Test Piano', manufacturer: 'Test', state: 'connected', onmidimessage: null as null | ((e: unknown) => void) };
    const access = { inputs: new Map([[input.id, input]]), outputs: new Map(), onstatechange: null };
    Object.defineProperty(Navigator.prototype, 'requestMIDIAccess', { configurable: true, value: () => Promise.resolve(access) });
    (window as unknown as Record<string, unknown>).__midi = {
      send: (data: number[]) => input.onmidimessage?.({ data: new Uint8Array(data), timeStamp: performance.now() }),
    };
  });
}

const midiSend = (page: Page, data: number[]) => page.evaluate((d) => (window as unknown as { __midi: { send(d: number[]): void } }).__midi.send(d), data);

test('nhập MIDI cục bộ, luyện tay phải và mở lại bản đã lưu', async ({ page }) => {
  await page.goto('/?screen=song-library');
  const picker = page.getByTestId('piano-midi-file-im-not-the-only-one');
  await picker.setInputFiles({ name: 'invalid.mid', mimeType: 'audio/midi', buffer: Buffer.from('invalid') });
  await expect(page.getByRole('alert')).toContainText('Tệp này không phải MIDI chuẩn');

  const bytes = timelineToMidi([
    { midiNote: 60, startBeat: 0, durationBeats: 1, velocity: 80, hand: 'right' },
    { midiNote: 64, startBeat: 1, durationBeats: 1, velocity: 80, hand: 'right' },
    { midiNote: 48, startBeat: 0, durationBeats: 2, velocity: 80, hand: 'left' },
  ], 90);
  await picker.setInputFiles({ name: 'piano-test.mid', mimeType: 'audio/midi', buffer: Buffer.from(bytes) });
  await expect(page.getByRole('heading', { name: 'I’m Not the Only One' })).toBeVisible();
  await expect(page.locator('[data-testid="score"] svg .score-note').first()).toBeVisible();
  await page.getByTestId('hand-right').click();
  await expect(page.getByTestId('progress-text')).toHaveText('0/2');
  await page.keyboard.press('a', { delay: 160 }); // Chờ qua khoảng chống nhận nốt kép của Chờ nốt.
  await expect(page.getByTestId('progress-text')).toHaveText('1/2');
  await page.keyboard.press('d');
  await expect(page.getByRole('dialog', { name: 'Kết quả' })).toContainText('100%');

  await page.goto('/?screen=song-library');
  await page.getByRole('button', { name: 'Luyện tập', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'I’m Not the Only One' })).toBeVisible();
});

test('tìm được bản piano tham khảo và mở đúng nguồn', async ({ page }) => {
  await page.goto('/?screen=song-library');
  await page.getByTestId('song-search').fill("I'm Not the Only One");
  const reference = page.getByRole('article').filter({ hasText: 'Sam Smith' });
  await expect(reference.getByRole('link', { name: 'Xem bản piano dễ' }))
    .toHaveAttribute('href', 'https://www.sheetmusicplus.com/en/product/i-m-not-the-only-one-20059920.html');
  await expect(reference.getByRole('link', { name: 'Xem bản MIDI piano' }))
    .toHaveAttribute('href', 'https://synthesiagame.com/store/Song/90');
  await expect(page.getByTestId('song-empty')).toHaveCount(0);
  await page.getByTestId('song-filter-grand').click();
  await expect(reference).toHaveCount(0);
  await expect(page.getByTestId('song-empty')).toBeVisible();
});

test('Sleeping City: nhập MIDI riêng, lưu tách khỏi bài khác', async ({ page }) => {
  await page.goto('/?screen=song-library');
  await page.getByTestId('song-search').fill('sleeping');
  const card = page.getByTestId('local-song-sleeping-city');
  await expect(card.getByRole('heading', { name: 'Sleeping City' })).toBeVisible();
  await expect(page.getByTestId('local-song-im-not-the-only-one')).toHaveCount(0);
  await expect(card.getByRole('link')).toHaveCount(0);

  const bytes = timelineToMidi([
    { midiNote: 67, startBeat: 0, durationBeats: 1, velocity: 80, hand: 'right' },
    { midiNote: 69, startBeat: 1, durationBeats: 1, velocity: 80, hand: 'right' },
  ], 80);
  await page.getByTestId('piano-midi-file-sleeping-city').setInputFiles({ name: 'sleeping-city.mid', mimeType: 'audio/midi', buffer: Buffer.from(bytes) });
  await expect(page.getByRole('heading', { name: 'Sleeping City' })).toBeVisible();
  await expect(page.locator('[data-testid="score"] svg .score-note').first()).toBeVisible();

  await page.goto('/?screen=song-library');
  await expect(page.getByTestId('local-song-sleeping-city').getByRole('button', { name: 'Luyện tập', exact: true })).toBeVisible();
  await expect(page.getByTestId('local-song-im-not-the-only-one').getByRole('button', { name: 'Luyện tập', exact: true })).toHaveCount(0);
});

test('bấm chữ "Bài hát" mở trang Thư viện bài hát; lọc, tìm, quay lại', async ({ page }) => {
  await page.goto('/?screen=library');
  await expect(page.locator('[data-testid^="lesson-rep-"]')).toHaveCount(0);
  await page.getByTestId('open-song-library').click();
  await expect(page.getByRole('heading', { name: 'Thư viện bài hát' })).toBeVisible();
  await expect(page.locator('[data-testid^="lesson-rep-"]')).toHaveCount(50);
  // 38 bài hát + 3 bản phối Happy Birthday (Cơ bản / Trung cấp / Nâng cao).
  await expect(page.locator('[data-testid^="lesson-song-"]')).toHaveCount(41);

  await page.getByTestId('song-filter-single').click();
  await expect(page.locator('[data-testid^="lesson-rep-"]')).toHaveCount(0);
  await page.getByTestId('song-filter-grand').click();
  await expect(page.locator('[data-testid^="lesson-rep-"]')).toHaveCount(50);

  // Tìm không phân biệt dấu.
  await page.getByTestId('song-filter-all').click();
  await page.getByTestId('song-search').fill('gymnopedie');
  await expect(page.getByTestId('lesson-rep-gymnopedie')).toBeVisible();
  await expect(page.locator('[data-testid^="lesson-"]')).toHaveCount(1);
  await page.getByTestId('song-search').fill('zzz');
  await expect(page.getByTestId('song-empty')).toBeVisible();
  await page.getByTestId('song-search').fill('');

  // Mở bài từ trang này → nút quay lại trở về đúng trang này.
  await page.getByTestId('lesson-rep-twinkle').click();
  await expect(page.getByTestId('hand-both')).toBeVisible();
  await page.getByRole('button', { name: 'Về thư viện' }).click();
  await expect(page.getByTestId('song-library')).toBeVisible();
  await page.getByRole('button', { name: 'Về thư viện' }).click();
  await expect(page.getByTestId('library')).toBeInViewport();
});

test('cả 50 bài khuông đôi vẽ được khuông đôi kèm ký hiệu pedal', async ({ page }) => {
  test.setTimeout(180_000);
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('/?screen=song-library');
  const ids = await page.locator('[data-testid^="lesson-rep-"]').evaluateAll((els) => els.map((el) => el.getAttribute('data-testid')!));
  expect(ids).toHaveLength(50);
  for (const id of ids) {
    await page.getByTestId(id).click();
    await expect(page.locator('.score-pedal').first(), id).toBeAttached();
    await page.getByRole('button', { name: 'Về thư viện' }).click();
    await expect(page.getByTestId('song-library')).toBeVisible();
  }
  expect(errors).toEqual([]);
});

test('Long, long Ago có trong thư viện công khai và kết thúc bằng một lần nhấn Đô', async ({ page }) => {
  await page.goto('/?screen=song-library');
  await page.getByTestId('song-search').fill('Long, long Ago');
  await page.getByTestId('lesson-song-long-long-ago').click();
  await expect(page.getByTestId('progress-text')).toHaveText('0/35');
  const bars = ['aas', 'ddf', 'ghg', 'd', 'gfd', 's', 'fds', 'a', 'aas', 'ddf', 'ghg', 'd', 'gfd', 'sds', 'a'];
  for (const key of bars.join('')) {
    await page.keyboard.press(key);
    await page.waitForTimeout(140);
  }
  await expect(page.getByRole('dialog', { name: 'Kết quả' })).toContainText('100%');
});

test('không có đàn MIDI: pedal "không đo", không tính điểm', async ({ page }) => {
  await page.goto('/?screen=song-library');
  await page.getByTestId('lesson-rep-mary-lamb').click();
  await expect(page.getByTestId('pedal-unmeasured')).toBeVisible();
  await expect(page.getByTestId('pedal-state')).toHaveCount(0);
});

test('đàn MIDI: chấm pedal ở Chờ nốt, tập tay phải; thay pedal đúng mỗi ô → 100%', async ({ page }) => {
  await fakeMidi(page);
  await page.goto('/?screen=library');
  await page.getByRole('button', { name: 'Cài đặt' }).click();
  await page.getByRole('switch', { name: /Dùng đàn MIDI/ }).click();
  await expect(page.getByTestId('midi-status')).toContainText('Đã kết nối: Test Piano');
  await page.getByRole('button', { name: 'Quay lại' }).click();
  await page.getByTestId('open-song-library').click();
  await page.getByTestId('lesson-rep-new-world').click();
  await page.getByTestId('hand-right').click();
  await page.getByTestId('mode-wait').click();
  await expect(page.getByTestId('pedal-state')).toHaveText('Pedal: nhả');

  // New World Largo: mỗi ô một hợp âm → pedal thay ở cả 8 ô.
  const bars = [
    [64, 67, 67],
    [64, 62, 60],
    [62, 64, 67, 64],
    [62],
    [64, 67, 67],
    [64, 62, 60],
    [62, 64, 62, 60],
    [60],
  ];
  for (const bar of bars) {
    for (let i = 0; i < bar.length; i++) {
      await midiSend(page, [0x90, bar[i], 90]);
      await page.waitForTimeout(170);
      await midiSend(page, [0x80, bar[i], 0]);
      if (i === 0) {
        // Đánh nốt đầu ô rồi mới nhả + đạp lại.
        await midiSend(page, [0xb0, 64, 0]);
        await midiSend(page, [0xb0, 64, 127]);
        await expect(page.getByTestId('pedal-state')).toHaveText('Pedal: đạp');
      }
    }
  }
  await expect(page.getByTestId('pedal-score')).toContainText('100%');
});

test('Bánh nóng giòn đúng bản in (dấu lặng ô 2, 4 và cuối bài): Chờ nốt bỏ qua dấu lặng, đánh đủ 13 nốt là xong 100%', async ({ page }) => {
  await page.goto('/?screen=library');
  await page.getByTestId('lesson-song-hot-cross-buns').click();
  await expect(page.locator('[data-testid="score"] svg .score-note').first()).toBeVisible();
  await expect(page.getByTestId('progress-text')).toHaveText('0/13');
  // E4 D4 | C4 – | E4 D4 | C4 – | C4 C4 | D4 D4 | E4 D4 | C4 –  (a = C4, s = D4, d = E4)
  for (const key of 'dsadsaaassdsa') {
    await page.keyboard.press(key);
    await page.waitForTimeout(140); // > minAdvanceIntervalMs
  }
  await expect(page.getByRole('dialog', { name: 'Kết quả' })).toBeVisible();
  await expect(page.getByRole('dialog')).toContainText('100%');
});
