import { useRef, useState } from 'react';
import type { Clef } from '../../core/lessons/types';
import { CHALLENGE_KINDS, challengeStars, checkChallenge, makeChallenge, type Challenge } from '../../core/musicIntro/challenges';
import { EAR_LEVELS, EAR_LEVEL_LABEL, EAR_MODE_LABEL, canCheckEar, earAdvice, earHint, earTimeline, gradeEar, makeEarQuestion, recommendEarLevel, recordEar, topConfusions, type EarGrade, type EarLevel, type EarMode, type EarQuestion } from '../../core/musicIntro/earTraining';
import type { MelodyItem } from '../../core/musicIntro/melody';
import { applyArrow, noteInfo, type Arrow, type ToolNote } from '../../core/musicIntro/note';
import { soundOutput } from '../../core/audio/SoundOutput';
import { useToolPlayer } from '../../hooks/useToolAudio';
import { useMusicIntro } from '../../store/musicIntroStore';
import { Button, Segmented } from '../ui';
import { ReplayView } from './MelodyPanel';
import { ToolBench } from './ToolBench';
import { NoteStaff, SmallToggle, useToolPrefs } from './ToolParts';

const describe = (n: ToolNote, clef: Clef) => {
  const i = noteInfo(n, clef, 60);
  return `${i.vi} ${i.octave} (${i.intl}${i.octave}) – ${i.durationName.toLowerCase()}`;
};

/** Ô chọn từng nốt trong chuỗi (nghe chuỗi, tạo giai điệu theo yêu cầu). */
function SlotStaff({ slots, selected, clef, onSelect, animate }: { slots: readonly ToolNote[]; selected: number; clef: Clef; onSelect: (i: number) => void; animate: boolean }) {
  return (
    <div>
      <NoteStaff clef={clef} width={Math.max(260, 110 * slots.length)} notes={slots.map((note, i) => ({ id: `s${i}`, note, tone: i === selected ? 'current' : 'muted' }))} animate={animate} className="h-60" />
      <div className="mt-1 flex flex-wrap justify-center gap-2" role="group" aria-label="Chọn nốt trong chuỗi">
        {slots.map((_, i) => (
          <SmallToggle key={i} on={i === selected} onClick={() => onSelect(i)} testId={`slot-${i}`}>Nốt {i + 1}</SmallToggle>
        ))}
      </div>
    </div>
  );
}

