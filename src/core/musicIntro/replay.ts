/**
 * "Chơi lại bằng đàn": đúng nốt dùng chính `PracticeEngine` (Wait Mode, mỗi sự kiện tiến tối đa 1 nốt, chống nhảy nốt);
 * lớp này chỉ thêm việc đo thời gian GIỮ PHÍM. Nguồn không có Note Off (micro) → trường độ "không đo".
 */
import { DURATION_BEATS, type Duration } from '../lessons/types';
import { PracticeEngine, type PracticeState } from '../practice/PracticeEngine';
import { judgeHeld, type DurationVerdict } from './playback';

export interface ReplayNote {
  midi: number;
  duration: Duration;
}

export interface ReplaySummary {
  total: number;
  pitchAccuracy: number;
  /** null = không đo được (toàn micro). */
  durationAccuracy: number | null;
  measured: number;
  durationOk: number;
  wrong: number;
}

export class ReplayTracker {
  readonly engine: PracticeEngine;
  private open: { index: number; midi: number; at: number } | null = null;
  private readonly verdicts: (DurationVerdict | null)[];

  constructor(
    private readonly notes: readonly ReplayNote[],
    private readonly bpm: number,
  ) {
    this.engine = new PracticeEngine(notes.map((n) => n.midi));
    this.verdicts = notes.map(() => null);
  }

  get state(): PracticeState {
    return this.engine.getState();
  }

  get finished(): boolean {
    return this.state.status === 'finished';
  }

  /** Trả kết quả của `PracticeEngine`; nốt đúng được mở để đo tới Note Off. */
  noteOn(midi: number, time: number, hasNoteOff: boolean): ReturnType<PracticeEngine['handleNote']> {
    // Nốt trước còn đang giữ mà đã sang phím mới: chấm tới lúc này (legato), không chờ Note Off.
    if (this.open && this.open.midi !== midi) this.close(time);
    const index = this.state.index;
    const outcome = this.engine.handleNote(midi, time);
    if ((outcome === 'correct' || outcome === 'finished') && hasNoteOff && this.verdicts[index] === null) {
      if (this.open) this.close(time);
      this.open = { index, midi, at: time };
    }
    return outcome;
  }

  noteOff(midi: number, time: number): void {
    if (this.open?.midi === midi) this.close(time);
  }

  private close(time: number): void {
    const o = this.open;
    if (!o) return;
    this.open = null;
    this.verdicts[o.index] = judgeHeld(time - o.at, DURATION_BEATS[this.notes[o.index].duration], this.bpm);
  }

  verdict(index: number): DurationVerdict | null {
    return this.verdicts[index];
  }

  summary(): ReplaySummary {
    const s = this.state;
    const attempts = s.correct + s.wrong;
    const measuredList = this.verdicts.filter((v): v is DurationVerdict => v !== null);
    const durationOk = measuredList.filter((v) => v.ok).length;
    return {
      total: this.notes.length,
      pitchAccuracy: attempts === 0 ? 0 : s.correct / attempts,
      durationAccuracy: measuredList.length === 0 ? null : durationOk / measuredList.length,
      measured: measuredList.length,
      durationOk,
      wrong: s.wrong,
    };
  }
}
