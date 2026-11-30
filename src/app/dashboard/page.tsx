"use client";

import Link from "next/link";
import { ArrowRight, CalendarDays, ChevronRight, ClipboardList, Clock3, Dumbbell, ShieldAlert } from "lucide-react";
import { useApp } from "@/components/app-provider";
import { daysUntil, localDate, localWeekday } from "@/domain/calendar";
import { dayKindLabels, goalLabels, weekdayLabels } from "@/domain/labels";

export default function Dashboard() {
  const { ready, state, pendingSafetyId, t } = useApp();
  const locale = state.locale;
  const plan = state.plans.find(item => item.id === state.activePlanId);
  const draft = state.sessions.find(item => item.status === "inProgress");
  const now = new Date();
  const today = localWeekday(now);
  const monday = new Date(now);
  monday.setDate(now.getDate() - today + 1);
  const completed = state.sessions.filter(session => session.status === "completed" && session.sets.some(set => set.status === "completed"));
  const completedThisWeek = completed.filter(session => {
    const date = localDate(new Date(session.startedAt));
    return date >= localDate(monday) && date <= localDate(now);
  });
  const ordered = plan?.days.filter(item => item.kind !== "rest").map(day => {
    const offset = daysUntil(day.weekday, today);
    const doneToday = offset === 0 && completedThisWeek.some(session => session.planId === plan.id && session.weekday === day.weekday && localDate(new Date(session.startedAt)) === localDate(now));
    return { day, offset: doneToday ? 7 : offset };
  }).sort((a, b) => a.offset - b.offset);
  const next = ordered?.[0];

  return <section className="screen">
    <header className="screen-header"><div><span className="eyebrow">{t("你的训练空间", "YOUR TRAINING SPACE")}</span><h1>{t("训练概览", "Training overview")}</h1><p>{t("查看下一次训练和本周的完成情况。", "See what’s next and what you’ve completed this week.")}</p></div>{plan && <Link className="button secondary" href="/plan/"><CalendarDays size={17}/>{t("查看每周计划", "View weekly plan")}</Link>}</header>
    {!ready ? <p role="status">{t("正在载入本机资料…", "Loading your local data…")}</p> :
      state.painPaused || pendingSafetyId ? <section className="panel empty"><span className="empty-icon"><ShieldAlert size={22}/></span><h2>{t("训练建议已暂停", "Training recommendations paused")}</h2><p className="muted">{t("已保存的训练可在历史中查看。重新完成筛查后可生成新计划。", "Your saved sessions are available in history. Complete screening again to create a new plan.")}</p><div className="button-row"><Link href="/onboarding/" className="button primary">{t("重新筛查", "Screen again")}<ArrowRight size={17}/></Link><Link href="/analytics/" className="button secondary">{t("查看记录", "View history")}</Link></div></section> :
      !plan ? <section className="panel empty"><span className="empty-icon"><ClipboardList size={22}/></span><h2>{t("先制定你的每周计划", "Build your weekly plan first")}</h2><p className="muted">{t("告诉我们你想练什么、何时能练，以及有哪些器械。", "Tell us your goal, schedule, and available equipment.")}</p><Link href="/onboarding/" className="button primary">{t("制定训练计划", "Build a plan")}<ArrowRight size={17}/></Link></section> :
      <>
        <div className="plan-summary">
          <div><span>{t("训练目标", "Goal")}</span><strong>{goalLabels[plan.profile.goal][locale]}</strong></div>
          <div><span>{t("本周计划", "Planned this week")}</span><strong>{ordered?.length ?? 0} <small>{t("次", "sessions")}</small></strong></div>
          <div><span>{t("本周已完成", "Completed this week")}</span><strong>{completedThisWeek.length} <small>{t("次", "sessions")}</small></strong></div>
        </div>
        {(draft || next) && <article className="dashboard-next">
          <div className="stack">
            <span className="eyebrow">{draft ? t("训练进行中", "SESSION IN PROGRESS") : t("下一次训练", "NEXT SESSION")}</span>
            <h2>{draft ? t("继续记录本次训练", "Resume your session") : `${weekdayLabels[next!.day.weekday][locale]} · ${dayKindLabels[next!.day.kind][locale]}`}</h2>
            {!draft && next && <p className="inline-meta"><Clock3 size={16}/>{t(`预计 ${Math.ceil(next.day.estimatedSeconds / 60)} 分钟`, `About ${Math.ceil(next.day.estimatedSeconds / 60)} min`)}<Dumbbell size={16}/>{t(`${next.day.exercises.length} 个动作`, `${next.day.exercises.length} exercises`)}</p>}
            <Link href={draft ? "/workout/" : `/workout/?day=${next!.day.weekday}`} className="button">{draft ? t("恢复训练记录", "Resume logging") : t("开始训练", "Start session")}<ArrowRight size={17}/></Link>
          </div>
          <span className="dashboard-next-icon" aria-hidden="true"><Dumbbell size={75} strokeWidth={1.2}/></span>
        </article>}
        <Link className="panel history-shortcut" href="/analytics/"><div><h2>{t("训练历史", "Training history")}</h2><p className="muted">{completed.length ? t(`已完成 ${completed.length} 次训练`, `${completed.length} completed sessions`) : t("完成第一组训练后即可在这里查看记录。", "Your history will be ready once you log your first session.")}</p></div><ChevronRight size={21}/></Link>
      </>}
  </section>;
}
