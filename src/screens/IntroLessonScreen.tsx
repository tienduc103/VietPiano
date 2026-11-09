import { useEffect, useRef, useState } from 'react';
import { IntroStepView } from '../components/musicIntro/IntroSteps';
import { PrefsDialog, useToolPrefs } from '../components/musicIntro/ToolParts';
import { InputSourceBar } from '../components/curriculum/common';
import { Button, Icon } from '../components/ui';
import { VoiceBar } from '../components/VoiceBar';
import { findIntroLesson, FINAL_LESSON_ID, scoredStepIds, type IntroLesson, type IntroStep } from '../core/musicIntro/chapter';
import { attemptScore, lessonPercent, PASS_PERCENT } from '../core/musicIntro/progress';
import { phrases } from '../core/voice/phrases';
import { useUiMode } from '../hooks/useUiMode';
import { useVoiceCue, useVoiceScope } from '../hooks/useVoiceTeacher';
import { useApp } from '../store/appStore';
import { useMusicIntro } from '../store/musicIntroStore';

interface Props {
  lessonId: string;
  /** Làm bài 0.7 như bài kiểm tra đầu vào: không ghi đè tiến độ bài học. */
  placement?: boolean;
}

/** Trình chạy bài học chương 0: mỗi màn MỘT nội dung; quay lại, bỏ qua lời giảng, tiếp tục từ bước đang học. */
export function IntroLessonScreen({ lessonId, placement }: Props) {
  const lesson = findIntroLesson(lessonId);
  const navigate = useApp((s) => s.navigate);
  if (!lesson) {
    return (
      <div className="grid h-full place-items-center">
        <Button onClick={() => navigate({ name: 'music-intro' })}>Bài học không tồn tại — quay lại</Button>
      </div>
    );
  }
  return <Player key={lesson.id + String(placement)} lesson={lesson} placement={!!placement} />;
}