export function EarPanel({ arrowsEnabled }: { arrowsEnabled: boolean }) {
  const prefs = useToolPrefs();
  const ear = useMusicIntro((s) => s.progress.ear);
  const mutate = useMusicIntro((s) => s.mutate);
  const recordSkill = useMusicIntro((s) => s.recordSkill);
  const player = useToolPlayer();
  const [mode, setMode] = useState<EarMode>('pitch');
  const [level, setLevel] = useState<EarLevel>(() => recommendEarLevel(ear, 'easy'));
  const spec = EAR_LEVELS[level];
  const [nonce, setNonce] = useState(0);
  const [q, setQ] = useState<EarQuestion>(() => makeEarQuestion('pitch', level, Math.random));
  const [slots, setSlots] = useState<ToolNote[]>(() => [q.start]);
  const [slot, setSlot] = useState(0);
  const [plays, setPlays] = useState(0);
  const [attempts, setAttempts] = useState(0);
  const [hintsUsed, setHintsUsed] = useState(0);
  const [hint, setHint] = useState<string | null>(null);
  const [grade, setGrade] = useState<EarGrade | null>(null);
  const [audioOk, setAudioOk] = useState(soundOutput.isSupported());
  const [clicks, setClicks] = useState(spec.clicks);

  const start = (m: EarMode, l: EarLevel) => {
    const nq = makeEarQuestion(m, l, Math.random);
    player.stop();
    setQ(nq);
    setSlots(nq.target.map(() => nq.start));
    setSlot(0);
    setPlays(0);
    setAttempts(0);
    setHintsUsed(0);
    setHint(null);
    setGrade(null);
    setClicks(EAR_LEVELS[l].clicks);
    setNonce((n) => n + 1);
  };
  const listen = () => {
    const ok = player.play(earTimeline(q), prefs.bpm, { clicks });
    setAudioOk(ok);
    if (ok) setPlays((p) => p + 1);
  };
  const check = () => {
    if (!canCheckEar(plays, audioOk)) return;
    const g = gradeEar(q, slots);
    const tries = attempts + 1;
    setAttempts(tries);
    setGrade(g);
    if (!g.correct && tries < 3) return;
    mutate((p) => ({ ...p, ear: recordEar(p.ear, g, { replays: Math.max(0, plays - 1), attempts: tries, at: Date.now() }) }));
    if (g.pitchCorrect !== null) recordSkill('ear-pitch', g.pitchHits / g.total);
    if (g.durationCorrect !== null) recordSkill('ear-duration', g.durationHits / g.total);
  };
  const finished = !!grade && (grade.correct || attempts >= 3);
  const next = () => {
    const l = recommendEarLevel(ear, level);
    setLevel(l);
    start(mode, l);
  };
  const clef: Clef = 'treble';
  const note = slots[slot];
  const edit = (fn: (n: ToolNote) => ToolNote) => {
    setGrade(null);
    setSlots((s) => s.map((n, i) => (i === slot ? fn(n) : n)));
  };
  const onArrow = (a: Arrow) => {
    // Câu chỉ hỏi một tiêu chí: mũi tên của tiêu chí kia không có tác dụng (tránh tưởng nhầm là được chấm).
    if (mode === 'pitch' && (a === 'left' || a === 'right')) return;
    if (mode === 'duration' && (a === 'up' || a === 'down')) return;
    edit((n) => applyArrow(n, a).note);
  };

  return (
    <ToolBench
      key={nonce}
      note={note}
      clef={clef}
      bpm={prefs.bpm}
      showName={spec.showNames || finished}
      locked={finished}
      arrowsEnabled={arrowsEnabled}
      onArrow={onArrow}
      onPiano={finished || mode === 'duration' ? undefined : (midi) => edit((n) => ({ ...n, midi, spelling: 'sharp' }))}
      staff={q.mode === 'sequence' ? <SlotStaff slots={slots} selected={slot} clef={clef} onSelect={setSlot} animate={prefs.animation} /> : undefined}
    >
      <div className="grid gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <Segmented<EarMode>
            value={mode}
            onChange={(m) => {
              setMode(m);
              start(m, level);
            }}
            options={(Object.keys(EAR_MODE_LABEL) as EarMode[]).filter((m) => m !== 'sequence' || level === 'hard').map((m) => ({ value: m, label: EAR_MODE_LABEL[m] }))}
          />
          <Segmented<EarLevel>
            value={level}
            onChange={(l) => {
              const m = l === 'hard' ? mode : mode === 'sequence' ? 'pitch' : mode;
              setLevel(l);
              setMode(m);
              start(m, l);
            }}
            options={(Object.keys(EAR_LEVEL_LABEL) as EarLevel[]).map((l) => ({ value: l, label: EAR_LEVEL_LABEL[l] }))}
          />
          <SmallToggle on={clicks} onClick={() => setClicks((c) => !c)} testId="ear-clicks">Đếm phách</SmallToggle>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="primary" onClick={listen} data-testid="ear-listen">🔊 Nghe mẫu{plays > 0 ? ` (${plays})` : ''}</Button>
          <Button disabled={!canCheckEar(plays, audioOk) || finished} onClick={check} data-testid="ear-check">Kiểm tra</Button>
          {hintsUsed < spec.hints && !finished && (
            <Button
              variant="ghost"
              onClick={() => {
                setHint(earHint(q, hintsUsed));
                setHintsUsed((h) => h + 1);
              }}
              data-testid="ear-hint"
            >
              Gợi ý
            </Button>
          )}
          {finished && <Button variant="primary" onClick={next} data-testid="ear-next">Câu tiếp theo</Button>}
        </div>
        {!audioOk && <p role="alert" className="font-semibold text-amber-700 dark:text-amber-300" data-testid="ear-no-audio">Chưa phát được âm thanh trên thiết bị này. Câu này sẽ không tính điểm.</p>}
        {hint && <p data-testid="ear-hint-text">{hint}</p>}
        {grade && (
          <div className={`rounded-xl p-3 font-semibold ${grade.correct ? 'bg-emerald-100 text-emerald-900 dark:bg-emerald-900/40 dark:text-emerald-100' : 'bg-amber-100 text-amber-900 dark:bg-amber-900/40 dark:text-amber-100'}`} role="status" data-testid="ear-result">
            <p>{grade.correct ? 'Chính xác!' : finished ? 'Xem đáp án nhé:' : 'Chưa khớp, nghe lại rồi thử tiếp nhé.'}</p>
            {grade.pitchCorrect !== null && <p>Cao độ: {grade.pitchCorrect ? 'đúng' : 'chưa đúng'}</p>}
            {grade.durationCorrect !== null && <p>Trường độ: {grade.durationCorrect ? 'đúng' : 'chưa đúng'}</p>}
            {finished && !grade.correct && <p data-testid="ear-answer">{q.target.map((t) => describe(t, clef)).join(' → ')}</p>}
          </div>
        )}
        <div className="rounded-xl bg-white/90 p-3 text-sm dark:bg-slate-800/90" data-testid="ear-stats">
          <p className="font-semibold">Đúng {ear.correct}/{ear.questions} · Nghe lại {ear.replays} lần · Thử {ear.attempts} lượt{ear.pitchTotal ? ` · Cao độ ${Math.round((ear.pitchRight / ear.pitchTotal) * 100)}%` : ''}{ear.durationTotal ? ` · Trường độ ${Math.round((ear.durationRight / ear.durationTotal) * 100)}%` : ''}</p>
          {topConfusions(ear).length > 0 && <p>Hay nhầm: {topConfusions(ear).map((c) => c.pair.replace('>', ' → ')).join(', ')}</p>}
          <p>{earAdvice(ear)}</p>
        </div>
      </div>
    </ToolBench>
  );
}

