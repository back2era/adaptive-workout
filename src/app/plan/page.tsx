"use client";

import Link from "next/link";
import { ArrowRight, ClipboardList, ShieldAlert } from "lucide-react";
import { useApp } from "@/components/app-provider";
import { PlanOverview } from "@/components/plan-view";

export default function PlanPage() {
  const { state, ready, pendingSafetyId, t } = useApp();
  const plan = state.plans.find(item => item.id === state.activePlanId);
  return <section className="screen">
    <header className="screen-header"><div><span className="eyebrow">{t("每周训练", "WEEKLY TRAINING")}</span><h1>{t("训练计划", "Training plan")}</h1><p>{t("查看每周训练安排、动作和理由。", "Review your schedule, exercises, and the rationale behind them.")}</p></div>
      {plan && <Link href="/onboarding/" className="button secondary">{t("更新训练偏好", "Update preferences")}</Link>}
    </header>
    {!ready ? <p role="status">{t("正在载入计划…", "Loading your plan…")}</p> :
      state.painPaused || pendingSafetyId ? <div className="panel empty" role="status"><span className="empty-icon"><ShieldAlert size={20}/></span><h2>{t("训练建议已暂停", "Training recommendations paused")}</h2><p className="muted">{t("重新完成筛查后可启用新计划。", "Complete screening again to activate a new plan.")}</p><Link className="button primary" href="/onboarding/">{t("重新筛查", "Repeat screening")}<ArrowRight size={17}/></Link></div> :
      !plan ? <section className="panel empty"><span className="empty-icon"><ClipboardList size={22}/></span><h2>{t("还没有训练计划", "No training plan yet")}</h2><p className="muted">{t("完成问卷后，这里将显示为你安排的一周。", "Complete the questionnaire to see your weekly schedule here.")}</p><Link href="/onboarding/" className="button primary">{t("制定计划", "Build a plan")}<ArrowRight size={17}/></Link></section> :
        <PlanOverview plan={plan} key={plan.id} limited={plan.reasons.some(reason => ["coverageGap", "priorityLimited", "reducedDays"].includes(reason.code))}/>}
  </section>;
}
