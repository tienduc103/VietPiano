import { useEffect, useLayoutEffect, useMemo, useReducer, useRef, useState } from 'react';
import { renderScore, scoreFontsReady, type RenderedScore } from '../../core/score/ScoreRenderer';
import type { Clef, Duration } from '../../core/lessons/types';
import { createEditor, createMelody, fragmentsToLesson, layoutMelody, melodyReducer, melodyTimeline, type Melody, type MelodyItem } from '../../core/musicIntro/melody';
import { applyArrow, clampBpm, DEFAULT_NOTE, isBasicDuration, type ToolNote } from '../../core/musicIntro/note';
import { deleteMelody, duplicateMelody, loadDraft, loadMelodies, saveDraft, saveMelody } from '../../core/musicIntro/progress';
import { ReplayTracker, type ReplaySummary } from '../../core/musicIntro/replay';
import { useToolInput, useToolPlayer } from '../../hooks/useToolAudio';
import { useMusicIntro } from '../../store/musicIntroStore';
import { Button } from '../ui';
import { ClefPicker } from './ExplorePanels';
import { ToolBench } from './ToolBench';
import { BpmSlider, SmallToggle, ToolKeyboard, useToolPrefs } from './ToolParts';

/** h-72 (288 px) / chiều cao gốc 190 của khuông. */
const STAFF_SCALE = 1.5;

/** Khuông nhiều ô nhịp (dùng lại `renderScore`, có dấu nối) — chạm vào nốt để chọn. */
export function MelodyStaff({ items, clef, selected, active, onSelect }: { items: readonly MelodyItem[]; clef: Clef; selected: number | null; active?: number | null; onSelect?: (i: number | null) => void }) {
  const host = useRef<HTMLDivElement>(null);
  const scroller = useRef<HTMLDivElement>(null);
  const rendered = useRef<RenderedScore | null>(null);
  const fragments = useMemo(() => layoutMelody(items), [items]);
  const [version, setVersion] = useState(0);
  useLayoutEffect(() => {
    let alive = true;
    void scoreFontsReady().then(() => {
      if (!alive || !host.current) return;
      rendered.current = renderScore(host.current, fragmentsToLesson(fragments, { clef, timeSignature: [4, 4], bpm: 60 }), { showNames: false, labelStyle: 'solfege', showFingers: false });
      const svg = host.current.querySelector('svg');
      if (svg) svg.style.width = `${rendered.current.width * STAFF_SCALE}px`;
      setVersion((v) => v + 1);
    });
    return () => {
      alive = false;
    };
  }, [fragments, clef]);
  useEffect(() => {
    const r = rendered.current;
    if (!r) return;
    const focus = active ?? selected;
    r.noteElements.forEach((el, i) => {
      const item = fragments[i]?.itemIndex;
      el?.classList.toggle('is-current', item === focus && item !== undefined && item >= 0);
      el?.setAttribute('data-item', String(item ?? -1));
    });
    r.cursor.style.display = 'none';
    const at = fragments.findIndex((f) => f.itemIndex === focus);
    if (at >= 0 && scroller.current) {
      const x = r.noteCenters[at] * STAFF_SCALE;
      const el = scroller.current;
      if (x < el.scrollLeft + 40 || x > el.scrollLeft + el.clientWidth - 40) el.scrollTo({ left: x - el.clientWidth / 2 });
    }
  }, [active, selected, version, fragments]);

  const click = (e: React.MouseEvent) => {
    const r = rendered.current;
    const svg = host.current?.querySelector('svg');
    if (!r || !svg || !onSelect) return;
    const x = ((e.clientX - svg.getBoundingClientRect().left) / svg.getBoundingClientRect().width) * r.width;
    let best = -1;
    let dist = 30;
    r.noteCenters.forEach((c, i) => {
      if (Math.abs(c - x) < dist && fragments[i].itemIndex >= 0) {
        dist = Math.abs(c - x);
        best = fragments[i].itemIndex;
      }
    });
    onSelect(best >= 0 && best !== selected ? best : null);
  };
  return (
    <div ref={scroller} className="overflow-x-auto" data-testid="melody-staff" onClick={click}>
      <div ref={host} className="h-72 [&>svg]:h-full [&>svg]:max-w-none" />
    </div>
  );
}

function newId(): string {
  return `m${Date.now().toString(36)}${Math.floor(Math.random() * 1e6).toString(36)}`;
}

function formatDate(ms: number): string {
  return ms ? new Date(ms).toLocaleDateString('vi-VN') : '';
}

