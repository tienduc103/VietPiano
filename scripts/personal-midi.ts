/**
 * Chuyển một tệp MIDI piano thành bài cá nhân có sẵn trong Thư viện (src/core/lessons/personal/<id>.ts).
 * Thư mục personal/ đã .gitignore: bài KHÔNG commit, KHÔNG có trên GitHub Pages — chỉ chạy khi mở app từ máy này
 * (`npm run dev`, `npm run serve:lan`). Dùng cho bài còn bản quyền mà người dùng chỉ tập riêng.
 *
 *   npm run personal:midi -- <tệp.mid> --id my-sleeping-city --title "Sleeping City" [--tempo 72] [--difficulty 3]
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { runnerImport } from 'vite';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const option = (name: string) => {
  const at = args.indexOf(`--${name}`);
  return at >= 0 ? args[at + 1] : undefined;
};
const file = args.find((a, i) => !a.startsWith('--') && !args[i - 1]?.startsWith('--'));
const id = option('id');
const title = option('title');
if (!file || !id || !title) {
  console.error('Cách dùng: npm run personal:midi -- <tệp.mid> --id my-ten-bai --title "Tên bài" [--tempo 72] [--difficulty 3]');
  process.exit(1);
}
if (!/^my-[a-z0-9-]+$/.test(id)) {
  console.error('--id phải bắt đầu bằng "my-", chỉ gồm chữ thường, số và dấu gạch ngang.');
  process.exit(1);
}

type Importer = typeof import('../src/core/lessons/importPianoMidi');
const { module } = await runnerImport<Importer>(join(root, 'src/core/lessons/importPianoMidi.ts'), {
  configFile: false,
  logLevel: 'error',
});
const bytes = readFileSync(resolve(file));
const lesson = module.importPianoMidi(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength), { id, title });
lesson.description = 'Bài cá nhân chuyển từ tệp MIDI — chỉ dùng riêng trên máy này.';
lesson.source = 'Bài cá nhân — chỉ dùng riêng trên máy, không phát hành';
const tempo = Number(option('tempo'));
if (tempo > 0) lesson.tempo = Math.round(tempo);
const difficulty = Number(option('difficulty'));
if (difficulty >= 1 && difficulty <= 5) lesson.difficulty = difficulty as typeof lesson.difficulty;

const out = join(root, 'src/core/lessons/personal', `${id}.ts`);
writeFileSync(out, `// Sinh bởi scripts/personal-midi.ts từ tệp MIDI — bài cá nhân, KHÔNG commit (personal/ đã .gitignore).
import type { Lesson } from '../types';

export const parsedLessons: Lesson[] = [${JSON.stringify(lesson, null, 2)}];
`);
const midis = [...lesson.notes.map((n) => n.midi), ...(lesson.accompaniment ?? []).flatMap((a) => a.midis)].filter((m) => m >= 0);
console.log(`Đã ghi ${out}`);
console.log(`${lesson.notes.length} nốt tay phải${lesson.accompaniment ? `, ${lesson.accompaniment.length} nhóm tay trái` : ''} · ${lesson.timeSignature.join('/')} · ♩=${lesson.tempo} · MIDI ${Math.min(...midis)}–${Math.max(...midis)}`);
console.log('Chạy `npm test` để kiểm tra bài (đủ phách mỗi ô, MIDI 36–88), rồi `npm run dev` / `npm run serve:lan` để luyện.');
