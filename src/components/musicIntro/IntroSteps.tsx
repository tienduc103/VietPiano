import { useMemo, useReducer, useRef, useState } from 'react';
import { exploreGoalReached, setNoteReached, staffTargetStep, type IntroStep } from '../../core/musicIntro/chapter';
import { DURATION_BEATS, type Clef } from '../../core/lessons/types';
import { applyArrow, type Arrow, type ToolNote } from '../../core/musicIntro/note';
import { midiAtStep } from '../../core/musicIntro/pitch';
import { PracticeEngine } from '../../core/practice/PracticeEngine';
import type { RenderedNoteStaff } from '../../core/score/noteStaff';
import { useArrowKeys, useToolInput, useToolPlayer } from '../../hooks/useToolAudio';
import { Button, Segmented } from '../ui';
import { IllustrationView, OptionImage } from '../curriculum/common';
import { ToolBench } from './ToolBench';
import { NoteStaff, ToolKeyboard, useToolPrefs } from './ToolParts';

export interface StepProps<K extends IntroStep['kind']> {
  step: Extract<IntroStep, { kind: K }>;
  /** Hoàn thành bước; `wrongTries` để tính điểm. */
  onDone: (wrongTries: number) => void;
  done: boolean;
}

function Hint({ text, show }: { text?: string; show: boolean }) {
  if (!show || !text) return <div className="min-h-6" />;
  return <p role="status" className="min-h-6 font-semibold text-amber-700 dark:text-amber-300" data-testid="intro-hint">{text}</p>;
}

function DoneBadge({ done }: { done: boolean }) {
  return <div className="min-h-8 text-center">{done && <span className="animate-pop inline-block rounded-full bg-emerald-500 px-4 py-1 font-bold text-white" data-testid="step-done">Tuyệt vời!</span>}</div>;
}

function ObserveStep({ step }: StepProps<'observe'>) {
  return <div className="grid gap-3">{step.illustrations.map((ill, i) => <IllustrationView key={i} ill={ill} id={`${step.id}-${i}`} />)}</div>;
}

function FreeKeysStep({ step, onDone, done }: StepProps<'free-keys'>) {
  const prefs = useToolPrefs();
  const [count, setCount] = useState(0);
  const [lit, setLit] = useState<number | null>(null);
  const input = useToolInput((e) => {
    setLit(e.midi);
    setCount((c) => {
      if (c + 1 >= step.presses) onDone(0);
      return c + 1;
    });
  });
  return (
    <div className="grid gap-3">
      <p className="text-center text-lg font-bold" data-testid="press-count">{Math.min(count, step.presses)}/{step.presses} phím</p>
      <ToolKeyboard fit from={step.from} to={step.to} selected={lit} held={input.held} labels={prefs.keyLabels} onPress={input.press} onRelease={input.release} heightClass="h-44" />
      <DoneBadge done={done} />
    </div>
  );
}

function FindKeysStep({ step, onDone, done }: StepProps<'find-keys'>) {
  const prefs = useToolPrefs();
  const [found, setFound] = useState<ReadonlySet<number>>(new Set());
  const wrong = useRef(0);
  const [flash, setFlash] = useState<{ midi: number; kind: 'correct' | 'wrong' } | null>(null);
  const [hint, setHint] = useState(false);
  const input = useToolInput((e) => {
    if (done) return;
    if (!step.targets.includes(e.midi)) {
      wrong.current++;
      setHint(true);
      setFlash({ midi: e.midi, kind: 'wrong' });
      return;
    }
    setFlash({ midi: e.midi, kind: 'correct' });
    const next = new Set(found).add(e.midi);
    setFound(next);
    if (step.match === 'any' || next.size === step.targets.length) onDone(wrong.current);
  });
  return (
    <div className="grid gap-3">
      {step.match === 'all' && <p className="text-center text-lg font-bold" data-testid="found-count">Đã tìm {found.size}/{step.targets.length}</p>}
      <ToolKeyboard fit from={step.from} to={step.to} selected={null} second={null} held={new Set([...found, ...input.held])} flash={flash} labels={false} labelFor={() => ''} onPress={input.press} onRelease={input.release} heightClass="h-44" />
      <Hint text={step.hint} show={hint || !prefs.keyHint} />
      <DoneBadge done={done} />
    </div>
  );
}