/** Chơi theo từng nốt bằng đàn: dùng Wait Mode của `PracticeEngine`, đo thời gian giữ phím khi nguồn có Note Off. */
export function ReplayView({ items, bpm, clef, onDone, onExit }: { items: readonly MelodyItem[]; bpm: number; clef: Clef; onDone?: (s: ReplaySummary) => void; onExit?: () => void }) {
  const prefs = useToolPrefs();
  const notes = useMemo(() => items.flatMap((it, itemIndex) => (it.midi === null ? [] : [{ midi: it.midi, duration: it.duration, itemIndex }])), [items]);
  const [nonce, setNonce] = useState(0);
  const tracker = useMemo(() => new ReplayTracker(notes, bpm), [notes, bpm, nonce]);
  const [, force] = useReducer((x: number) => x + 1, 0);
  const [flash, setFlash] = useState<{ midi: number; kind: 'correct' | 'wrong' } | null>(null);
  const [summary, setSummary] = useState<ReplaySummary | null>(null);
  const finishTried = useRef(false);
  const tryFinish = () => {
    if (!tracker.finished || summary || finishTried.current) return;
    finishTried.current = true;
    const s = tracker.summary();
    setSummary(s);
    onDone?.(s);
  };
  const input = useToolInput(
    (e) => {
      const outcome = tracker.noteOn(e.midi, e.time, e.source !== 'microphone');
      if (outcome === 'correct' || outcome === 'finished') setFlash({ midi: e.midi, kind: 'correct' });
      else if (outcome === 'wrong') setFlash({ midi: e.midi, kind: 'wrong' });
      force();
      if (outcome === 'finished' && e.source === 'microphone') tryFinish();
    },
    {
      onOff: (e) => {
        tracker.noteOff(e.midi, e.time);
        force();
        tryFinish();
      },
    },
  );
  const i = tracker.state.index;
  const expected = tracker.finished ? null : notes[i]?.midi;
  const v = i > 0 ? tracker.verdict(i - 1) : null;
  const restart = () => {
    finishTried.current = false;
    setSummary(null);
    setFlash(null);
    setNonce((n) => n + 1);
  };
  return (
    <div className="grid gap-3" data-testid="replay-view">
      <div className="rounded-2xl bg-white/90 p-3 dark:bg-slate-800/90">
        <MelodyStaff items={items} clef={clef} selected={null} active={tracker.finished ? null : (notes[i]?.itemIndex ?? null)} />
      </div>
      <p className="text-center text-lg font-bold" data-testid="replay-progress">Nốt {Math.min(i + 1, notes.length)}/{notes.length}</p>
      {v && <p className="text-center text-sm" data-testid="replay-duration-note">{v.ok ? 'Giữ phím vừa đúng độ dài.' : v.error === 'short' ? 'Nốt vừa rồi hơi ngắn, giữ lâu hơn nhé.' : 'Nốt vừa rồi hơi dài.'}</p>}
      <ToolKeyboard selected={prefs.keyHint ? (expected ?? null) : null} held={input.held} flash={flash} labels={prefs.keyLabels} onPress={input.press} onRelease={input.release} />
      {summary && (
        <div className="rounded-xl bg-emerald-100 p-3 text-center font-semibold text-emerald-900 dark:bg-emerald-900/40 dark:text-emerald-100" data-testid="replay-summary">
          Cao độ đúng {Math.round(summary.pitchAccuracy * 100)}% · Trường độ {summary.durationAccuracy === null ? 'không đo (micro không biết lúc thả phím)' : `đạt ${summary.durationOk}/${summary.measured} nốt`}
        </div>
      )}
      <div className="flex flex-wrap justify-center gap-2">
        <Button onClick={restart} data-testid="replay-restart">Chơi lại từ đầu</Button>
        {onExit && <Button onClick={onExit} data-testid="replay-exit">Về bộ soạn</Button>}
      </div>
    </div>
  );
}

