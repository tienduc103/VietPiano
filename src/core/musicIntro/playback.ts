/**
 * Phát một dòng thời gian qua `SoundOutput` có sẵn (không có engine mới): lên lịch từng nốt, chỉ một dòng kêu mỗi lúc,
 * tạm dừng / dừng huỷ nốt đang kêu (không kẹt). Đồng hồ + hẹn giờ + đầu ra đều truyền vào được để test.
 */
import { noteSeconds } from './note';

export interface TimelineEvent {
  /** Chỉ số phần tử nguồn (nốt / dấu lặng) để tô sáng; -1 nếu không gắn với phần tử nào. */
  index: number;
  midi: number | null;
  startBeat: number;
  beats: number;
}

export interface SoundPort {
  scheduleNote(midi: number, delaySec: number, durationSec: number, velocity: number): { cancel: () => void };
  click(accent: boolean, delaySec: number): { cancel: () => void };
  unlock(): void;
  isSupported(): boolean;
}

export interface TimerPort {
  now(): number;
  setTimeout(fn: () => void, ms: number): unknown;
  clearTimeout(id: unknown): void;
}

export type PlayerStatus = 'idle' | 'playing' | 'paused';

export interface PlayOptions {
  bpm: number;
  /** Có tiếng đếm phách. */
  clicks?: boolean;
  /** Nốt / dấu lặng bắt đầu kêu. */
  onEvent?: (e: TimelineEvent) => void;
  onEnd?: () => void;
  onStatus?: (s: PlayerStatus) => void;
}

const VELOCITY = 90;

export function timelineBeats(events: readonly TimelineEvent[]): number {
  return events.reduce((max, e) => Math.max(max, e.startBeat + e.beats), 0);
}

/** Phần còn lại của dòng thời gian từ phách `from`: nốt đang kêu giữa chừng chỉ còn phần chưa kêu; mốc dời về 0. */
export function sliceTimeline(events: readonly TimelineEvent[], from: number): TimelineEvent[] {
  const out: TimelineEvent[] = [];
  for (const e of events) {
    const end = e.startBeat + e.beats;
    if (end <= from + 1e-9) continue;
    const start = Math.max(e.startBeat, from);
    out.push({ ...e, startBeat: start - from, beats: end - start });
  }
  return out;
}

/** Lịch phát (giây) — tách riêng để kiểm tra đúng tempo. */
export function timelineSchedule(events: readonly TimelineEvent[], bpm: number): { midi: number; delay: number; duration: number }[] {
  return events.filter((e): e is TimelineEvent & { midi: number } => e.midi !== null).map((e) => ({ midi: e.midi, delay: noteSeconds(e.startBeat, bpm), duration: noteSeconds(e.beats, bpm) }));
}

export class TimelinePlayer {
  private cancels: (() => void)[] = [];
  private timers: unknown[] = [];
  private events: TimelineEvent[] = [];
  private opts: PlayOptions | null = null;
  private startedAt = 0;
  /** Phách đã phát trước lần chạy hiện tại (sau khi tiếp tục từ tạm dừng). */
  private offsetBeat = 0;
  private pausedAt = 0;
  private status_: PlayerStatus = 'idle';

  constructor(
    private readonly port: SoundPort,
    private readonly timer: TimerPort,
  ) {}

  get status(): PlayerStatus {
    return this.status_;
  }

  private setStatus(s: PlayerStatus): void {
    this.status_ = s;
    this.opts?.onStatus?.(s);
  }

  /** Phát từ đầu; dòng đang kêu bị huỷ trước (không chồng tiếng). Trả false khi thiết bị không phát được âm thanh. */
  play(events: readonly TimelineEvent[], opts: PlayOptions): boolean {
    const previous = this.status_ !== 'idle' ? this.opts : null;
    this.clear();
    previous?.onStatus?.('idle');
    if (!this.port.isSupported()) {
      this.events = [];
      this.status_ = 'idle';
      return false;
    }
    this.port.unlock();
    this.events = [...events];
    this.opts = opts;
    this.offsetBeat = 0;
    this.run(this.events);
    return true;
  }