const toItems = (ns: readonly ToolNote[]): MelodyItem[] => ns.map((n, i) => ({ id: `c${i}`, midi: n.midi, duration: n.duration, spelling: n.spelling }));

export function ChallengePanel({ arrowsEnabled }: { arrowsEnabled: boolean }) {
  const prefs = useToolPrefs();
  const stars = useMusicIntro((s) => s.progress.challengeStars);
  const mutate = useMusicIntro((s) => s.mutate);
  const recordSkill = useMusicIntro((s) => s.recordSkill);
  const player = useToolPlayer();
  const [kindIdx, setKindIdx] = useState(0);
  const [c, setC] = useState<Challenge>(() => makeChallenge(CHALLENGE_KINDS[0], Math.random));
  const [a, setA] = useState(c.a);
  const [b, setB] = useState(c.b);
  const [slots, setSlots] = useState<ToolNote[]>(() => c.target.map(() => c.a));
  const [slot, setSlot] = useState(0);
  const [wrong, setWrong] = useState(0);
  const [hintsUsed, setHintsUsed] = useState(0);
  const [done, setDone] = useState<number | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [nonce, setNonce] = useState(0);
  const finishedOnce = useRef(false);

  const load = (idx: number) => {
    const nc = makeChallenge(CHALLENGE_KINDS[idx], Math.random);
    player.stop();
    finishedOnce.current = false;
    setKindIdx(idx);
    setC(nc);
    setA(nc.a);
    setB(nc.b);
    setSlots(nc.target.map(() => nc.a));
    setSlot(0);
    setWrong(0);
    setHintsUsed(0);
    setDone(null);
    setMsg(null);
    setNonce((n) => n + 1);
  };
  const succeed = () => {
    if (finishedOnce.current) return;
    finishedOnce.current = true;
    const s = challengeStars(wrong, hintsUsed);
    setDone(s);
    setMsg(null);
    mutate((p) => ({ ...p, challengeStars: { ...p.challengeStars, [c.kind]: Math.max(p.challengeStars[c.kind] ?? 0, s) } }));
    if (c.kind === 'build-three') recordSkill('compose', s / 3);
    if (c.kind === 'play-melody') recordSkill('replay', s / 3);
  };
  const check = () => {
    if (checkChallenge(c, { a, b, slots })) succeed();
    else {
      setWrong((w) => w + 1);
      setMsg(c.hints[Math.min(wrong, c.hints.length - 1)]);
    }
  };
  const arrow = (ar: Arrow) => {
    if (c.layout === 'pair') setB((n) => (n ? applyArrow(n, ar).note : n));
    else if (c.layout === 'slots') setSlots((s) => s.map((n, i) => (i === slot ? applyArrow(n, ar).note : n)));
    else setA((n) => applyArrow(n, ar).note);
  };
  const piano = (midi: number) => {
    if (c.layout === 'pair') setB((n) => (n ? { ...n, midi, spelling: 'sharp' } : n));
    else if (c.layout === 'slots') setSlots((s) => s.map((n, i) => (i === slot ? { ...n, midi, spelling: 'sharp' } : n)));
    else setA((n) => ({ ...n, midi, spelling: 'sharp' }));
  };
  const clef: Clef = 'treble';
  const activeNote = c.layout === 'pair' ? (b as ToolNote) : c.layout === 'slots' ? slots[slot] : a;
  const header = (
    <div className="flex flex-wrap items-center gap-2">
      <span className={`rounded-full px-3 py-1 text-xs font-bold ${c.goal === 'practice' ? 'bg-sky-100 text-sky-900 dark:bg-sky-900/50 dark:text-sky-100' : 'bg-violet-100 text-violet-900 dark:bg-violet-900/50 dark:text-violet-100'}`} data-testid="challenge-goal">{c.goal === 'practice' ? 'Luyện đàn' : 'Lý thuyết'}</span>
      <h2 className="flex-1 text-xl font-extrabold" data-testid="challenge-prompt">{c.prompt}</h2>
      <span className="text-sm font-semibold" data-testid="challenge-counter">Nhiệm vụ {kindIdx + 1}/{CHALLENGE_KINDS.length} · {'★'.repeat(stars[c.kind] ?? 0) || 'chưa có sao'}</span>
    </div>
  );
  const footer = (
    <div className="grid gap-2">
      <div className="flex flex-wrap gap-2">
        {c.layout === 'ear' && <Button variant="primary" onClick={() => player.play([{ index: 0, midi: c.target[0].midi, startBeat: 0, beats: 1 }], prefs.bpm)} data-testid="challenge-listen">🔊 Nghe mẫu</Button>}
        {c.layout !== 'play' && done === null && <Button variant="primary" onClick={check} data-testid="challenge-check">Kiểm tra</Button>}
        {done === null && hintsUsed < c.hints.length && (
          <Button
            variant="ghost"
            onClick={() => {
              setMsg(c.hints[hintsUsed]);
              setHintsUsed((h) => h + 1);
            }}
            data-testid="challenge-hint"
          >
            Gợi ý
          </Button>
        )}
        {done !== null && <Button variant="primary" onClick={() => load((kindIdx + 1) % CHALLENGE_KINDS.length)} data-testid="challenge-next">Nhiệm vụ tiếp theo</Button>}
        <Button variant="ghost" onClick={() => load(kindIdx)} data-testid="challenge-retry">Đổi câu khác</Button>
      </div>
      {msg && <p role="status" data-testid="challenge-hint-text">{msg}</p>}
      {done !== null && <p role="status" className="rounded-xl bg-emerald-100 p-3 text-center text-xl font-bold text-emerald-900 dark:bg-emerald-900/40 dark:text-emerald-100" data-testid="challenge-done">{'★'.repeat(done)} Hoàn thành!</p>}
    </div>
  );
  if (c.layout === 'play') {
    return (
      <div className="grid gap-3" key={nonce}>
        {header}
        <ReplayView items={toItems(c.target)} bpm={prefs.bpm} clef={clef} onDone={succeed} />
        {footer}
      </div>
    );
  }
  return (
    <div className="grid gap-3">
      {header}
      <ToolBench
        key={nonce}
        note={activeNote}
        other={c.layout === 'pair' ? { note: a, label: 'A', activeLabel: 'B' } : null}
        clef={clef}
        bpm={prefs.bpm}
        locked={done !== null}
        arrowsEnabled={arrowsEnabled}
        onArrow={arrow}
        onPiano={done !== null ? undefined : piano}
        staff={c.layout === 'slots' ? <SlotStaff slots={slots} selected={slot} clef={clef} onSelect={setSlot} animate={prefs.animation} /> : undefined}
      >
        {footer}
      </ToolBench>
    </div>
  );
}
