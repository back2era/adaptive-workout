'use client';

import { Activity, AlertTriangle, ArrowRight, Check, ChevronDown, Clock3, Dumbbell, Repeat2, Timer, TrendingUp } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { catalog, planHasProtectionConflict } from '../data/catalog';
import { dayKindLabels } from '../domain/labels';
import { getProgressionAdvice } from '../domain/progression';
import type {
  SessionExercise,
  SetLog,
  Weekday,
  WorkoutSession,
} from '../domain/types';
import { useApp } from './app-provider';
import { ExerciseDemo } from './exercise-demo';
import { ActivityRings } from './fitness-rings';
import { emptySetFields, type SetDraftFields, WorkoutSetForm } from './workout-set-form';

const exercisesById = new Map(catalog.exercises.map((exercise) => [exercise.id, exercise]));
const weekdayNames = {
  zh: ['周一', '周二', '周三', '周四', '周五', '周六', '周日'],
  en: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'],
};

type PainReport = {
  safetyEventId: string;
  sessionId: string;
  endedAt: string;
  set: SetLog | null;
};

function getActualLoad(mode: SessionExercise['mode'], fields: SetDraftFields): SetLog['load'] {
  if (mode === 'bodyweight') return { mode };
  if (mode === 'band') return { mode, label: fields.band.trim() || null };
  const grams = Math.round(Number(fields.kilograms) * 1000);
  if (fields.kilograms.trim() === '' || !Number.isFinite(grams) || grams < 0 || grams > 1_000_000) {
    return null;
  }
  return { mode, grams };
}

function optionalNumber(value: string, min: number, max: number): number | null {
  if (!value.trim()) return null;
  const parsed = Number(value);
  return Number.isInteger(parsed) && parsed >= min && parsed <= max ? parsed : null;
}

function defaultSetFields(
  activeExercise: SessionExercise | undefined,
  previousWorkSet: SetLog | undefined,
  hintGrams: number | null,
  lastReps: number | null | undefined,
): SetDraftFields {
  if (!activeExercise) return emptySetFields;
  const targetDefaultReps = Math.floor((activeExercise.reps[0] + activeExercise.reps[1]) / 2);
  const defaultReps = previousWorkSet?.reps ?? lastReps ?? targetDefaultReps;
  const bandLabel = previousWorkSet?.load?.mode === 'band' ? previousWorkSet.load.label ?? '' : '';
  return {
    kilograms: hintGrams !== null ? String(hintGrams / 1000) : '',
    band: bandLabel,
    reps: String(defaultReps),
    rir: previousWorkSet?.rir !== null && previousWorkSet?.rir !== undefined ? String(previousWorkSet.rir) : '',
    fatigue: '',
    notes: '',
    isWarmup: false,
  };
}

function formatRest(seconds: number) {
  const m = Math.floor(seconds / 60);
  const s = String(seconds % 60).padStart(2, '0');
  return `${String(m).padStart(2, '0')}:${s}`;
}