function KeySeqStep({ step, onDone, done }: StepProps<'key-seq'>) {
  const prefs = useToolPrefs();
  const engine = useMemo(() => new PracticeEngine(step.sequence), [step.sequence]);
  const [, force] = useReducer((x: number) => x + 1, 0);
  const [flash, setFlash] = useState<{ midi: number; kind: 'correct' | 'wrong' } | null>(null);
  const player = useToolPlayer();
  const input = useToolInput((e) => {
    if (done) return;
    const outcome = engine.handleNote(e.midi, e.time);
    if (outcome === 'ignored') return;
    setFlash({ midi: e.midi, kind: outcome === 'wrong' ? 'wrong' : 'correct' });
    force();
    if (outcome === 'finished') onDone(engine.getState().wrong);
  });
  const s = engine.getState();
  const idx = s.status === 'finished' ? s.expected.length : s.index;
  const expected = s.status === 'finished' ? null : s.expected[s.index];
  const listen = () => player.play(step.sequence.map((midi, i) => ({ index: i, midi, startBeat: i, beats: 1 })), 80);
  return (
    <div className="grid gap-3">
      {step.staff && (
        <div className="rounded-2xl bg-white/90 p-2 dark:bg-slate-800/90">
          <NoteStaff clef="treble" width={Math.max(240, 70 * step.sequence.length + 80)} notes={step.sequence.map((midi, i) => ({ id: `n${i}`, note: { midi, duration: 'q', spelling: 'sharp' }, tone: i === idx ? 'current' : i < idx ? 'muted' : undefined }))} animate={false} className="h-44" />
        </div>
      )}
      <div className="flex items-center justify-center gap-3">
        {step.listen && <Button onClick={listen} data-testid="seq-listen">🔊 Nghe mẫu</Button>}
        <span className="text-lg font-bold" data-testid="seq-progress">{Math.min(idx, step.sequence.length)}/{step.sequence.length}</span>
      </div>
      <ToolKeyboard fit from={step.from} to={step.to} selected={step.lit && prefs.keyHint ? expected : null} held={input.held} flash={flash} labels={step.lit && prefs.keyLabels} onPress={input.press} onRelease={input.release} heightClass="h-40" />
      <Hint text={step.hint} show={s.wrong > 0} />
      <DoneBadge done={done} />
    </div>
  );
}

function StaffRevealStep({ onDone, done }: StepProps<'staff-reveal'>) {
  const [shown, setShown] = useState(0);
  const prefs = useToolPrefs();
  const lines = [4, 3, 2, 1, 0];
  const add = () => {
    setShown((n) => {
      if (n + 1 >= 5) onDone(0);
      return Math.min(5, n + 1);
    });
  };
  return (
    <div className="grid justify-items-center gap-3">
      <svg viewBox="0 0 320 130" className="w-full max-w-xl text-slate-900 dark:text-slate-100" data-testid="staff-reveal" role="img" aria-label={`Khuông nhạc: đã hiện ${shown} dòng kẻ`}>
        {lines.map((l, i) =>
          i >= 5 - shown ? (
            <g key={l} className={prefs.animation ? 'mi-reveal' : undefined} data-line={5 - l}>
              <line x1="30" x2="310" y1={20 + l * 22} y2={20 + l * 22} stroke="currentColor" strokeWidth="2" />
              <text x="4" y={26 + l * 22} fontSize="16" fontWeight="700" fill="currentColor">{5 - l}</text>
            </g>
          ) : null,
        )}
      </svg>
      <Button variant="primary" disabled={shown >= 5} onClick={add} data-testid="reveal-next">Hiện dòng tiếp theo ({shown}/5)</Button>
      <DoneBadge done={done} />
    </div>
  );
}

const INTERACTIVE_WINDOW = [-3, 11] as const;