function Player({ lesson, placement }: { lesson: IntroLesson; placement: boolean }) {
  const navigate = useApp((s) => s.navigate);
  const record = useMusicIntro((s) => s.progress.lessons[lesson.id]);
  const updateLesson = useMusicIntro((s) => s.updateLesson);
  const recordSkill = useMusicIntro((s) => s.recordSkill);
  const mutate = useMusicIntro((s) => s.mutate);
  const prefs = useToolPrefs();
  const mode = useUiMode();
  const [index, setIndex] = useState(() => (placement || !record || record.completed ? 0 : Math.min(record.stepIndex, lesson.steps.length - 1)));
  // Đang học dở: khôi phục phần đã làm để "Tiếp tục" không mất điểm; học lại bài đã xong thì làm mới.
  const resuming = !placement && !!record && !record.completed;
  const [scores, setScores] = useState<Record<string, number>>(() => (resuming ? record.stepScores : {}));
  const [doneIds, setDoneIds] = useState<ReadonlySet<string>>(() => new Set(resuming ? record.completedSteps : []));
  const [finished, setFinished] = useState(false);
  const [prefsOpen, setPrefsOpen] = useState(false);
  const counted = useRef(false);
  const step: IntroStep = lesson.steps[index];
  const spoken = mode === 'kids' && step.kids ? step.kids : step.say;
  useVoiceScope();
  useVoiceCue(prefs.voice && !finished ? phrases.say(spoken) : null, `${lesson.id}:${step.id}:${finished}`, mode);

  useEffect(() => {
    if (placement) return;
    updateLesson(lesson.id, (r) => ({ ...r, stepIndex: index, lastAt: Date.now() }));
    // Lưu vị trí mỗi khi đổi bước.
  }, [index, placement, lesson.id, updateLesson]);

  const done = step.kind === 'observe' || doneIds.has(step.id);
  const onDone = (wrong: number) => {
    setDoneIds((s) => new Set(s).add(step.id));
    if (step.skill) {
      const score = attemptScore(wrong);
      setScores((s) => ({ ...s, [step.id]: Math.max(s[step.id] ?? 0, score) }));
      recordSkill(step.skill, score);
      if (!placement) updateLesson(lesson.id, (r) => ({ ...r, stepScores: { ...r.stepScores, [step.id]: Math.max(r.stepScores[step.id] ?? 0, score) } }));
    }
    if (!placement) updateLesson(lesson.id, (r) => ({ ...r, completedSteps: [...new Set([...r.completedSteps, step.id])] }));
  };

  const finish = () => {
    if (counted.current) return;
    counted.current = true;
    const ids = scoredStepIds(lesson);
    const percent = lessonPercent(scores, ids);
    if (placement) {
      mutate((p) => ({ ...p, placement: { passed: percent >= PASS_PERCENT, score: percent, at: Date.now() } }));
    } else {
      const allDone = lesson.steps.every((s) => s.kind === 'observe' || doneIds.has(s.id));
      updateLesson(lesson.id, (r) => ({
        ...r,
        stepIndex: 0,
        attempts: r.attempts + 1,
        completed: r.completed || (allDone && (lesson.id !== FINAL_LESSON_ID || percent >= PASS_PERCENT)),
        completedSteps: [...new Set([...r.completedSteps, ...doneIds])],
        stepScores: { ...r.stepScores, ...scores },
        bestScore: Math.max(r.bestScore, percent),
        lastAt: Date.now(),
      }));
    }
    setFinished(true);
  };

  const next = () => {
    if (index + 1 >= lesson.steps.length) finish();
    else setIndex(index + 1);
  };

  if (finished) {
    const percent = lessonPercent(scores, scoredStepIds(lesson));
    const missing = lesson.steps.filter((s) => s.kind !== 'observe' && !doneIds.has(s.id)).length;
    const passed = percent >= PASS_PERCENT;
    return (
      <div className="grid h-full place-items-center overflow-y-auto p-6" data-testid="intro-result">
        <div className="grid w-full max-w-lg justify-items-center gap-3 rounded-3xl bg-white/95 p-6 text-center shadow-xl dark:bg-slate-800/95">
          <div className="text-5xl" aria-hidden>{passed ? '🎉' : '💪'}</div>
          <h1 className="text-2xl font-extrabold">{lesson.number} {lesson.title}</h1>
          <p className="text-4xl font-extrabold text-fuchsia-600 dark:text-fuchsia-300" data-testid="intro-score">{percent}%</p>
          <p data-testid="intro-result-text">
            {placement
              ? passed
                ? 'Bạn đã nắm kiến thức nhập môn. Có thể sang học từng nốt, các bài vẫn mở để xem lại bất cứ lúc nào.'
                : 'Chưa đạt 70%. Hãy học các bài trong chương trước nhé, không có gì phải vội.'
              : missing > 0
                ? `Còn ${missing} hoạt động chưa làm. Quay lại làm tiếp khi bạn sẵn sàng.`
                : passed
                  ? 'Làm tốt lắm!'
                  : 'Bạn có thể làm lại bất cứ lúc nào. Xem phần kỹ năng để biết nên ôn gì.'}
          </p>
          <div className="flex flex-wrap justify-center gap-2">
            <Button variant="primary" midiNav="forward" onClick={() => navigate({ name: 'music-intro' })} data-testid="intro-result-back">Về chương nhập môn</Button>
            <Button onClick={() => navigate({ name: 'note-tool' })} data-testid="intro-result-tool">Mở công cụ khám phá</Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="h-full overflow-y-auto" data-testid="intro-lesson">
      <div className="mx-auto max-w-5xl px-4 pt-[calc(0.75rem+env(safe-area-inset-top,0px)+var(--fullscreen-top-gap))] pb-24">
        <header className="flex flex-wrap items-center gap-2 pl-10">
          <Button variant="ghost" className="px-2" aria-label="Về chương nhập môn" onClick={() => navigate({ name: 'music-intro' })} data-testid="intro-exit">
            <Icon name="back" />
          </Button>
          <div className="min-w-0 flex-1">
            <div className="text-sm text-slate-500 dark:text-slate-400">{placement ? 'Kiểm tra đầu vào' : `Bài ${lesson.number} · ${lesson.title}`} · Bước {index + 1}/{lesson.steps.length}</div>
            <h1 className="text-2xl font-extrabold" data-testid="intro-step-title">{step.title}</h1>
          </div>
          <InputSourceBar />
          <Button onClick={() => setPrefsOpen(true)} aria-label="Tuỳ chọn hỗ trợ" data-testid="tool-prefs-open"><Icon name="settings" /></Button>
        </header>
        <div className="my-2 h-1.5 overflow-hidden rounded-full bg-violet-100 dark:bg-slate-700"><div className="h-full bg-fuchsia-500 transition-[width]" style={{ width: `${((index + 1) / lesson.steps.length) * 100}%` }} /></div>
        {prefs.captions && <p className={`mb-3 ${mode === 'kids' ? 'text-xl' : 'text-lg'} text-slate-700 dark:text-slate-200`} data-testid="intro-caption">{spoken}</p>}
        <VoiceBar mode={mode} />
        <IntroStepView key={`${step.id}`} step={step} onDone={onDone} done={done} />
      </div>
      <div className="fixed inset-x-0 bottom-0 z-10 flex justify-center gap-2 bg-gradient-to-t from-white/90 p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] dark:from-slate-900/90">
        <Button disabled={index === 0} onClick={() => setIndex(index - 1)} data-testid="intro-prev">← Quay lại</Button>
        {!done && <Button variant="ghost" onClick={next} data-testid="intro-skip">Bỏ qua bước này</Button>}
        <Button variant="primary" disabled={!done} onClick={next} data-testid="intro-next">{index + 1 >= lesson.steps.length ? 'Hoàn thành' : 'Tiếp →'}</Button>
      </div>
      {prefsOpen && <PrefsDialog onClose={() => setPrefsOpen(false)} />}
    </div>
  );
}
