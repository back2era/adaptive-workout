"use client";

import Link from "next/link";
import { ArrowRight, ClipboardList, ShieldAlert } from "lucide-react";
import { useApp } from "@/components/app-provider";
import { PlanOverview } from "@/components/plan-view";
import { catalog } from "@/data/catalog";
import { localDate } from "@/domain/calendar";
import { splitLabels } from "@/domain/labels";
import { generatePlan } from "@/domain/planner";
import type { SplitPreference, StoredPlan, TrainingProfile, Weekday } from "@/domain/types";

const RECOMMENDED_DAYS: Record<number, Weekday[]> = {
  2: [1, 4],
  3: [1, 3, 5],
  4: [1, 2, 4, 5],
  5: [1, 2, 3, 5, 6],
};

export default function PlanPage() {
  const { state, ready, pending, pendingSafetyId, mutate, t } = useApp();
  const plan = state.plans.find(item => item.id === state.activePlanId);
  const locale = state.locale;

  async function quickAdjust(patch: Partial<TrainingProfile>) {
    if (!plan || pending) return;
    const nextProfile: TrainingProfile = { ...plan.profile, ...patch };
    const result = generatePlan({ profile: nextProfile, asOfDate: localDate() }, catalog);
    if (result.status === "blocked") return;
    await mutate(current => {
      const updatedPlan: StoredPlan = {
        ...result.plan,
        id: crypto.randomUUID(),
        revision: Math.max(0, ...current.plans.map(item => item.revision)) + 1,
        createdAt: new Date().toISOString(),
      };
      return {
        ...current,
        profile: result.plan.profile,
        plans: [...current.plans, updatedPlan],
        activePlanId: updatedPlan.id,
      };
    });
  }

  return (
    <section className="screen">
      <header className="screen-header">
        <div>
          <span className="eyebrow">{t("每周训练", "WEEKLY TRAINING")}</span>
          <h1>{t("训练计划", "Training plan")}</h1>
          <p>{t("查看每周训练安排、肌群热力图，并随时在线微调。", "Review your weekly schedule, muscle map, and adjust anytime.")}</p>
        </div>
        {plan && (
          <Link href="/onboarding/" className="button secondary">
            {t("重新定制向导", "Open quick setup")}
          </Link>
        )}
      </header>
      {!ready ? (
        <p role="status">{t("正在载入计划…", "Loading your plan…")}</p>
      ) : state.painPaused || pendingSafetyId ? (
        <div className="panel empty" role="status">
          <span className="empty-icon">
            <ShieldAlert size={20} />
          </span>
          <h2>{t("训练建议已暂停", "Training recommendations paused")}</h2>
          <p className="muted">{t("重新完成安全确认后可启用新计划。", "Complete the safety check again to activate a new plan.")}</p>
          <Link className="button primary" href="/onboarding/">
            {t("重新筛查", "Repeat screening")}
            <ArrowRight size={17} />
          </Link>
        </div>
      ) : !plan ? (
        <section className="panel empty">
          <span className="empty-icon">
            <ClipboardList size={22} />
          </span>
          <h2>{t("还没有训练计划", "No training plan yet")}</h2>
          <p className="muted">{t("30 秒完成目标与场地选择，即刻生成你的专属一周计划。", "Complete the 30-second setup to generate your custom weekly plan.")}</p>
          <Link href="/onboarding/" className="button primary">
            {t("制定计划", "Build a plan")}
            <ArrowRight size={17} />
          </Link>
        </section>
      ) : (
        <>
          <section className="panel flex flex-wrap items-center justify-between gap-3 py-3.5 px-4">
            <span className="text-xs font-bold text-[var(--muted)]">{t("即时微调计划：", "Quick adjust:")}</span>
            <div className="flex flex-wrap items-center gap-2">
              {[2, 3, 4, 5].map(cnt => (
                <button
                  key={cnt}
                  type="button"
                  disabled={pending}
                  className="quick-pill !h-8"
                  aria-pressed={plan.profile.maxDays === cnt}
                  onClick={() => void quickAdjust({ maxDays: cnt, days: RECOMMENDED_DAYS[cnt] })}
                >
                  {cnt}{t("天", "d")}
                </button>
              ))}
              <span className="text-[var(--line)]">|</span>
              {[25, 45, 60].map(m => (
                <button
                  key={m}
                  type="button"
                  disabled={pending}
                  className="quick-pill !h-8"
                  aria-pressed={plan.profile.minutes === m}
                  onClick={() => void quickAdjust({ minutes: m })}
                >
                  {m}{t("分", "m")}
                </button>
              ))}
              <span className="text-[var(--line)]">|</span>
              {(["auto", "full", "upperLower", "ppl"] as SplitPreference[]).map(sp => (
                <button
                  key={sp}
                  type="button"
                  disabled={pending}
                  className="quick-pill !h-8"
                  aria-pressed={(plan.profile.splitPreference ?? "auto") === sp}
                  onClick={() => void quickAdjust({ splitPreference: sp })}
                >
                  {splitLabels[sp][locale]}
                </button>
              ))}
            </div>
          </section>
          <PlanOverview
            plan={plan}
            key={plan.id}
            limited={plan.reasons.some(reason => ["coverageGap", "priorityLimited", "reducedDays"].includes(reason.code))}
          />
        </>
      )}
    </section>
  );
}