function StaffTapStep({ step, onDone, done }: StepProps<'staff-tap'>) {
  const [round, setRound] = useState(0);
  const wrong = useRef(0);
  const [hint, setHint] = useState(false);
  const [bad, setBad] = useState(false);
  const r = step.rounds[Math.min(round, step.rounds.length - 1)];
  const tap = (e: React.MouseEvent) => {
    if (done) return;
    const zone = (e.target as Element).getAttribute?.('data-zone');
    if (zone === null) return;
    if (Number(zone) === staffTargetStep(r.target)) {
      setBad(false);
      setHint(false);
      if (round + 1 >= step.rounds.length) {
        setRound(round + 1);
        onDone(wrong.current);
      } else setRound(round + 1);
    } else {
      wrong.current++;
      setHint(true);
      setBad(true);
    }
  };
  return (
    <div className="grid gap-2">
      <p className="text-center text-2xl font-extrabold" data-testid="tap-prompt">{done ? 'Hoàn thành!' : r.prompt}</p>
      <div className={`rounded-2xl bg-white/90 p-2 dark:bg-slate-800/90 ${bad ? 'animate-shake' : ''}`} onClick={tap} data-testid="tap-area">
        <NoteStaff clef="treble" notes={[]} zones width={260} window={INTERACTIVE_WINDOW} className="h-80" animate={false} />
      </div>
      <Hint text={step.hint} show={hint} />
      <DoneBadge done={done} />
    </div>
  );
}

function StaffDragStep({ step, onDone, done }: StepProps<'staff-drag'>) {
  const prefs = useToolPrefs();
  const [round, setRound] = useState(0);
  const [pos, setPos] = useState(-1);
  const wrong = useRef(0);
  const [hint, setHint] = useState(false);
  const rendered = useRef<RenderedNoteStaff | null>(null);
  const dragging = useRef(false);
  const posRef = useRef(pos);
  posRef.current = pos;
  const clamp = (s: number) => Math.max(-2, Math.min(10, s));
  const r = step.rounds[Math.min(round, step.rounds.length - 1)];
  const check = () => {
    if (done) return;
    if (posRef.current === r.step) {
      setHint(false);
      setPos(-1);
      if (round + 1 >= step.rounds.length) {
        setRound(round + 1);
        onDone(wrong.current);
      } else setRound(round + 1);
    } else {
      wrong.current++;
      setHint(true);
    }
  };
  const fromEvent = (e: React.PointerEvent) => {
    const svg = rendered.current?.svg;
    const ctm = svg?.getScreenCTM();
    if (!svg || !ctm) return;
    const y = new DOMPoint(e.clientX, e.clientY).matrixTransform(ctm.inverse()).y;
    setPos(clamp(rendered.current!.stepFromY(y)));
  };
  useArrowKeys(!done, (a) => {
    if (a === 'up') setPos((p) => clamp(p + 1));
    if (a === 'down') setPos((p) => clamp(p - 1));
  });
  return (
    <div className="grid gap-2">
      <p className="text-center text-2xl font-extrabold" data-testid="drag-prompt">{done ? 'Hoàn thành!' : r.prompt}</p>
      <div
        className="touch-none rounded-2xl bg-white/90 p-2 dark:bg-slate-800/90"
        data-testid="drag-area"
        data-pos={pos}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture?.(e.pointerId);
          dragging.current = true;
          fromEvent(e);
        }}
        onPointerMove={(e) => dragging.current && fromEvent(e)}
        onPointerUp={() => {
          if (!dragging.current) return;
          dragging.current = false;
          check();
        }}
      >
        <NoteStaff clef={step.clef} notes={[{ id: 'n', note: { midi: midiAtStep(pos, step.clef), duration: 'w', spelling: 'sharp' }, tone: 'current' }]} width={260} window={INTERACTIVE_WINDOW} className="h-80" animate={prefs.animation} onReady={(x) => (rendered.current = x)} />
      </div>
      <div className="flex justify-center"><Button onClick={check} disabled={done} data-testid="drag-check">Chọn vị trí này</Button></div>
      <Hint text={step.hint} show={hint} />
      <DoneBadge done={done} />
    </div>
  );
}

