"use client";

import Link from "next/link";
import { ArrowRight, CalendarDays, Check, ChevronRight, ClipboardList, Clock3, Dumbbell, Flame, MoonStar, ShieldAlert, Target } from "lucide-react";
import { useApp } from "@/components/app-provider";
import { ActivityRings } from "@/components/fitness-rings";
import { catalog } from "@/data/catalog";
import { daysUntil, localDate, localWeekday } from "@/domain/calendar";
import { dayKindLabels, goalLabels, splitLabels, weekdayLabels } from "@/domain/labels";

const catalogById = new Map(catalog.exercises.map(exercise => [exercise.id, exercise]));

export default function Dashboard() {
  const { ready, state, pendingSafetyId, t } = useApp();
  const locale = state.locale;
  const plan = state.plans.find(item => item.id === state.activePlanId);
  const splitName = plan?.reasons.some(reason => reason.code === "cycleReduced")
    ? t("受限训练循环", "Reduced training cycle")
    : plan && splitLabels[plan.split][locale];
  const draft = state.sessions.find(item => item.status === "inProgress");
  const now = new Date();
  const today = localWeekday(now);
  const monday = new Date(now);
  monday.setDate(now.getDate() - today + 1);
  const mondayStr = localDate(monday);
  const todayStr = localDate(now);

  const completed = state.sessions.filter(
    session => session.status === "completed" && session.sets.some(set => set.status === "completed"),
  );
  const completedThisWeek = completed.filter(session => {
    const date = localDate(new Date(session.startedAt));
    return date >= mondayStr && date <= todayStr;
  });

  const cycle = plan?.cycle;
  const lastPlanSession = [...completed]
    .filter(s => s.planId === plan?.id && s.cycleDayNumber)
    .sort((a, b) => b.startedAt.localeCompare(a.startedAt))[0];
  const nextCycleNumber = cycle && cycle.length > 0
    ? (lastPlanSession?.cycleDayNumber ? (lastPlanSession.cycleDayNumber % cycle.length) + 1 : 1)
    : 1;
  const nextCycleDay = cycle?.find(c => c.dayNumber === nextCycleNumber) ?? cycle?.[0];

  const plannedDays = plan?.days.filter(item => item.kind !== "rest") ?? [];
  const ordered = plannedDays
    .map(day => {
      const offset = daysUntil(day.weekday, today);
      const doneToday =
        offset === 0 &&
        completedThisWeek.some(
          session =>
            session.planId === plan?.id &&
            session.weekday === day.weekday &&
            localDate(new Date(session.startedAt)) === todayStr,
        );
      return { day, offset: doneToday ? 7 : offset };
    })
    .sort((a, b) => a.offset - b.offset);
  const next = ordered[0];

  const cycleTargetCount = cycle ? cycle.length : plannedDays.length;
  const totalPlannedSets = plan ? Object.values(plan.volume).reduce((sum, item) => sum + item.sets, 0) : 0;
  const loggedSetsThisWeek = completedThisWeek.reduce(
    (sum, session) => sum + session.sets.filter(set => set.status === "completed" && !set.isWarmup).length,
    0,
  );
  const sessionRatio = cycleTargetCount > 0 ? completedThisWeek.length / cycleTargetCount : 0;
  const setRatio = totalPlannedSets > 0 ? loggedSetsThisWeek / totalPlannedSets : 0;
  const activeMuscles = plan ? Object.values(plan.volume).filter(item => item.sets > 0).length : 0;
  const muscleRatio = activeMuscles > 0 ? Math.min(1, activeMuscles / 6) : 0;

  return (
    <section className="screen">
      <header className="screen-header">
        <div>
          <span className="eyebrow">{t("你的训练空间", "YOUR TRAINING SPACE")}</span>
          <h1>{t("训练概览", "Training overview")}</h1>
          <p>{t("查看下一次循环训练和最近完成情况。", "See what’s next in your split cycle and recent activity.")}</p>
        </div>
        {plan && (
          <Link className="button secondary" href="/plan/">
            <CalendarDays size={17} />
            {t("查看训练计划", "View plan")}
          </Link>
        )}
      </header>

      {!ready ? (
        <p role="status" className="muted">
          {t("正在载入本机资料…", "Loading your local data…")}
        </p>
      ) : state.painPaused || pendingSafetyId ? (
        <section className="panel empty">
          <span className="empty-icon">
            <ShieldAlert size={22} />
          </span>
          <h2>{t("训练建议已暂停", "Training recommendations paused")}</h2>
          <p className="muted">
            {t("已保存的训练可在历史中查看。重新完成安全确认后可生成新计划。", "Your saved sessions are available in history. Complete screening again to create a new plan.")}
          </p>
          <div className="button-row">
            <Link href="/onboarding/" className="button primary">
              {t("重新筛查", "Screen again")}
              <ArrowRight size={17} />
            </Link>
            <Link href="/analytics/" className="button secondary">
              {t("查看记录", "View history")}
            </Link>
          </div>
        </section>
      ) : !plan ? (
        <section className="panel empty">
          <span className="empty-icon">
            <ClipboardList size={22} />
          </span>
          <h2>{t("先制定你的训练计划", "Build your training plan first")}</h2>
          <p className="muted">
            {t("30 秒选择目标、器械与分化模式，系统为你智能排好循环课表。", "Pick your goal, gear, and split in 30 seconds.")}
          </p>
          <Link href="/onboarding/" className="button primary">
            {t("制定训练计划", "Build a plan")}
            <ArrowRight size={17} />
          </Link>
        </section>
      ) : (
        <>
          {(draft || nextCycleDay || next) && (
            <article className="fitness-hero-card">
              <div className="stack">
                <span className="eyebrow">
                  {draft ? t("训练进行中", "SESSION IN PROGRESS") : t("下一练推荐", "NEXT IN CYCLE")}
                </span>
                <h2>
                  {draft
                    ? t("继续记录本次训练", "Resume your session")
                    : nextCycleDay
                      ? `${t(`第 ${nextCycleDay.dayNumber} 练`, `Day ${nextCycleDay.dayNumber}`)} · ${dayKindLabels[nextCycleDay.kind][locale]}`
                      : `${weekdayLabels[next!.day.weekday][locale]} · ${dayKindLabels[next!.day.kind][locale]}`}
                </h2>
                {!draft && (nextCycleDay || next) && (
                  <>
                    <p className="inline-meta">
                      <Clock3 size={16} />
                      {t(
                        `预计 ${Math.ceil(((nextCycleDay ?? next!.day).estimatedSeconds) / 60)} 分钟`,
                        `About ${Math.ceil(((nextCycleDay ?? next!.day).estimatedSeconds) / 60)} min`,
                      )}
                      <span>·</span>
                      <Dumbbell size={16} />
                      {t(
                        `${(nextCycleDay ?? next!.day).exercises.length} 个动作`,
                        `${(nextCycleDay ?? next!.day).exercises.length} exercises`,
                      )}
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {(nextCycleDay ?? next!.day).exercises.slice(0, 4).map(item => (
                        <span
                          key={item.exerciseId}
                          className="rounded-full border border-white/15 bg-white/10 px-3 py-1 text-xs font-medium text-white/90"
                        >
                          {catalogById.get(item.exerciseId)?.name[locale] ?? item.exerciseId} · {item.sets}×{item.reps.join("–")}
                        </span>
                      ))}
                    </div>
                  </>
                )}
                <Link
                  href={
                    draft
                      ? "/workout/"
                      : nextCycleDay
                        ? `/workout/?cycle=${nextCycleDay.dayNumber}`
                        : `/workout/?day=${next!.day.weekday}`
                  }
                  className="button fitness-hero-cta"
                >
                  {draft ? t("恢复训练记录", "Resume logging") : t("开始训练", "Start session")}
                  <ArrowRight size={17} />
                </Link>
              </div>

              <div className="flex items-center gap-4 justify-self-start sm:justify-self-end">
                <ActivityRings
                  size={122}
                  strokeWidth={10}
                  ariaLabel={t("本周训练圆环进度", "Weekly activity rings")}
                  rings={[
                    { progress: Math.max(0.06, sessionRatio), color: "#fa114f" },
                    { progress: Math.max(0.06, setRatio), color: "#a6ff00" },
                    { progress: Math.max(0.06, muscleRatio), color: "#00e5ff" },
                  ]}
                />
                <div className="grid gap-1.5 text-xs text-white/80 tabular-nums">
                  <div className="flex items-center gap-2">
                    <span className="h-2.5 w-2.5 rounded-full bg-[#fa114f]" />
                    <span>{t(`本周 ${completedThisWeek.length} 练`, `This week ${completedThisWeek.length}`)}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="h-2.5 w-2.5 rounded-full bg-[#a6ff00]" />
                    <span>{t(`组数 ${loggedSetsThisWeek}/${totalPlannedSets}`, `Sets ${loggedSetsThisWeek}/${totalPlannedSets}`)}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="h-2.5 w-2.5 rounded-full bg-[#00e5ff]" />
                    <span>{t(`覆盖 ${activeMuscles} 个肌群`, `${activeMuscles} muscle groups`)}</span>
                  </div>
                </div>
              </div>
            </article>
          )}

          {cycle ? (
            <section className="panel stack" aria-label={t("分化循环进度", "Split cycle")}>
              <div className="flex items-center justify-between gap-2">
                <div className="section-heading">
                  <Flame size={19} />
                  <h2>{splitName}</h2>
                </div>
                <span className="muted text-xs">
                  {t("任意一天去练均可按顺序推进", "Train in order anytime")}
                </span>
              </div>
              <div
                className="grid gap-2"
                style={{ gridTemplateColumns: `repeat(${cycle.length}, minmax(0, 1fr))` }}
              >
                {cycle.map(c => {
                  const isNext = c.dayNumber === nextCycleDay?.dayNumber;
                  const doneInWeek = completedThisWeek.some(s => s.planId === plan.id && s.cycleDayNumber === c.dayNumber);
                  return (
                    <Link
                      key={c.dayNumber}
                      href={`/workout/?cycle=${c.dayNumber}`}
                      className="week-day-pill no-underline"
                      aria-pressed={isNext}
                    >
                      <span>{t(`第 ${c.dayNumber} 练`, `Day ${c.dayNumber}`)}</span>
                      <span
                        className="grid h-8 w-8 place-items-center rounded-full"
                        style={{
                          background: doneInWeek
                            ? "var(--accent)"
                            : isNext
                              ? "var(--tint)"
                              : "var(--surface-alt)",
                          color: doneInWeek ? "var(--accent-ink)" : isNext ? "var(--accent)" : "var(--muted)",
                        }}
                      >
                        {doneInWeek ? <Check size={15} strokeWidth={2.8} /> : <Dumbbell size={14} />}
                      </span>
                      <small className="truncate max-w-full px-1">{dayKindLabels[c.kind][locale]}</small>
                    </Link>
                  );
                })}
              </div>
            </section>
          ) : (
            <section className="panel stack" aria-label={t("本周训练节律", "Weekly rhythm")}>
              <div className="flex items-center justify-between gap-2">
                <div className="section-heading">
                  <Flame size={19} />
                  <h2>{t("本周节律", "Weekly rhythm")}</h2>
                </div>
                <span className="muted text-xs tabular-nums">
                  {completedThisWeek.length}/{plannedDays.length} {t("次已完成", "completed")}
                </span>
              </div>
              <div className="week-strip">
                {plan.days.map(day => {
                  const isToday = day.weekday === today;
                  const isRest = day.kind === "rest";
                  const doneThisDay =
                    !isRest &&
                    completedThisWeek.some(session => session.planId === plan.id && session.weekday === day.weekday);

                  return (
                    <Link
                      key={day.weekday}
                      href={isRest ? "/plan/" : `/workout/?day=${day.weekday}`}
                      className="week-day-pill no-underline"
                      aria-pressed={isToday}
                    >
                      <span>{locale === "zh" ? weekdayLabels[day.weekday].zh : weekdayLabels[day.weekday].en.slice(0, 3)}</span>
                      <span
                        className="grid h-8 w-8 place-items-center rounded-full"
                        style={{
                          background: doneThisDay
                            ? "var(--accent)"
                            : isToday && !isRest
                              ? "var(--tint)"
                              : "var(--surface-alt)",
                          color: doneThisDay ? "var(--accent-ink)" : isToday ? "var(--accent)" : "var(--muted)",
                        }}
                      >
                        {doneThisDay ? <Check size={15} strokeWidth={2.8} /> : isRest ? <MoonStar size={14} /> : <Dumbbell size={14} />}
                      </span>
                      <small>{dayKindLabels[day.kind][locale]}</small>
                    </Link>
                  );
                })}
              </div>
            </section>
          )}

          <div className="bento-kpi-grid">
            <div className="bento-kpi">
              <span className="bento-kpi-label">
                <Target size={15} className="text-[var(--ring-move)]" />
                {t("训练目标", "Goal")}
              </span>
              <strong className="bento-kpi-value">{goalLabels[plan.profile.goal][locale]}</strong>
            </div>
            <div className="bento-kpi">
              <span className="bento-kpi-label">
                <CalendarDays size={15} className="text-[var(--ring-stand)]" />
                {t("当前分化", "Split")}
              </span>
              <strong className="bento-kpi-value">{splitName}</strong>
            </div>
            <div className="bento-kpi">
              <span className="bento-kpi-label">
                <Flame size={15} className="text-[var(--ring-exercise)]" />
                {t("本周已完成", "Completed this week")}
              </span>
              <strong className="bento-kpi-value">
                {completedThisWeek.length} <small>{t("次", "sessions")}</small>
              </strong>
            </div>
          </div>

          <Link className="panel history-shortcut" href="/analytics/">
            <div>
              <h2>{t("训练历史", "Training history")}</h2>
              <p className="muted">
                {completed.length
                  ? t(`已完成 ${completed.length} 次训练`, `${completed.length} completed sessions`)
                  : t("完成第一组训练后即可在这里查看记录。", "Your history will be ready once you log your first session.")}
              </p>
            </div>
            <ChevronRight size={21} className="text-[var(--muted)]" />
          </Link>
        </>
      )}
    </section>
  );
}
