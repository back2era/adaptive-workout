"use client";

import Link from "next/link";
import { ArrowRight, CalendarDays, Check, ChevronRight, ClipboardList, Clock3, Dumbbell, Flame, MoonStar, ShieldAlert, Target } from "lucide-react";
import { useApp } from "@/components/app-provider";
import { ActivityRings } from "@/components/fitness-rings";
import { catalog } from "@/data/catalog";
import { daysUntil, localDate, localWeekday } from "@/domain/calendar";
import { dayKindLabels, goalLabels, weekdayLabels } from "@/domain/labels";

const catalogById = new Map(catalog.exercises.map(exercise => [exercise.id, exercise]));

export default function Dashboard() {
  const { ready, state, pendingSafetyId, t } = useApp();
  const locale = state.locale;
  const plan = state.plans.find(item => item.id === state.activePlanId);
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

  const totalPlannedSets = plan ? Object.values(plan.volume).reduce((sum, item) => sum + item.sets, 0) : 0;
  const loggedSetsThisWeek = completedThisWeek.reduce(
    (sum, session) => sum + session.sets.filter(set => set.status === "completed").length,
    0,
  );
  const sessionRatio = plannedDays.length > 0 ? completedThisWeek.length / plannedDays.length : 0;
  const setRatio = totalPlannedSets > 0 ? loggedSetsThisWeek / totalPlannedSets : 0;
  const activeMuscles = plan ? Object.values(plan.volume).filter(item => item.sets > 0).length : 0;
  const muscleRatio = activeMuscles > 0 ? Math.min(1, activeMuscles / 6) : 0;

  return (
    <section className="screen">
      <header className="screen-header">
        <div>
          <span className="eyebrow">{t("你的训练空间", "YOUR TRAINING SPACE")}</span>
          <h1>{t("训练概览", "Training overview")}</h1>
          <p>{t("查看下一次训练和本周的完成情况。", "See what’s next and what you’ve completed this week.")}</p>
        </div>
        {plan && (
          <Link className="button secondary" href="/plan/">
            <CalendarDays size={17} />
            {t("查看每周计划", "View weekly plan")}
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
            {t("已保存的训练可在历史中查看。重新完成筛查后可生成新计划。", "Your saved sessions are available in history. Complete screening again to create a new plan.")}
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
          <h2>{t("先制定你的每周计划", "Build your weekly plan first")}</h2>
          <p className="muted">
            {t("告诉我们你想练什么、何时能练，以及有哪些器械。", "Tell us your goal, schedule, and available equipment.")}
          </p>
          <Link href="/onboarding/" className="button primary">
            {t("制定训练计划", "Build a plan")}
            <ArrowRight size={17} />
          </Link>
        </section>
      ) : (
        <>
          {(draft || next) && (
            <article className="fitness-hero-card">
              <div className="stack">
                <span className="eyebrow">
                  {draft ? t("训练进行中", "SESSION IN PROGRESS") : t("下一次训练", "NEXT SESSION")}
                </span>
                <h2>
                  {draft
                    ? t("继续记录本次训练", "Resume your session")
                    : `${weekdayLabels[next!.day.weekday][locale]} · ${dayKindLabels[next!.day.kind][locale]}`}
                </h2>
                {!draft && next && (
                  <>
                    <p className="inline-meta">
                      <Clock3 size={16} />
                      {t(`预计 ${Math.ceil(next.day.estimatedSeconds / 60)} 分钟`, `About ${Math.ceil(next.day.estimatedSeconds / 60)} min`)}
                      <span>·</span>
                      <Dumbbell size={16} />
                      {t(`${next.day.exercises.length} 个动作`, `${next.day.exercises.length} exercises`)}
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {next.day.exercises.slice(0, 4).map(item => (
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
                  href={draft ? "/workout/" : `/workout/?day=${next!.day.weekday}`}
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
                    <span>{t(`训练 ${completedThisWeek.length}/${plannedDays.length} 次`, `Sessions ${completedThisWeek.length}/${plannedDays.length}`)}</span>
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
                {t("本周计划", "Planned this week")}
              </span>
              <strong className="bento-kpi-value">
                {ordered.length} <small>{t("次", "sessions")}</small>
              </strong>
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