function ExploreStep({ step, onDone, done }: StepProps<'explore'>) {
  const prefs = useToolPrefs();
  const [note, setNote] = useState<ToolNote>(step.start);
  const [counts, setCounts] = useState({ ups: 0, downs: 0, lefts: 0, rights: 0 });
  const onArrow = (a: Arrow) => {
    const r = applyArrow(note, a);
    if (!r.changed) return;
    setNote(r.note);
    const key = ({ up: 'ups', down: 'downs', left: 'lefts', right: 'rights' } as const)[a];
    const next = { ...counts, [key]: counts[key] + 1 };
    setCounts(next);
    if (!done && exploreGoalReached(step.goal, next)) onDone(0);
  };
  const g = step.goal;
  const chip = (label: string, n: number, need?: number) => (need ? <span className={`rounded-full px-3 py-1 font-bold ${n >= need ? 'bg-emerald-500 text-white' : 'bg-violet-100 dark:bg-slate-700'}`} key={label}>{label} {Math.min(n, need)}/{need}</span> : null);
  return (
    <ToolBench note={note} clef={step.clef} bpm={prefs.bpm} onArrow={onArrow} onPiano={(midi) => setNote((n) => ({ ...n, midi, spelling: 'sharp' }))}>
      <div className="flex flex-wrap justify-center gap-2" data-testid="explore-goal">
        {chip('↑', counts.ups, g.ups)}
        {chip('↓', counts.downs, g.downs)}
        {chip('←', counts.lefts, g.lefts)}
        {chip('→', counts.rights, g.rights)}
      </div>
      <DoneBadge done={done} />
    </ToolBench>
  );
}

function SetNoteStep({ step, onDone, done }: StepProps<'set-note'>) {
  const prefs = useToolPrefs();
  const [note, setNote] = useState<ToolNote>(step.start);
  const wrong = useRef(0);
  const [hint, setHint] = useState(false);
  const player = useToolPlayer();
  const [heard, setHeard] = useState(false);
  const target = step.target;
  const listen = () => {
    if (target.midi === undefined) return;
    if (player.play([{ index: 0, midi: target.midi, startBeat: 0, beats: target.duration ? DURATION_BEATS[target.duration] : 1 }], prefs.bpm)) setHeard(true);
  };
  const check = () => {
    if (setNoteReached(target, note)) onDone(wrong.current);
    else {
      wrong.current++;
      setHint(true);
    }
  };
  return (
    <ToolBench note={note} clef={step.clef} bpm={prefs.bpm} showName={!step.hidden || done} locked={done} onArrow={(a) => setNote((n) => applyArrow(n, a).note)} onPiano={done ? undefined : (midi) => setNote((n) => ({ ...n, midi, spelling: 'sharp' }))}>
      <div className="flex flex-wrap items-center justify-center gap-2">
        {step.hidden && <Button variant="primary" onClick={listen} data-testid="setnote-listen">🔊 Nghe mẫu</Button>}
        <Button variant={step.hidden ? 'secondary' : 'primary'} disabled={done || (step.hidden && !heard)} onClick={check} data-testid="setnote-check">Kiểm tra</Button>
      </div>
      <Hint text={step.hint} show={hint} />
      <DoneBadge done={done} />
    </ToolBench>
  );
}