export function WorkoutScreen() {
  const { state, ready, error, pending, pendingSafetyId, readSafetyHold, holdSafety, clearSafetyHold, mutate, refresh, t } = useApp();
  const [requestedDay, setRequestedDay] = useState<number | null>(null);
  const [requestedCycle, setRequestedCycle] = useState<number | null>(null);
  const [localDay, setLocalDay] = useState<Weekday>(1);
  const [entry, setEntry] = useState<{ key: string; fields: SetDraftFields }>({ key: '', fields: emptySetFields });
  const [validationError, setValidationError] = useState(false);
  const [completedId, setCompletedId] = useState<string | null>(null);
  const [painConfirm, setPainConfirm] = useState(false);
  const [painReport, setPainReport] = useState<PainReport | null>(null);
  const [restTimer, setRestTimer] = useState<{ remaining: number; total: number } | null>(null);
  const paused = state.painPaused || pendingSafetyId !== null;

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const day = Number(params.get('day'));
    if (day >= 1 && day <= 7 && Number.isInteger(day)) setRequestedDay(day);
    const cycleNum = Number(params.get('cycle'));
    if (cycleNum >= 1 && cycleNum <= 7 && Number.isInteger(cycleNum)) setRequestedCycle(cycleNum);
    setLocalDay((new Date().getDay() || 7) as Weekday);
  }, []);

  useEffect(() => {
    if (!restTimer || restTimer.remaining <= 0) return;
    const timer = window.setInterval(() => {
      setRestTimer((current) => {
        if (!current || current.remaining <= 1) return null;
        return { ...current, remaining: current.remaining - 1 };
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [restTimer !== null]);

  const plan = state.plans.find((item) => item.id === state.activePlanId);
  const availableCycleDays = (plan?.cycle ?? []).filter((day) =>
    day.exercises.length > 0 && day.exercises.every((exercise) => exercisesById.has(exercise.exerciseId)),
  );
  const lastCompletedCycle = state.sessions
    .filter((s) => s.status === 'completed' && s.planId === plan?.id && s.cycleDayNumber)
    .sort((a, b) => b.startedAt.localeCompare(a.startedAt))[0]?.cycleDayNumber;
  const nextCycleNum = availableCycleDays.length > 0
    ? (lastCompletedCycle ? (lastCompletedCycle % availableCycleDays.length) + 1 : 1)
    : null;
  const selectedCycleDay = availableCycleDays.find((c) => c.dayNumber === requestedCycle)
    ?? availableCycleDays.find((c) => c.dayNumber === nextCycleNum)
    ?? availableCycleDays[0];

  const availableDays = (plan?.days ?? []).filter((day) =>
    day.exercises.length > 0 && day.exercises.every((exercise) => exercisesById.has(exercise.exerciseId)),
  );
  const nextDay = [...availableDays].sort(
    (a, b) => ((a.weekday - localDay + 7) % 7) - ((b.weekday - localDay + 7) % 7),
  )[0];
  const selectedDay = availableDays.find((day) => day.weekday === requestedDay) ?? nextDay;
  const chosenPrestart = selectedCycleDay
    ? {
        exercises: selectedCycleDay.exercises,
        estimatedSeconds: selectedCycleDay.estimatedSeconds,
        weekday: localDay,
        cycleDayNumber: selectedCycleDay.dayNumber,
      }
    : selectedDay
      ? {
          exercises: selectedDay.exercises,
          estimatedSeconds: selectedDay.estimatedSeconds,
          weekday: selectedDay.weekday,
          cycleDayNumber: undefined,
        }
      : null;

  const session = state.sessions.find((item) => item.status === 'inProgress');
  const sessionPlan = session ? state.plans.find((item) => item.id === session.planId) : plan;
  const protectionConflict = sessionPlan ? planHasProtectionConflict(session
    ? { profile: sessionPlan.profile, days: [session] }
    : sessionPlan) : false;
  const savedWorkSets = (exerciseId: string) =>
    session?.sets.filter((set) => set.exerciseId === exerciseId && !set.isWarmup).length ?? 0;
  const totalLoggedForExercise = (exerciseId: string) =>
    session?.sets.filter((set) => set.exerciseId === exerciseId).length ?? 0;

  const activeExercise = session?.exercises.find((exercise) => savedWorkSets(exercise.exerciseId) < exercise.sets);
  const setIndex = activeExercise ? savedWorkSets(activeExercise.exerciseId) + 1 : 0;
  const logIndex = activeExercise ? totalLoggedForExercise(activeExercise.exerciseId) + 1 : 0;
  const entryKey = session && activeExercise ? [session.id, activeExercise.exerciseId, logIndex].join(':') : '';

  const previousWorkSet = activeExercise
    ? session?.sets.slice().reverse().find((set) => set.exerciseId === activeExercise.exerciseId && !set.isWarmup && set.status === 'completed')
    : undefined;
  const previousLoad = activeExercise
    ? session?.sets.slice().reverse().find((set) => set.exerciseId === activeExercise.exerciseId && !set.isWarmup && set.load)?.load
    : null;
  const previousGrams = previousLoad && 'grams' in previousLoad ? previousLoad.grams : null;
  const activeDetails = activeExercise ? exercisesById.get(activeExercise.exerciseId) : null;
  const progression = activeExercise && activeDetails
    ? getProgressionAdvice(activeExercise.exerciseId, activeExercise, activeDetails.mode, state.sessions)
    : null;
  const hintGrams = previousGrams ?? progression?.suggestedGrams ?? activeExercise?.initialLoadGrams ?? null;
  const defaultFields = defaultSetFields(activeExercise, previousWorkSet, hintGrams, progression?.lastReps);
  const fields = entry.key === entryKey ? entry.fields : defaultFields;
  const names = weekdayNames[state.locale];

  async function startWorkout() {
    if (!plan || !chosenPrestart || pending || paused || readSafetyHold() || session || protectionConflict) return;
    const training: WorkoutSession = {
      id: globalThis.crypto.randomUUID(),
      planId: plan.id,
      planRevision: plan.revision,
      weekday: chosenPrestart.weekday,
      ...(chosenPrestart.cycleDayNumber ? { cycleDayNumber: chosenPrestart.cycleDayNumber } : {}),
      startedAt: new Date().toISOString(),
      endedAt: null,
      status: 'inProgress',
      pain: false,
      exercises: chosenPrestart.exercises.map((prescription) => {
        const exercise = exercisesById.get(prescription.exerciseId);
        return {
          ...structuredClone(prescription),
          planExerciseId: prescription.exerciseId,
          name: exercise?.name ?? { zh: prescription.exerciseId, en: prescription.exerciseId },
          mode: exercise?.mode ?? 'bodyweight',
          unilateral: exercise?.unilateral ?? false,
        };
      }),
      sets: [],
    };
    await mutate((current) => {
      if (current.painPaused || readSafetyHold() || current.activePlanId !== plan.id || current.sessions.some((item) => item.status === 'inProgress')) {
        return current;
      }
      return { ...current, sessions: [...current.sessions, training] };
    });
  }

  async function recordSet(status: 'completed' | 'skipped') {
    if (!session || !activeExercise || pending || paused || readSafetyHold() || painConfirm || protectionConflict) return;
    const actualLoad = getActualLoad(activeExercise.mode, fields);
    const reps = optionalNumber(fields.reps, 1, 100);
    if (status === 'completed' && (reps === null || actualLoad === null)) {
      setValidationError(true);
      return;
    }
    const log: SetLog = {
      exerciseId: activeExercise.exerciseId,
      setIndex: logIndex,
      load: status === 'skipped' ? null : actualLoad,
      reps: status === 'skipped' ? null : reps,
      rir: status === 'skipped' ? null : optionalNumber(fields.rir, 0, 5),
      fatigue: optionalNumber(fields.fatigue, 1, 5),
      notes: fields.notes.trim(),
      status,
      ...(fields.isWarmup && status === 'completed' ? { isWarmup: true } : {}),
    };
    const restDuration = fields.isWarmup ? 45 : activeExercise.restSeconds;
    const saved = await mutate((current) => current.painPaused || readSafetyHold() ? current : ({
      ...current,
      sessions: current.sessions.map((item) =>
        item.id === session.id && item.status === 'inProgress' &&
        !item.sets.some((set) => set.exerciseId === log.exerciseId && set.setIndex === log.setIndex)
          ? { ...item, sets: [...item.sets, log] }
          : item,
      ),
    }));
    if (saved) {
      setValidationError(false);
      if (status === 'completed' && restDuration > 0) {
        setRestTimer({ remaining: restDuration, total: restDuration });
      } else {
        setRestTimer(null);
      }
    }
  }

  async function selectSubstitute(exerciseId: string) {
    if (!session || !activeExercise || setIndex !== 1 || pending || paused || readSafetyHold() || painConfirm || protectionConflict) return;
    const prescription = activeExercise.substitutes.find((item) => item.exerciseId === exerciseId);
    const substitute = exercisesById.get(exerciseId);
    if (!prescription || !substitute || session.exercises.some((item) => item.exerciseId === exerciseId)) return;

    const { substitutes, name, mode, unilateral, planExerciseId, ...original } = activeExercise;
    const replacement: SessionExercise = {
      ...prescription,
      name: substitute.name,
      mode: substitute.mode,
      unilateral: substitute.unilateral,
      planExerciseId,
      substitutes: [
        ...substitutes.filter((item) => item.exerciseId !== exerciseId),
        original,
      ],
    };
    const saved = await mutate((current) => current.painPaused || readSafetyHold() ? current : ({
      ...current,
      sessions: current.sessions.map((item) => item.id === session.id && item.status === 'inProgress'
        ? { ...item, exercises: item.exercises.map((exercise) => exercise.planExerciseId === planExerciseId ? replacement : exercise) }
        : item),
    }));
    if (saved) setValidationError(false);
  }

  async function finishWorkout(pain: boolean) {
    if (pending || (!pain && (!session || paused || readSafetyHold() || painConfirm))) return;
    const endedAt = new Date().toISOString();
    const stoppedSet: SetLog | null = pain && activeExercise
      ? {
          exerciseId: activeExercise.exerciseId,
          setIndex: logIndex,
          load: getActualLoad(activeExercise.mode, fields),
          reps: optionalNumber(fields.reps, 0, 100),
          rir: optionalNumber(fields.rir, 0, 5),
          fatigue: optionalNumber(fields.fatigue, 1, 5),
          notes: fields.notes.trim(),
          status: 'stopped',
        }
      : null;
    const report = pain
      ? painReport ?? (session ? { safetyEventId: holdSafety(), sessionId: session.id, endedAt, set: stoppedSet } : null)
      : null;
    if (pain && !report) return;
    if (report) setPainReport(report);
    const sessionId = report?.sessionId ?? session?.id;

    const saved = await mutate((current) => ({
      ...current,
      painPaused: current.painPaused || pain,
      safetyEventId: report?.safetyEventId ?? current.safetyEventId,
      sessions: current.sessions.map((item) => {
        if (item.id !== sessionId || (!report && item.status !== 'inProgress')) return item;
        const stoppedLog = report?.set;
        const sets = stoppedLog && item.exercises.some((exercise) => exercise.exerciseId === stoppedLog.exerciseId) &&
          !item.sets.some((set) => set.exerciseId === stoppedLog.exerciseId && set.setIndex === stoppedLog.setIndex)
          ? [...item.sets, stoppedLog]
          : item.sets;
        return {
          ...item,
          endedAt: item.endedAt ?? report?.endedAt ?? endedAt,
          status: pain || !sets.some((set) => set.status === 'completed') ? 'stopped' : 'completed',
          pain,
          sets,
        };
      }),
    }));
    if (saved) {
      setRestTimer(null);
      if (report) clearSafetyHold(report.safetyEventId);
      setPainConfirm(false);
      setPainReport(null);
      if (!pain && sessionId && session?.sets.some((set) => set.status === 'completed')) setCompletedId(sessionId);
    }
  }

  const completed = completedId ? state.sessions.find((item) => item.id === completedId && item.status === 'completed') : null;
  const substituteOptions = activeExercise?.substitutes.filter((item) =>
    exercisesById.has(item.exerciseId) && !session?.exercises.some((existing) => existing.exerciseId === item.exerciseId),
  ) ?? [];
  const confirmedCount = session?.sets.filter((set) => set.status === 'completed' && !set.isWarmup).length ?? 0;
  const loggedWorkTotal = session?.sets.filter((set) => !set.isWarmup).length ?? 0;
  const totalSets = session?.exercises.reduce((total, exercise) => total + exercise.sets, 0) ?? 0;
  const title = t('训练记录', 'Workout session');

  return (
    <section className="screen">
      <header className="screen-header">
        <div>
          <span className="eyebrow">{t('训练日志', 'Training log')}</span>
          <h1>{title}</h1>
          <p className="muted">{t('记录每一组表现，自动推进下次负荷建议。', 'Log each set and get automatic next-session progression guidance.')}</p>
        </div>
      </header>

      {!ready && !error && <p role="status" className="muted">{t('正在读取本机训练……', 'Loading local workout…')}</p>}
      {error && (
        <div className="alert mb-4 flex flex-wrap items-center gap-3" role="alert">
          <p className="grow">
            {error === 'conflict'
              ? t('另一个标签页更新了训练。请同步最新记录后重试。', 'Another tab updated your workout. Reload its latest state to continue.')
              : t('本机存储暂不可用。当前输入仍在此页，可重试。', 'Local storage is unavailable. Your entries are still here. You can retry.')}
          </p>
          <button type="button" className="button secondary" disabled={pending} onClick={() => void refresh()}>
            {t('重新读取', 'Reload local data')}
          </button>
        </div>
      )}

      {ready && paused && !painReport && (
        <section className="panel empty max-w-2xl" data-testid="workout-pain-paused">
          <span className="empty-icon !bg-[var(--danger-bg)] !text-[var(--danger)]">
            <AlertTriangle size={22} aria-hidden="true" />
          </span>
          <h2 className="text-xl font-semibold">{t('训练已暂停', 'Training paused')}</h2>
          <p className="muted">{t('已记录的组保留在训练历史中。先停止引发疼痛的训练，并在准备好后重新完成安全确认。', 'Saved sets remain in your history. Stop training that causes pain and repeat the readiness check when ready.')}</p>
          <div className="button-row">
            <Link className="button primary" href="/onboarding/">{t('重新筛查', 'Repeat screening')}</Link>
            <Link className="button secondary" href="/analytics/">{t('查看训练历史', 'Review history')}</Link>
          </div>
        </section>
      )}

      {ready && painReport && !session && (
        <section className="panel grid max-w-2xl gap-4 p-5 sm:p-7" role="alert">
          <h2 className="text-xl font-semibold">{t('请停止训练', 'Stop exercising')}</h2>
          <p className="muted">{t('停止记录尚未保存。请重试，以暂停后续训练推荐。', 'The stop has not been saved. Retry to pause future recommendations.')}</p>
          <div>
            <button className="button primary" type="button" disabled={pending} onClick={() => void finishWorkout(true)}>
              {t('重试保存停止记录', 'Retry saving stop')}
            </button>
          </div>
        </section>
      )}

      {ready && !paused && !painReport && completed && (
        <section className="panel empty max-w-2xl" data-testid="workout-completed">
          <span className="empty-icon">
            <Check size={24} aria-hidden="true" />
          </span>
          <h2 className="text-xl font-semibold">{t('训练已保存', 'Workout saved')}</h2>
          <p className="muted">
            {t('已完成组数', 'Sets completed')} · {completed.sets.filter((set) => set.status === 'completed' && !set.isWarmup).length}
          </p>
          <div className="button-row">
            <Link className="button primary" href="/analytics/">{t('查看训练历史', 'Review history')}</Link>
            <button className="button secondary" type="button" onClick={() => setCompletedId(null)}>
              {t('返回训练', 'Back to workouts')}
            </button>
          </div>
        </section>
      )}

      {ready && !paused && !painReport && !completed && protectionConflict && (
        <section className="panel empty max-w-2xl" role="alert">
          <h2>{t('请重新生成训练计划', 'Regenerate your training plan')}</h2>
          <p className="muted">{t('这份训练安排中的动作与已选保护部位冲突。已记录的训练数据会保留。', 'This workout contains exercises that conflict with your protection settings. Saved training data will be kept.')}</p>
          <div className="button-row">
            <Link className="button primary" href="/onboarding/">{t('重新定制计划', 'Update training plan')}</Link>
            {session && <button className="button secondary" type="button" disabled={pending} onClick={() => void finishWorkout(false)}>{t('结束本次训练', 'End this workout')}</button>}
          </div>
        </section>
      )}

      {ready && !paused && !painReport && !completed && !session && !protectionConflict && (
        <section className="panel grid max-w-2xl gap-4 p-5 sm:p-7">
          <span className="empty-icon">
            <Dumbbell size={23} aria-hidden="true" />
          </span>
          {chosenPrestart ? (
            <>
              <h2 className="text-xl font-semibold">{t('开始一次训练', 'Start a workout')}</h2>
              {availableCycleDays.length > 0 && selectedCycleDay ? (
                <label className="field max-w-sm">
                  <span>{t('选择本次循环训练', 'Select cycle session')}</span>
                  <select
                    value={selectedCycleDay.dayNumber}
                    onChange={(event) => setRequestedCycle(Number(event.target.value))}
                  >
                    {availableCycleDays.map((day) => (
                      <option value={day.dayNumber} key={day.dayNumber}>
                        {t(`第 ${day.dayNumber} 练`, `Day ${day.dayNumber}`)} · {dayKindLabels[day.kind][state.locale]}
                      </option>
                    ))}
                  </select>
                </label>
              ) : selectedDay && (
                <label className="field max-w-sm">
                  <span>{t('训练日', 'Training day')}</span>
                  <select value={selectedDay.weekday} onChange={(event) => setRequestedDay(Number(event.target.value))}>
                    {availableDays.map((day) => (
                      <option value={day.weekday} key={day.weekday}>{names[day.weekday - 1]}</option>
                    ))}
                  </select>
                </label>
              )}
              <p className="muted text-sm">
                {chosenPrestart.exercises.length} {t('个动作', 'exercises')} · {Math.ceil(chosenPrestart.estimatedSeconds / 60)} {t('分钟（预计）', 'min estimated')}
              </p>
              <div>
                <button className="button primary" type="button" disabled={pending} onClick={() => void startWorkout()} data-testid="start-workout">
                  {t('开始记录', 'Start logging')} <ArrowRight aria-hidden="true" size={17} />
                </button>
              </div>
            </>
          ) : (
            <>
              <h2 className="text-xl font-semibold">{plan ? t('请重新生成训练计划', 'Regenerate your training plan') : t('先创建你的训练计划', 'Create a training plan first')}</h2>
              <p className="muted">{plan
                ? t('当前动作库无法加载这份计划中的训练日。请重新生成后再开始记录。', 'The exercise library could not load a training day from this plan. Regenerate it before starting.')
                : t('完成快速配置后，即可按计划记录每组训练。', 'Complete quick setup to start logging planned workouts.')}</p>
              <div><Link className="button primary" href="/onboarding/">{plan ? t('更新计划', 'Update plan') : t('开始定制计划', 'Start setup')}</Link></div>
            </>
          )}
        </section>
      )}

      {ready && ((!paused && !protectionConflict) || painReport) && !completed && session && (
        <div className="grid min-w-0 gap-4 min-[820px]:grid-cols-[minmax(0,1fr)_minmax(260px,0.44fr)]">
          <section
            className="panel flex flex-wrap items-center justify-between gap-3 py-3.5 px-4 min-[820px]:col-span-2"
            aria-label={t('训练安全', 'Workout safety')}
          >
            <div className="flex flex-wrap items-center gap-3 grow min-w-[200px]">
              <span className="pill">
                {session.cycleDayNumber
                  ? t(`第 ${session.cycleDayNumber} 练`, `Day ${session.cycleDayNumber}`)
                  : names[session.weekday - 1]} · {t('训练进行中', 'In progress')}
              </span>
              <span className="muted text-xs font-semibold tabular-nums" data-testid="workout-progress">
                {t('已记录', 'Logged')} {loggedWorkTotal}/{totalSets}
              </span>
              <div className="hidden sm:flex flex-1 max-w-xs gap-1.5" aria-hidden="true">
                {session.exercises.map((ex) => {
                  const count = savedWorkSets(ex.exerciseId);
                  const isDone = count >= ex.sets;
                  const isCurr = activeExercise?.exerciseId === ex.exerciseId;
                  return (
                    <span
                      key={ex.planExerciseId}
                      className="h-2 flex-1 rounded-full"
                      style={{
                        background: isDone
                          ? 'var(--accent)'
                          : isCurr
                            ? 'var(--ring-stand)'
                            : 'var(--surface-alt)',
                      }}
                    />
                  );
                })}
              </div>
            </div>

            {!painConfirm ? (
              <button
                className="button danger compact"
                type="button"
                onClick={() => setPainConfirm(true)}
                data-testid="report-pain"
              >
                <AlertTriangle size={15} aria-hidden="true" /> {t('疼痛或不适', 'Pain or discomfort')}
              </button>
            ) : (
              <div className="alert danger pain-alert w-full mt-2" role="alert">
                <h2>{t('出现新发或加重的疼痛？', 'New or worsening pain?')}</h2>
                <p>{t('请停止训练。已经记录的组会保留，后续推荐将暂停。', 'Stop exercising. Logged sets will be kept and recommendations will pause.')}</p>
                <div className="flex flex-wrap gap-2">
                  <button className="button danger" type="button" disabled={pending} onClick={() => void finishWorkout(true)} data-testid="stop-for-pain">
                    {painReport ? t('重试保存停止记录', 'Retry saving stop') : t('停止并保存记录', 'Stop and save')}
                  </button>
                  {!painReport && <button className="button secondary" type="button" disabled={pending} onClick={() => setPainConfirm(false)}>{t('返回', 'Back')}</button>}
                </div>
              </div>
            )}
          </section>

          <section className="panel min-w-0 p-5 sm:p-7" aria-label={t('当前训练组', 'Current workout set')}>
            {activeExercise ? (
              <>
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="eyebrow mb-1">
                      {t('第', 'Set')} {setIndex}/{activeExercise.sets} {t('组', '')}
                    </div>
                    <h2 className="text-2xl font-extrabold tracking-tight" data-testid="active-exercise">
                      {activeExercise.name[state.locale]}
                    </h2>
                    <p className="muted mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm tabular-nums">
                      <span>{activeExercise.reps.join('–')} {t('次', 'reps')}{activeExercise.unilateral && t('／每侧', ' / side')}</span>
                      <span>·</span>
                      <span>RIR {activeExercise.rir.join('–')}</span>
                      <span>·</span>
                      <span className="inline-flex items-center gap-1">
                        <Clock3 size={14} aria-hidden="true" /> {activeExercise.restSeconds} {t('秒休息', 'sec rest')}
                      </span>
                    </p>
                    {progression && (
                      <div className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-[var(--tint)] px-3 py-1 text-xs font-semibold text-[var(--accent)]">
                        <TrendingUp size={13} />
                        {progression.action === 'increaseLoad' && progression.suggestedGrams !== null
                          ? t(`上次表现达标 · 建议进阶 ${progression.suggestedGrams / 1000} kg`, `Hit rep target · Try ${progression.suggestedGrams / 1000} kg`)
                          : progression.action === 'addReps'
                            ? t(`上次约 ${progression.lastReps ?? activeExercise.reps[0]} 次 · 本次尝试多做 1–2 次`, `Last avg ${progression.lastReps ?? activeExercise.reps[0]} reps · Aim +1–2 reps`)
                            : progression.action === 'deload' && progression.suggestedGrams !== null
                              ? t(`上次高疲劳 · 建议减载至 ${progression.suggestedGrams / 1000} kg`, `High fatigue last time · Deload to ${progression.suggestedGrams / 1000} kg`)
                              : t('保持当前重量稳定完成', 'Hold current load with steady form')}
                      </div>
                    )}
                    {hintGrams !== null && !progression && (
                      <p className="muted mt-1.5 text-sm tabular-nums">
                        {previousGrams === null ? t('起始建议', 'Suggested start') : t('上一组重量', 'Last set weight')} · <strong className="text-[var(--ink)]">{hintGrams / 1000} kg</strong>
                      </p>
                    )}
                  </div>
                </div>

                {restTimer ? (
                  <div className="mt-4 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[var(--accent)] bg-[var(--tint)] p-4">
                    <div className="flex items-center gap-4">
                      <ActivityRings
                        size={68}
                        strokeWidth={6}
                        centerText={formatRest(restTimer.remaining)}
                        rings={[{ progress: restTimer.remaining / restTimer.total, color: 'var(--accent)' }]}
                      />
                      <div className="grid gap-0.5">
                        <span className="text-xs font-bold text-[var(--accent)]">{t('组间休息倒计时', 'Rest countdown')}</span>
                        <span className="text-xs text-[var(--muted)]">{t('恢复呼吸，准备下一组', 'Catch your breath for the next set')}</span>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        className="button secondary compact"
                        onClick={() => setRestTimer((c) => c ? { remaining: c.remaining + 15, total: c.total + 15 } : null)}
                      >
                        +15s
                      </button>
                      <button
                        type="button"
                        className="button primary compact"
                        onClick={() => setRestTimer(null)}
                      >
                        {t('跳过休息', 'Skip rest')}
                      </button>
                    </div>
                  </div>
                ) : activeExercise.restSeconds > 0 && (
                  <div className="mt-3 flex items-center justify-between gap-2">
                    <div className="flex flex-1 gap-1.5" aria-hidden="true">
                      {Array.from({ length: activeExercise.sets }, (_, i) => (
                        <span
                          key={i}
                          className="h-1.5 flex-1 rounded-full"
                          style={{
                            background: i + 1 < setIndex
                              ? 'var(--accent)'
                              : i + 1 === setIndex
                                ? 'var(--ring-stand)'
                                : 'var(--surface-alt)',
                          }}
                        />
                      ))}
                    </div>
                    <button
                      type="button"
                      className="button quiet compact"
                      onClick={() => setRestTimer({ remaining: activeExercise.restSeconds, total: activeExercise.restSeconds })}
                    >
                      <Timer size={14} /> {t(`启动 ${activeExercise.restSeconds}s 计时`, `Start ${activeExercise.restSeconds}s timer`)}
                    </button>
                  </div>
                )}

                {activeDetails && (
                  <details className="mt-4 rounded-2xl border border-[var(--line)] bg-[var(--surface-subtle)] p-3.5">
                    <summary className="flex cursor-pointer list-none items-center justify-between gap-3 text-sm font-semibold">
                      {t('动作图解、说明与注意事项', 'Demo, technique & cautions')} <ChevronDown size={17} aria-hidden="true" />
                    </summary>
                    <div className="muted mt-3 grid gap-3 text-sm">
                      <ExerciseDemo exerciseId={activeDetails.id} name={activeDetails.name[state.locale]} t={t} autoPlay />
                      <p>{activeDetails.instructions[state.locale]}</p>
                      <p>{activeDetails.cautions[state.locale]}</p>
                    </div>
                  </details>
                )}

                {setIndex === 1 && substituteOptions.length > 0 && (
                  <details data-testid="substitution-options" className="mt-3 rounded-2xl border border-[var(--line)] bg-[var(--surface-subtle)] p-3.5">
                    <summary className="flex cursor-pointer list-none items-center justify-between gap-3 text-sm font-semibold">
                      {t('选择替代动作', 'Choose an alternative')} <Repeat2 size={17} aria-hidden="true" />
                    </summary>
                    <div className="mt-3 flex flex-wrap gap-2">
                      {substituteOptions.map((item) => (
                        <button
                          key={item.exerciseId}
                          className="button secondary compact"
                          type="button"
                          disabled={pending || painConfirm}
                          data-testid="workout-substitute"
                          onClick={() => void selectSubstitute(item.exerciseId)}
                        >
                          {exercisesById.get(item.exerciseId)?.name[state.locale]}
                        </button>
                      ))}
                    </div>
                  </details>
                )}

                <WorkoutSetForm
                  key={entryKey}
                  t={t}
                  fields={fields}
                  mode={activeExercise.mode}
                  isBarbell={Boolean(activeDetails?.equipment.includes('barbell'))}
                  suggestedGrams={hintGrams}
                  disabled={pending || painConfirm}
                  onChange={(changed) => setEntry({ key: entryKey, fields: changed })}
                  onComplete={() => void recordSet('completed')}
                  onSkip={() => void recordSet('skipped')}
                />
                {validationError && <p className="alert mt-3" role="alert">{t('请输入有效的重量和完成次数。', 'Enter a valid weight and rep count.')}</p>}
              </>
            ) : (
              <div className="grid gap-3 py-4">
                <span className="empty-icon">
                  <Check size={22} />
                </span>
                <h2 className="text-xl font-semibold">{t('所有计划组均已记录', 'All planned sets are logged')}</h2>
                <p className="muted">{t('保存训练后，可在分析页查看本次明细。', 'Finish the workout to review its details in analytics.')}</p>
              </div>
            )}
          </section>

          <aside className="panel self-start p-5 sm:p-6" aria-label={t('本次训练安排', 'This workout')}>
            <h2 className="flex items-center gap-2 text-base font-bold">
              <Activity size={18} aria-hidden="true" className="text-[var(--accent)]" />
              {t('本次安排', 'Session outline')}
            </h2>
            <ol className="mt-3 grid gap-2">
              {session.exercises.map((exercise, idx) => {
                const count = savedWorkSets(exercise.exerciseId);
                const isDone = count >= exercise.sets;
                const isCurr = activeExercise?.exerciseId === exercise.exerciseId;
                return (
                  <li
                    key={exercise.planExerciseId}
                    className="flex items-center justify-between gap-2.5 rounded-xl border px-3 py-2.5 text-sm"
                    style={{
                      background: isCurr ? 'var(--tint)' : 'var(--surface-subtle)',
                      borderColor: isCurr ? 'var(--accent)' : 'var(--line)',
                    }}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className="grid h-6 w-6 shrink-0 place-items-center rounded-full text-xs font-bold tabular-nums"
                        style={{
                          background: isDone ? 'var(--accent)' : 'var(--surface-alt)',
                          color: isDone ? 'var(--accent-ink)' : 'var(--muted)',
                        }}
                      >
                        {isDone ? <Check size={13} strokeWidth={2.8} /> : idx + 1}
                      </span>
                      <span className="truncate font-medium">{exercise.name[state.locale]}</span>
                    </div>
                    <span className="muted shrink-0 text-xs font-semibold tabular-nums">{count}/{exercise.sets}</span>
                  </li>
                );
              })}
            </ol>
            <p className="muted my-3.5 text-xs font-medium" aria-live="polite">
              {confirmedCount} {t('组已完成', 'sets completed')}
            </p>
            <button
              className={activeExercise ? 'button secondary w-full' : 'button primary w-full'}
              type="button"
              disabled={pending || painConfirm}
              onClick={() => void finishWorkout(false)}
              data-testid="finish-workout"
            >
              {session.sets.length === 0 ? t('结束本次训练', 'End this workout') : t('结束并保存训练', 'Finish and save workout')}
            </button>
          </aside>
        </div>
      )}
    </section>
  );
}