export function MelodyPanel({ arrowsEnabled }: { arrowsEnabled: boolean }) {
  const prefs = useToolPrefs();
  const profileId = useMusicIntro((s) => s.profileId);
  const recordSkill = useMusicIntro((s) => s.recordSkill);
  const player = useToolPlayer();
  const initial = useMemo(() => loadDraft(profileId), [profileId]);
  const [editor, dispatch] = useReducer(melodyReducer, undefined, () => createEditor(initial?.items ?? []));
  const [melodyId, setMelodyId] = useState(initial?.id ?? newId());
  const [createdAt, setCreatedAt] = useState(initial?.createdAt ?? Date.now());
  const [name, setName] = useState(initial?.name ?? 'Giai điệu của tôi');
  const [bpm, setBpm] = useState(initial?.bpm ?? prefs.bpm);
  const [clef, setClef] = useState<Clef>(initial?.clef ?? 'treble');
  const [draft, setDraft] = useState<ToolNote>(DEFAULT_NOTE);
  const [restDuration, setRestDuration] = useState<Duration>('q');
  const [saved, setSaved] = useState<Melody[]>(() => loadMelodies(profileId));
  const [replay, setReplay] = useState(false);
  const [message, setMessage] = useState('');
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);
  const [nameFocus, setNameFocus] = useState(false);

  const melody = (): Melody => ({ ...createMelody({ id: melodyId, name: name.trim() || 'Giai điệu của tôi', items: editor.items, bpm, clef, createdAt, profileId }, Date.now()) });
  useEffect(() => {
    saveDraft(profileId, melody());
  }, [editor.items, name, bpm, clef]);

  const sel = editor.selected;
  const selectedItem = sel !== null ? editor.items[sel] : null;
  const benchNote: ToolNote = selectedItem
    ? { midi: selectedItem.midi ?? draft.midi, duration: isBasicDuration(selectedItem.duration) ? selectedItem.duration : 'q', spelling: selectedItem.spelling }
    : draft;

  const playing = player.current?.index ?? null;
  const litMidi = player.status !== 'idle' ? (player.current?.midi ?? null) : undefined;
  const play = () => {
    if (editor.items.length === 0) return;
    if (!player.play(melodyTimeline(editor.items), bpm, { clicks: prefs.clicks })) setMessage('Thiết bị này chưa phát được âm thanh.');
  };
  const save = () => {
    const m = melody();
    setSaved(saveMelody(profileId, m, Date.now()));
    setMessage(`Đã lưu "${m.name}".`);
    if (m.items.filter((i) => i.midi !== null).length >= 3) recordSkill('compose', 1);
  };
  const open = (m: Melody, id = m.id) => {
    player.stop();
    dispatch({ type: 'clear' });
    for (const it of m.items) {
      if (it.midi === null) dispatch({ type: 'add-rest', duration: it.duration });
      else dispatch({ type: 'add', note: { midi: it.midi, duration: isBasicDuration(it.duration) ? it.duration : 'q', spelling: it.spelling } });
    }
    setMelodyId(id);
    setCreatedAt(m.createdAt);
    setName(m.name);
    setBpm(m.bpm);
    setClef(m.clef);
    setMessage(`Đã mở "${m.name}".`);
  };
  const newMelody = () => {
    player.stop();
    dispatch({ type: 'clear' });
    setMelodyId(newId());
    setCreatedAt(Date.now());
    setName('Giai điệu của tôi');
    setMessage('');
  };

  if (replay) {
    return (
      <ReplayView
        items={editor.items}
        bpm={bpm}
        clef={clef}
        onDone={(s) => recordSkill('replay', (s.pitchAccuracy + (s.durationAccuracy ?? s.pitchAccuracy)) / 2)}
        onExit={() => setReplay(false)}
      />
    );
  }

  const noSel = sel === null;
  const hasNotes = editor.items.some((i) => i.midi !== null);
  return (
    <ToolBench
      note={benchNote}
      clef={clef}
      bpm={bpm}
      arrowsEnabled={arrowsEnabled && !nameFocus && player.status === 'idle'}
      litMidi={litMidi}
      staff={<MelodyStaff items={editor.items} clef={clef} selected={sel} active={playing} onSelect={(i) => dispatch({ type: 'select', index: i })} />}
      onArrow={(arrow) => {
        if (sel !== null) dispatch({ type: 'arrow', arrow, mode: 'natural' });
        else setDraft((n) => applyArrow(n, arrow).note);
      }}
      onPiano={(midi) => {
        if (sel !== null) dispatch({ type: 'set-pitch', midi, spelling: 'sharp' });
        else setDraft((n) => ({ ...n, midi, spelling: 'sharp' }));
      }}
    >
      <div className="grid gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="primary" onClick={() => dispatch({ type: 'add', note: benchNote })} data-testid="melody-add">＋ Thêm nốt</Button>
          <Button disabled={noSel} onClick={() => dispatch({ type: 'insert', note: draft, where: 'before' })} data-testid="melody-insert-before">Chèn trước</Button>
          <Button disabled={noSel} onClick={() => dispatch({ type: 'insert', note: draft, where: 'after' })} data-testid="melody-insert-after">Chèn sau</Button>
          <Button disabled={noSel} onClick={() => dispatch({ type: 'duplicate' })} data-testid="melody-duplicate">Sao chép nốt</Button>
          <Button disabled={noSel} onClick={() => dispatch({ type: 'remove' })} data-testid="melody-remove">Xoá nốt</Button>
          <Button disabled={noSel || sel === 0} onClick={() => dispatch({ type: 'move', dir: -1 })} aria-label="Đổi chỗ sang trái" data-testid="melody-move-left">◀ Đổi chỗ</Button>
          <Button disabled={noSel || sel === editor.items.length - 1} onClick={() => dispatch({ type: 'move', dir: 1 })} aria-label="Đổi chỗ sang phải" data-testid="melody-move-right">Đổi chỗ ▶</Button>
          <Button onClick={() => dispatch({ type: 'add-rest', duration: restDuration })} data-testid="melody-rest">𝄽 Thêm dấu lặng</Button>
          <select
            aria-label="Độ dài dấu lặng"
            value={restDuration}
            onChange={(e) => setRestDuration(e.target.value as Duration)}
            className="min-h-12 rounded-xl bg-white px-2 ring-1 ring-violet-200 dark:bg-slate-800 dark:ring-violet-800"
          >
            <option value="8">Móc đơn</option>
            <option value="q">Đen</option>
            <option value="h">Trắng</option>
            <option value="w">Tròn</option>
          </select>
          {!noSel && <Button variant="ghost" onClick={() => dispatch({ type: 'select', index: null })} data-testid="melody-deselect">Bỏ chọn</Button>}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button disabled={editor.past.length === 0} onClick={() => dispatch({ type: 'undo' })} data-testid="melody-undo">↶ Hoàn tác</Button>
          <Button disabled={editor.future.length === 0} onClick={() => dispatch({ type: 'redo' })} data-testid="melody-redo">↷ Làm lại</Button>
          {player.status === 'idle' && <Button variant="primary" disabled={editor.items.length === 0} onClick={play} data-testid="melody-play">▶ Phát giai điệu</Button>}
          {player.status === 'playing' && <Button onClick={player.pause} data-testid="melody-pause">⏸ Tạm dừng</Button>}
          {player.status === 'paused' && <Button variant="primary" onClick={player.resume} data-testid="melody-resume">▶ Tiếp tục</Button>}
          {player.status !== 'idle' && <Button onClick={player.stop} data-testid="melody-stop">⏹ Dừng</Button>}
          <Button disabled={!hasNotes} onClick={() => setReplay(true)} data-testid="melody-replay">🎹 Chơi lại bằng đàn</Button>
          <BpmSlider bpm={bpm} onChange={(v) => setBpm(clampBpm(v))} />
          <ClefPicker clef={clef} onChange={setClef} />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <input
            value={name}
            maxLength={60}
            onFocus={() => setNameFocus(true)}
            onBlur={() => setNameFocus(false)}
            onChange={(e) => setName(e.target.value)}
            aria-label="Tên giai điệu"
            data-testid="melody-name"
            className="min-h-12 min-w-56 flex-1 rounded-xl bg-white px-3 ring-1 ring-violet-200 dark:bg-slate-800 dark:ring-violet-800"
          />
          <Button variant="primary" disabled={editor.items.length === 0} onClick={save} data-testid="melody-save">💾 Lưu</Button>
          <Button onClick={newMelody} data-testid="melody-new">Bài mới</Button>
        </div>
        {message && <p role="status" className="text-sm font-semibold" data-testid="melody-message">{message}</p>}
        {saved.length > 0 && (
          <section aria-label="Giai điệu đã lưu" className="grid gap-1.5 rounded-2xl bg-white/90 p-3 dark:bg-slate-800/90" data-testid="melody-saved">
            <h3 className="font-bold">Giai điệu đã lưu</h3>
            {saved.map((m) => (
              <div key={m.id} className="flex flex-wrap items-center gap-2" data-testid="melody-saved-row">
                <span className="min-w-0 flex-1 truncate font-semibold">{m.name} <span className="text-xs font-normal text-slate-500">{m.items.length} nốt · {formatDate(m.updatedAt)}</span></span>
                <Button onClick={() => open(m)} data-testid="melody-open">Mở</Button>
                <Button onClick={() => player.play(melodyTimeline(m.items), m.bpm, { clicks: prefs.clicks })} data-testid="melody-saved-play">Phát</Button>
                <Button onClick={() => setSaved(duplicateMelody(profileId, m.id, newId(), Date.now()))} data-testid="melody-saved-dup">Nhân bản</Button>
                {confirmDelete === m.id ? (
                  <SmallToggle on onClick={() => { setSaved(deleteMelody(profileId, m.id)); setConfirmDelete(null); }} testId="melody-delete-confirm">Xoá thật?</SmallToggle>
                ) : (
                  <Button variant="ghost" onClick={() => setConfirmDelete(m.id)} data-testid="melody-delete">Xoá</Button>
                )}
              </div>
            ))}
          </section>
        )}
      </div>
    </ToolBench>
  );
}