function ClefCompareStep({ step, onDone, done }: StepProps<'clef-compare'>) {
  const prefs = useToolPrefs();
  const [clef, setClef] = useState<Clef>('treble');
  const [seen, setSeen] = useState<ReadonlySet<Clef>>(new Set(['treble']));
  const [i, setI] = useState(0);
  const player = useToolPlayer();
  const midi = step.midis[i];
  const note: ToolNote = { midi, duration: 'w', spelling: 'sharp' };
  const change = (c: Clef) => {
    setClef(c);
    const next = new Set(seen).add(c);
    setSeen(next);
    if (next.size === 2 && !done) onDone(0);
  };
  return (
    <div className="grid justify-items-center gap-3">
      <Segmented<Clef> value={clef} onChange={change} options={[{ value: 'treble', label: 'Khoá Sol' }, { value: 'bass', label: 'Khoá Fa' }]} />
      <div className="w-full max-w-lg rounded-2xl bg-white/90 p-2 dark:bg-slate-800/90" data-testid="clef-compare" data-clef={clef}>
        <NoteStaff clef={clef} notes={[{ id: 'n', note, tone: 'current' }]} animate={prefs.animation} className="h-56" />
      </div>
      <div className="flex flex-wrap gap-2">
        <Button onClick={() => player.play([{ index: 0, midi, startBeat: 0, beats: 2 }], 60)} data-testid="clef-listen">🔊 Nghe (âm không đổi)</Button>
        <Button onClick={() => setI((x) => (x + 1) % step.midis.length)} data-testid="clef-next-note">Đổi nốt khác</Button>
      </div>
      <DoneBadge done={done} />
    </div>
  );
}

function ChoiceStep({ step, onDone, done }: StepProps<'choice'>) {
  const wrong = useRef(0);
  const [hint, setHint] = useState(false);
  const [bad, setBad] = useState<number | null>(null);
  const player = useToolPlayer();
  const pick = (i: number) => {
    if (done) return;
    if (i === step.answer) onDone(wrong.current);
    else {
      wrong.current++;
      setHint(true);
      setBad(i);
    }
  };
  const cls = (i: number) => `min-h-14 rounded-2xl p-3 text-lg font-bold ring-2 transition-colors ${done && i === step.answer ? 'bg-emerald-500 text-white ring-emerald-500' : bad === i ? 'bg-rose-100 ring-rose-400 dark:bg-rose-900/40' : 'bg-white ring-violet-200 dark:bg-slate-800 dark:ring-violet-800'}`;
  return (
    <div className="grid gap-3">
      {step.illustration && <IllustrationView ill={step.illustration} id={`${step.id}-ill`} />}
      <div className={`grid gap-3 ${step.options.length === 3 ? 'sm:grid-cols-3' : 'sm:grid-cols-2'}`}>
        {step.options.map((o, i) => (
          <div key={o} className="grid gap-1.5">
            {step.optionSounds && <Button onClick={() => player.play([{ index: 0, midi: step.optionSounds![i], startBeat: 0, beats: 1.5 }], 60)} data-testid={`option-sound-${i}`}>🔊 Nghe</Button>}
            <button type="button" className={cls(i)} onClick={() => pick(i)} data-testid={`intro-choice-${i}`}>
              {step.optionImages ? <OptionImage ill={step.optionImages[i]} id={`${step.id}-${i}`} /> : o}
            </button>
          </div>
        ))}
      </div>
      <Hint text={step.hint} show={hint} />
      <DoneBadge done={done} />
    </div>
  );
}

export function IntroStepView(props: { step: IntroStep; onDone: (wrong: number) => void; done: boolean }) {
  const { step, onDone, done } = props;
  switch (step.kind) {
    case 'observe':
      return <ObserveStep step={step} onDone={onDone} done={done} />;
    case 'free-keys':
      return <FreeKeysStep step={step} onDone={onDone} done={done} />;
    case 'find-keys':
      return <FindKeysStep step={step} onDone={onDone} done={done} />;
    case 'key-seq':
      return <KeySeqStep step={step} onDone={onDone} done={done} />;
    case 'staff-reveal':
      return <StaffRevealStep step={step} onDone={onDone} done={done} />;
    case 'staff-tap':
      return <StaffTapStep step={step} onDone={onDone} done={done} />;
    case 'staff-drag':
      return <StaffDragStep step={step} onDone={onDone} done={done} />;
    case 'explore':
      return <ExploreStep step={step} onDone={onDone} done={done} />;
    case 'set-note':
      return <SetNoteStep step={step} onDone={onDone} done={done} />;
    case 'clef-compare':
      return <ClefCompareStep step={step} onDone={onDone} done={done} />;
    case 'choice':
      return <ChoiceStep step={step} onDone={onDone} done={done} />;
  }
}
