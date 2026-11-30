'use client';

import { Activity, ArrowRight, CalendarDays, ChevronDown, CircleStop, Clock3, Flame, ListChecks } from 'lucide-react';
import Link from 'next/link';
import { localDate } from '../domain/calendar';
import type { SetLog, WorkoutSession } from '../domain/types';
import { useApp } from './app-provider';
import { AnalyticsWeeklyChart } from './analytics-weekly-chart';

const chartWeekCount = 8;
const heatmapDaysCount = 84; // 12 weeks

function mondayOf(date: Date) {
  const weekStart = new Date(date.getFullYear(), date.getMonth(), date.getDate(), 12);
  weekStart.setDate(weekStart.getDate() - (weekStart.getDay() + 6) % 7);
  return weekStart;
}

function dateKey(date: Date) {
  return [date.getFullYear(), date.getMonth() + 1, date.getDate()].join('-');
}

function groupByWeek(workouts: WorkoutSession[], locale: string, now: Date) {
  const currentWeek = mondayOf(now);
  const format = new Intl.DateTimeFormat(locale, { month: 'numeric', day: 'numeric' });
  const counts = new Map<string, number>();
  for (const workout of workouts) {
    const key = dateKey(mondayOf(new Date(workout.startedAt)));
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  return Array.from({ length: chartWeekCount }, (_, i) => {
    const week = new Date(currentWeek);
    week.setDate(currentWeek.getDate() - (chartWeekCount - i - 1) * 7);
    const key = dateKey(week);
    return { key, label: format.format(week), count: counts.get(key) ?? 0 };
  });
}

function buildHeatmapDays(workouts: WorkoutSession[], now: Date) {
  const setsByDay = new Map<string, number>();
  for (const workout of workouts) {
    const key = localDate(new Date(workout.startedAt));
    const count = workout.sets.filter((s) => s.status === 'completed' && !s.isWarmup).length;
    if (count > 0) setsByDay.set(key, (setsByDay.get(key) ?? 0) + count);
  }
  return Array.from({ length: heatmapDaysCount }, (_, idx) => {
    const d = new Date(now);
    d.setDate(now.getDate() - (heatmapDaysCount - 1 - idx));
    const key = localDate(d);
    return { key, count: setsByDay.get(key) ?? 0 };
  });
}

function describeLoad(load: SetLog['load'], t: (zh: string, en: string) => string) {
  if (!load) return null;
  switch (load.mode) {
    case 'bodyweight':
      return t('徒手', 'Bodyweight');
    case 'band':
      return load.label ? t('弹力带', 'Band') + ' · ' + load.label : t('弹力带', 'Band');
    case 'perHand':
      return (load.grams / 1000) + t(' kg／单手', ' kg per hand');
    default:
      return (load.grams / 1000) + ' kg';
  }
}

function setStatus(set: SetLog, t: (zh: string, en: string) => string) {
  if (set.status === 'completed') return set.isWarmup ? t('热身', 'Warm-up') : t('完成', 'Completed');
  if (set.status === 'skipped') return t('跳过', 'Skipped');
  return t('停止', 'Stopped');
}

export function AnalyticsScreen() {
  const { state, ready, error, refresh, t } = useApp();
  const locale = state.locale === 'zh' ? 'zh-CN' : 'en-US';
  const calendarFormat = new Intl.DateTimeFormat(locale, { dateStyle: 'medium' });
  const monthFormat = new Intl.DateTimeFormat(locale, { month: 'short' });
  const history = state.sessions
    .filter((item) => item.status !== 'inProgress')
    .sort((a, b) => b.startedAt.localeCompare(a.startedAt));
  const completedWorkouts = history.filter((item) =>
    item.status === 'completed' && item.sets.some((set) => set.status === 'completed'),
  );
  const completedSets = history.reduce(
    (sum, item) => sum + item.sets.filter((set) => set.status === 'completed' && !set.isWarmup).length,
    0,
  );
  const weeks = ready ? groupByWeek(completedWorkouts, locale, new Date()) : [];
  const recentWorkoutCount = weeks.reduce((sum, week) => sum + week.count, 0);
  const heatmapDays = ready ? buildHeatmapDays(completedWorkouts, new Date()) : [];

  return (
    <section className="screen">
      <header className="screen-header">
        <div>
          <span className="eyebrow">{t('训练趋势', 'Training trends')}</span>
          <h1>{t('训练分析', 'Training analytics')}</h1>
          <p className="muted">{t('回顾真实的训练频率和每组表现。', 'Review your workout frequency and past sets.')}</p>
        </div>
      </header>

      {!ready && !error && <p role="status" className="muted">{t('正在读取本机历史……', 'Loading local history…')}</p>}
      {error && (
        <div className="alert mb-4 flex flex-wrap items-center justify-between gap-3" role="alert">
          {t('暂时无法读取最新的本机历史。', 'The latest local history is temporarily unavailable.')}
          <button type="button" className="button secondary" onClick={() => void refresh()}>
            {t('重新读取', 'Reload local history')}
          </button>
        </div>
      )}

      {ready && history.length === 0 && (
        <section className="panel empty max-w-2xl" data-testid="no-workout-history">
          <span className="empty-icon">
            <CalendarDays size={24} aria-hidden="true" />
          </span>
          <h2 className="text-xl font-semibold">{t('还没有训练历史', 'No workout history yet')}</h2>
          <p className="muted">{t('保存一次训练后，即可在这里查看完成的组和每周训练次数。', 'Save a workout to see your sets and weekly activity here.')}</p>
          <div>
            <Link className="button primary" href="/workout/">
              {t('前往训练记录', 'Go to workout logging')} <ArrowRight size={17} aria-hidden="true" />
            </Link>
          </div>
        </section>
      )}

      {ready && history.length > 0 && (
        <div className="grid gap-4 sm:gap-5">
          <div className="grid grid-cols-2 gap-3">
            <section className="bento-kpi" aria-label={t('已完成的训练', 'Completed workouts')}>
              <span className="bento-kpi-label">
                <Activity size={16} className="text-[var(--ring-move)]" aria-hidden="true" />
                {t('已完成训练', 'Completed workouts')}
              </span>
              <strong className="bento-kpi-value" data-testid="completed-workout-count">{completedWorkouts.length}</strong>
            </section>
            <section className="bento-kpi" aria-label={t('已完成的组', 'Completed sets')}>
              <span className="bento-kpi-label">
                <ListChecks size={16} className="text-[var(--ring-stand)]" aria-hidden="true" />
                {t('已完成工作组', 'Completed sets')}
              </span>
              <strong className="bento-kpi-value">{completedSets}</strong>
            </section>
          </div>

          {/* 12-Week Consistency Heatmap */}
          <section className="panel grid gap-3 p-5 sm:p-6">
            <div className="flex items-center justify-between gap-2">
              <div className="section-heading">
                <Flame size={18} />
                <h2 className="text-base font-bold">{t('近 12 周打卡热力图', '12-week consistency heatmap')}</h2>
              </div>
              <span className="muted text-xs">{t('颜色越深代表当天组数越多', 'Darker means more work sets')}</span>
            </div>
            <div className="grid grid-flow-col grid-rows-7 gap-1 overflow-x-auto py-1" aria-hidden="true">
              {heatmapDays.map((day) => {
                const bg = day.count === 0
                  ? 'var(--surface-alt)'
                  : day.count >= 12
                    ? 'var(--accent)'
                    : day.count >= 6
                      ? 'color-mix(in srgb, var(--accent) 65%, var(--surface-alt))'
                      : 'color-mix(in srgb, var(--accent) 35%, var(--surface-alt))';
                return (
                  <span
                    key={day.key}
                    title={`${day.key}: ${day.count}`}
                    className="h-3.5 w-3.5 rounded-[4px]"
                    style={{ background: bg }}
                  />
                );
              })}
            </div>
          </section>

          {recentWorkoutCount > 0 ? (
            <AnalyticsWeeklyChart weeks={weeks} t={t} />
          ) : (
            <section className="panel grid gap-1 p-5 sm:p-6">
              <h2 className="text-lg font-semibold">{t('每周完成的训练', 'Completed workouts by week')}</h2>
              <p className="muted text-sm">{t('最近八周暂无已完成的训练。', 'No completed workouts in the last eight weeks.')}</p>
            </section>
          )}

          <section className="panel min-w-0 p-5 sm:p-6" aria-labelledby="history-heading">
            <h2 id="history-heading" className="text-lg font-bold">{t('训练历史', 'Workout history')}</h2>
            <div className="mt-3 grid gap-2.5">
              {history.map((workout) => {
                const date = new Date(workout.startedAt);
                const finishedSets = workout.sets.filter((set) => set.status === 'completed' && !set.isWarmup).length;
                const stopped = workout.status === 'stopped';
                const elapsedMinutes = Math.max(0, Math.round((new Date(workout.endedAt ?? workout.startedAt).getTime() - date.getTime()) / 60_000));
                return (
                  <details
                    key={workout.id}
                    data-testid="history-item"
                    className="rounded-2xl border border-[var(--line)] bg-[var(--surface-subtle)] px-4 py-3"
                  >
                    <summary className="flex cursor-pointer list-none items-center gap-3.5 py-0.5 [&::-webkit-details-marker]:hidden">
                      <span
                        className="grid min-w-12 place-items-center rounded-xl px-2 py-1.5"
                        style={{
                          background: stopped ? 'var(--danger-bg)' : 'var(--tint)',
                          color: stopped ? 'var(--danger)' : 'var(--accent)',
                        }}
                        aria-hidden="true"
                      >
                        <strong className="text-base font-bold tabular-nums">{date.getDate()}</strong>
                        <span className="text-[11px] font-semibold opacity-80">{monthFormat.format(date)}</span>
                      </span>
                      <span className="grid min-w-0 grow gap-0.5">
                        <strong className="font-bold">{calendarFormat.format(date)}</strong>
                        <span className="muted flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-medium">
                          <span>{finishedSets} {t('组已完成', 'sets completed')}</span>
                          {elapsedMinutes > 0 && (
                            <span className="inline-flex items-center gap-1"><Clock3 size={13} aria-hidden="true" /> {elapsedMinutes} {t('分钟', 'min')}</span>
                          )}
                          {stopped && (
                            <span className="inline-flex items-center gap-1 text-[var(--danger)]">
                              <CircleStop size={13} aria-hidden="true" /> {workout.pain ? t('因疼痛停止', 'Stopped due to pain') : t('提前结束', 'Ended early')}
                            </span>
                          )}
                        </span>
                      </span>
                      <ChevronDown size={18} aria-hidden="true" className="shrink-0 text-[var(--muted)]" />
                    </summary>
                    <div className="mt-3 grid gap-2.5 border-t border-[var(--line)] pt-3" data-testid="history-item-details">
                      <p className="muted text-xs">{t('计划版本', 'Plan revision')} {workout.planRevision}</p>
                      {workout.exercises.map((exercise) => {
                        const recorded = workout.sets.filter((set) => set.exerciseId === exercise.exerciseId);
                        if (recorded.length === 0) return null;
                        return (
                          <div className="rounded-xl border border-[var(--line)] bg-[var(--surface)] px-3.5 py-2.5" key={exercise.planExerciseId}>
                            <h3 className="font-semibold text-sm">{exercise.name[state.locale]}</h3>
                            <ul className="mt-1.5 grid gap-1.5">
                              {recorded.map((set) => {
                                const pieces = [
                                  describeLoad(set.load, t),
                                  set.reps === null ? null : set.reps + t(' 次', ' reps') + (exercise.unilateral ? t('／每侧', ' / side') : ''),
                                  set.rir === null ? null : 'RIR ' + (set.rir === 5 ? '5+' : set.rir),
                                  set.fatigue === null ? null : t('疲劳', 'Fatigue') + ' ' + set.fatigue + '/5',
                                ].filter((piece) => piece !== null);
                                return (
                                  <li key={set.setIndex} className="muted min-w-0 text-xs sm:text-sm tabular-nums">
                                    <span>{t('第', 'Set')} {set.setIndex}{t(' 组', '')} · {setStatus(set, t)}{pieces.length > 0 && ' · ' + pieces.join(' · ')}</span>
                                    {set.notes && <p className="mt-0.5 break-words whitespace-pre-wrap">{set.notes}</p>}
                                  </li>
                                );
                              })}
                            </ul>
                          </div>
                        );
                      })}
                    </div>
                  </details>
                );
              })}
            </div>
          </section>
        </div>
      )}
    </section>
  );
}
