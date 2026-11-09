import { useRef, useState } from 'react';
import type { Clef } from '../../core/lessons/types';
import { COMPARE_KINDS, checkCompareAdjust, checkCompareChoice, compareHint, compareNotes, compareTimeline, durationVerdict, makeCompareQuestion, pitchVerdict, type CompareQuestion, type CompareTarget } from '../../core/musicIntro/compare';
import { applyArrow, clampBpm, DEFAULT_NOTE, type Arrow, type ToolNote } from '../../core/musicIntro/note';
import type { StepMode } from '../../core/musicIntro/pitch';
import { useToolPlayer } from '../../hooks/useToolAudio';
import { useMusicIntro } from '../../store/musicIntroStore';
import { Button, Segmented } from '../ui';
import { ToolBench } from './ToolBench';
import { BpmSlider, SmallToggle, useToolPrefs } from './ToolParts';

export function ClefPicker({ clef, onChange }: { clef: Clef; onChange: (c: Clef) => void }) {
  return <Segmented value={clef} onChange={onChange} options={[{ value: 'treble', label: 'Khoá Sol' }, { value: 'bass', label: 'Khoá Fa' }]} />;
}

/** Khám phá một nốt: bốn mũi tên, phím đàn, nghe, tốc độ, khoá. */
export function ExplorePanel({ arrowsEnabled }: { arrowsEnabled: boolean }) {
  const prefs = useToolPrefs();
  const setPrefs = useMusicIntro((s) => s.setPrefs);
  const [note, setNote] = useState<ToolNote>(DEFAULT_NOTE);
  const [clef, setClef] = useState<Clef>('treble');
  const [mode, setMode] = useState<StepMode>('natural');
  const [showName, setShowName] = useState(true);
  const play = useRef<(() => void) | null>(null);
  const last = useRef<(() => void) | null>(null);
  const hear = () => {
    last.current = play.current;
    play.current?.();
  };
  return (
    <ToolBench
      note={note}
      clef={clef}
      bpm={prefs.bpm}
      showName={showName}
      arrowsEnabled={arrowsEnabled}
      playRef={play}
      onArrow={(a) => setNote((n) => applyArrow(n, a, mode).note)}
      onPiano={(midi) => setNote((n) => ({ ...n, midi, spelling: 'sharp' }))}
    >
      <div className="flex flex-wrap items-center gap-2">
        <Button variant="primary" onClick={hear} data-testid="listen-note">🔊 Nghe nốt</Button>
        <Button onClick={() => (last.current ?? play.current)?.()} data-testid="replay-note">Phát lại</Button>
        <Button
          onClick={() => {
            setNote(DEFAULT_NOTE);
            setMode('natural');
          }}
          data-testid="reset-note"
        >
          Đặt lại
        </Button>
        <SmallToggle on={showName} onClick={() => setShowName((v) => !v)} testId="toggle-names">{showName ? 'Ẩn tên nốt' : 'Hiện tên nốt'}</SmallToggle>
        <ClefPicker clef={clef} onChange={setClef} />
        <SmallToggle on={prefs.autoPitch} onClick={() => setPrefs({ autoPitch: !prefs.autoPitch, autoDuration: !prefs.autoPitch })} testId="toggle-auto">Tự phát âm</SmallToggle>
        <SmallToggle on={mode === 'semitone'} onClick={() => setMode((m) => (m === 'natural' ? 'semitone' : 'natural'))} testId="toggle-semitone">Nâng cao: bán âm</SmallToggle>
        <BpmSlider bpm={prefs.bpm} onChange={(v) => setPrefs({ bpm: clampBpm(v) })} />
      </div>
    </ToolBench>
  );
}