  private run(events: readonly TimelineEvent[]): void {
    const { port, timer, opts } = this;
    if (!opts) return;
    this.startedAt = timer.now();
    const sec = 60 / opts.bpm;
    for (const s of timelineSchedule(events, opts.bpm)) {
      const h = port.scheduleNote(s.midi, s.delay, s.duration, VELOCITY);
      this.cancels.push(h.cancel);
    }
    const total = timelineBeats(events);
    if (opts.clicks) {
      // Đếm phách theo phách tuyệt đối của bài: tiếp tục giữa chừng vẫn gõ đúng phách.
      const first = Math.max(0, Math.ceil(this.offsetBeat - 1e-9));
      for (let b = first; b < this.offsetBeat + total - 1e-9; b++) {
        this.cancels.push(port.click(b % 4 === 0, (b - this.offsetBeat) * sec).cancel);
      }
    }
    for (const e of events) this.timers.push(timer.setTimeout(() => opts.onEvent?.(e), e.startBeat * sec * 1000));
    this.timers.push(
      timer.setTimeout(() => {
        const end = opts.onEnd;
        this.clear();
        this.setStatusAfterClear(opts);
        end?.();
      }, total * sec * 1000),
    );
    this.setStatus('playing');
  }

  private setStatusAfterClear(opts: PlayOptions): void {
    this.status_ = 'idle';
    opts.onStatus?.('idle');
  }

  private cancelScheduled(): void {
    this.cancels.forEach((c) => c());
    this.cancels = [];
    this.timers.forEach((t) => this.timer.clearTimeout(t));
    this.timers = [];
  }

  private clear(): void {
    this.cancelScheduled();
    this.opts = null;
    this.status_ = 'idle';
  }

  /** Vị trí hiện tại theo phách. */
  position(): number {
    if (this.status_ === 'paused') return this.pausedAt;
    if (this.status_ === 'idle' || !this.opts) return 0;
    return this.offsetBeat + ((this.timer.now() - this.startedAt) / 1000) * (this.opts.bpm / 60);
  }

  pause(): void {
    if (this.status_ !== 'playing') return;
    this.pausedAt = this.position();
    this.cancelScheduled();
    this.setStatus('paused');
  }

  resume(): void {
    if (this.status_ !== 'paused') return;
    this.offsetBeat = this.pausedAt;
    this.run(sliceTimeline(this.events, this.pausedAt));
  }

  stop(): void {
    if (this.status_ === 'idle') return;
    const opts = this.opts;
    this.clear();
    opts?.onStatus?.('idle');
  }
}

export interface DurationVerdict {
  ok: boolean;
  /** Người học giữ dài / ngắn hơn. */
  error: 'short' | 'long' | null;
  expectedMs: number;
  heldMs: number;
}

/**
 * Chấm thời gian GIỮ PHÍM (Note On → Note Off), không phải độ dài tiếng mẫu. Dung sai: cấp mới học ±45%, luyện thêm ±30%,
 * tối thiểu 180 ms cho tempo nhanh / độ trễ thiết bị. Nguồn không có Note Off (micro) không gọi hàm này → "không đo".
 */
export function judgeHeld(heldMs: number, beats: number, bpm: number, level: 'beginner' | 'practice' = 'beginner'): DurationVerdict {
  const expectedMs = noteSeconds(beats, bpm) * 1000;
  const tolerance = Math.max(180, expectedMs * (level === 'beginner' ? 0.45 : 0.3));
  const diff = heldMs - expectedMs;
  const error = Math.abs(diff) <= tolerance ? null : diff < 0 ? 'short' : 'long';
  return { ok: error === null, error, expectedMs, heldMs };
}
