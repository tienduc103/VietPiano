import * as tonejsMidi from '@tonejs/midi';
import { midiToName } from '../music/notes';
import { DURATION_BEATS, measureLength, REST_PITCH, type Duration, type Lesson } from './types';

// @tonejs/midi là gói CommonJS: trình duyệt (Vite) có export Midi, Node (`npm run personal:midi`) chỉ có `default`.
const { Midi } = ((tonejsMidi as { default?: typeof tonejsMidi }).default ?? tonejsMidi);
type Midi = InstanceType<typeof Midi>;

const UNITS_PER_BEAT = 4;
const DURATIONS = (Object.keys(DURATION_BEATS) as Duration[]).sort((a, b) => DURATION_BEATS[b] - DURATION_BEATS[a]);
const MAX_FILE_BYTES = 1024 * 1024;
const MAX_UNITS = 16_000;

type MidiNote = Midi['tracks'][number]['notes'][number];
type Attack = { at: number; end: number; midis: number[] };

function attacksFor(notes: MidiNote[], ppq: number): Attack[] {
  const attacks = new Map<number, Attack>();
  for (const note of notes) {
    const at = Math.round(note.ticks * UNITS_PER_BEAT / ppq);
    const end = Math.max(at + 1, Math.round((note.ticks + note.durationTicks) * UNITS_PER_BEAT / ppq));
    const attack = attacks.get(at) ?? { at, end, midis: [] };
    attack.end = Math.max(attack.end, end);
    if (!attack.midis.includes(note.midi)) attack.midis.push(note.midi);
    attacks.set(at, attack);
  }
  return [...attacks.values()].sort((a, b) => a.at - b.at);
}

function staff(attacks: Attack[], bar: number, total: number, canTie: boolean) {
  const events: { duration: Duration; midis: number[]; tie: boolean }[] = [];
  let position = 0;
  function write(until: number, midis: number[]) {
    while (position < until) {
      const available = Math.min(until - position, bar - position % bar);
      const duration = DURATIONS.find((value) => DURATION_BEATS[value] * UNITS_PER_BEAT <= available)!;
      position += DURATION_BEATS[duration] * UNITS_PER_BEAT;
      const tie = canTie && midis.length === 1 && position < until;
      events.push({ duration, midis, tie });
      if (!tie) midis = [];
    }
  }
  attacks.forEach(({ at, end, midis }, index) => {
    write(at, []);
    write(Math.min(end, attacks[index + 1]?.at ?? total), midis.sort((a, b) => a - b));
  });
  write(total, []);
  return events;
}

export function importPianoMidi(bytes: ArrayBuffer, identity: Pick<Lesson, 'id' | 'title'>): Lesson {
  if (bytes.byteLength > MAX_FILE_BYTES) throw new Error('Tệp MIDI vượt quá 1 MB.');
  const header = new DataView(bytes);
  if (header.byteLength < 14 || header.getUint32(0) !== 0x4d546864) throw new Error('Tệp này không phải MIDI chuẩn.');
  if (header.getUint16(8) > 1 || (header.getUint16(12) & 0x8000)) {
    throw new Error('VietPiano hỗ trợ MIDI loại 0 hoặc 1 với thời gian tính theo phách.');
  }

  const { header: timing, tracks } = new Midi(bytes);
  const [beats, unit] = timing.timeSignatures[0]?.timeSignature ?? [4, 4];
  if ((unit !== 4 && unit !== 8) || beats < 1 || beats > 12 || timing.timeSignatures.some(({ timeSignature }) => timeSignature[0] !== beats || timeSignature[1] !== unit)) {
    throw new Error('Tệp cần dùng một số chỉ nhịp cố định với mẫu số 4 hoặc 8.');
  }
  const pianoTracks = tracks.filter((track) => track.channel !== 9 && track.notes.length && track.instrument.number < 8);
  const notes = pianoTracks.flatMap((track) => track.notes);
  if (!notes.length) throw new Error('Tệp không có bè piano để luyện tập.');
  if (!timing.ppq || notes.length > 8_000 || notes.some(({ midi }) => midi < 21 || midi > 108)) {
    throw new Error('Tệp MIDI quá phức tạp hoặc có nốt ngoài phạm vi đàn piano.');
  }

  // Giữ nguyên hai bè khi tệp tách rõ theo cao độ. Tệp một bè dùng Đô giữa để ước lượng tay.
  const sortedTracks = pianoTracks.length === 2
    ? pianoTracks.map(({ notes: trackNotes }) => ({
      notes: trackNotes,
      average: trackNotes.reduce((sum, note) => sum + note.midi, 0) / trackNotes.length,
    })).sort((a, b) => a.average - b.average)
    : [];
  const separated = sortedTracks.length === 2 && sortedTracks[1].average - sortedTracks[0].average >= 7;
  const low = separated ? sortedTracks[0].notes : notes.filter((note) => note.midi < 60);
  const high = separated ? sortedTracks[1].notes : notes.filter((note) => note.midi >= 60);
  const right = attacksFor(high.length ? high : low, timing.ppq);
  const left = high.length ? attacksFor(low, timing.ppq) : [];
  const timeSignature: Lesson['timeSignature'] = [beats, unit];
  const bar = measureLength(timeSignature) * UNITS_PER_BEAT;
  const total = Math.ceil(Math.max(...right.map(({ end }) => end), ...left.map(({ end }) => end)) / bar) * bar;
  if (total > MAX_UNITS) throw new Error('Tệp MIDI quá dài để mở trong Luyện tập.');

  return {
    ...identity,
    category: 'song',
    description: 'Bản luyện tập nhập từ MIDI trên thiết bị này.',
    source: 'Tệp MIDI do người học chọn',
    timeSignature,
    tempo: Math.round(timing.tempos[0]?.bpm ?? 120),
    difficulty: 2,
    clef: left.length ? 'grand' : high.length ? 'treble' : 'bass',
    hand: left.length ? 'both' : high.length ? 'right' : 'left',
    notes: staff(right, bar, total, true).map(({ duration, midis, tie }) => {
      const midi = midis.at(-1);
      if (midi === undefined) return { duration, midi: -1, pitch: REST_PITCH, rest: true };
      const harmony = midis.slice(0, -1).map((value) => ({ midi: value, pitch: midiToName(value) }));
      return { duration, midi, pitch: midiToName(midi), ...(tie ? { tie } : {}), ...(harmony.length ? { harmony } : {}) };
    }),
    ...(left.length ? {
      accompaniment: staff(left, bar, total, false).map(({ duration, midis }) => ({
        duration, midis, pitches: midis.map(midiToName), fingers: [], fingersCircled: [],
      })),
    } : {}),
  };
}