export function ComparePanel({ arrowsEnabled }: { arrowsEnabled: boolean }) {
  const prefs = useToolPrefs();
  const recordSkill = useMusicIntro((s) => s.recordSkill);
  const player = useToolPlayer();
  const [a, setA] = useState<ToolNote>({ ...DEFAULT_NOTE });
  const [b, setB] = useState<ToolNote>({ midi: 67, duration: 'h', spelling: 'sharp' });
  const [editing, setEditing] = useState<'a' | 'b'>('a');
  const [verdict, setVerdict] = useState<string[] | null>(null);
  const [q, setQ] = useState<CompareQuestion | null>(null);
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const [wrong, setWrong] = useState(0);
  const [hint, setHint] = useState<string | null>(null);
  const [solved, setSolved] = useState(false);
  const [nonce, setNonce] = useState(0);
  const clef: Clef = 'treble';

  const setActive = (fn: (n: ToolNote) => ToolNote) => {
    setVerdict(null);
    setFeedback(null);
    if (editing === 'a') setA(fn);
    else setB(fn);
  };
  const listen = (t: CompareTarget) => player.play(compareTimeline(a, b, t), prefs.bpm, { clicks: prefs.clicks });
  const compare = () => {
    const c = compareNotes(a, b);
    setVerdict([pitchVerdict(c), durationVerdict(c)]);
    listen('a-then-b');
  };

  const next = () => {
    const kind = COMPARE_KINDS[Math.floor(Math.random() * COMPARE_KINDS.length)];
    const nq = makeCompareQuestion(kind, Math.random);
    setNonce((n) => n + 1);
    setQ(nq);
    setA(nq.a);
    setB(nq.b);
    setEditing(nq.options ? 'a' : 'b');
    setFeedback(null);
    setVerdict(null);
    setHint(null);
    setWrong(0);
    setSolved(false);
  };
  const finish = (ok: boolean) => {
    if (ok) {
      setSolved(true);
      setFeedback({ ok: true, text: 'Đúng rồi!' });
      recordSkill('compare', wrong === 0 ? 1 : wrong === 1 ? 0.7 : 0.4);
    } else {
      setWrong((w) => w + 1);
      setFeedback({ ok: false, text: 'Chưa đúng, thử lại nhé.' });
      if (q) setHint(compareHint(q, wrong));
    }
  };
  const activeNote = editing === 'a' ? a : b;
  const inactive = editing === 'a' ? b : a;
  const practiceLocked = !!q && (!!q.options || solved);

  return (
    <ToolBench
      key={nonce}
      note={activeNote}
      other={{ note: inactive, label: editing === 'a' ? 'B' : 'A', activeLabel: editing === 'a' ? 'A' : 'B' }}
      clef={clef}
      bpm={prefs.bpm}
      locked={practiceLocked}
      arrowsEnabled={arrowsEnabled}
      onArrow={(arrow: Arrow) => setActive((n) => applyArrow(n, arrow).note)}
      onPiano={practiceLocked ? undefined : (midi) => setActive((n) => ({ ...n, midi, spelling: 'sharp' }))}
    >
      <div className="grid gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-sm font-semibold">Đang chỉnh sửa:</span>
          <Segmented value={editing} onChange={(v) => !q && setEditing(v)} options={[{ value: 'a', label: 'Nốt A' }, { value: 'b', label: 'Nốt B' }]} />
          <span className="flex items-center gap-2 text-sm" data-testid="compare-legend">
            <span className="inline-block size-4 rounded bg-fuchsia-400" aria-hidden /> Đang chỉnh
            <span className="inline-block size-4 rounded bg-amber-400" aria-hidden /> Nốt còn lại
          </span>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button onClick={() => listen('a')} data-testid="listen-a">Nghe A</Button>
          <Button onClick={() => listen('b')} data-testid="listen-b">Nghe B</Button>
          <Button onClick={() => listen('a-then-b')} data-testid="listen-ab">Nghe A rồi B</Button>
          <Button onClick={() => listen('together')} data-testid="listen-together">Nghe cùng lúc</Button>
          {!q && <Button variant="primary" onClick={compare} data-testid="compare-go">So sánh</Button>}
          <Button onClick={q ? () => { setQ(null); setFeedback(null); setHint(null); } : next} data-testid="compare-practice">{q ? 'Thoát luyện tập' : 'Luyện tập'}</Button>
        </div>
        {verdict && (
          <div className="rounded-xl bg-violet-100 p-3 font-semibold dark:bg-slate-700" data-testid="compare-verdict">
            {verdict.map((v) => <p key={v}>{v}</p>)}
            <p className="text-sm font-normal text-slate-600 dark:text-slate-300">Nghe lần lượt để phân biệt độ dài rõ hơn nghe cùng lúc.</p>
          </div>
        )}
        {q && (
          <div className="grid gap-2 rounded-xl bg-violet-100 p-3 dark:bg-slate-700" data-testid="compare-question">
            <p className="text-lg font-bold" data-testid="compare-prompt">{q.prompt}</p>
            <div className="flex flex-wrap gap-2">
              {q.options?.map((o, i) => <Button key={o} disabled={solved} onClick={() => finish(checkCompareChoice(q, i))} data-testid={`compare-option-${i}`}>{o}</Button>)}
              {!q.options && <Button variant="primary" disabled={solved} onClick={() => finish(checkCompareAdjust(q, b))} data-testid="compare-check">Kiểm tra</Button>}
              {solved && <Button variant="primary" onClick={next} data-testid="compare-next">Câu tiếp theo</Button>}
              {!solved && <Button variant="ghost" onClick={() => setHint(compareHint(q, wrong))} data-testid="compare-hint">Gợi ý</Button>}
            </div>
            {feedback && <p role="status" className={feedback.ok ? 'font-bold text-emerald-700 dark:text-emerald-300' : 'font-bold text-rose-700 dark:text-rose-300'} data-testid="compare-feedback">{feedback.text}</p>}
            {hint && <p className="text-sm" data-testid="compare-hint-text">{hint}</p>}
          </div>
        )}
      </div>
    </ToolBench>
  );
}
