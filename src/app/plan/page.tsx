"use client";

import Link from "next/link";
import { ArrowRight, ClipboardList, ShieldAlert } from "lucide-react";
import { useApp } from "@/components/app-provider";
import { PlanOverview } from "@/components/plan-view";
import { catalog } from "@/data/catalog";
import { localDate } from "@/domain/calendar";
import { splitShortLabels } from "@/domain/labels";
import { generatePlan } from "@/domain/planner";
import type { SplitPreference, StoredPlan, TrainingProfile } from "@/domain/types";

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
          <span className="eyebrow">{t("分化循环", "TRAINING SPLIT")}</span>
          <h1>{t("训练计划", "Training plan")}</h1>
          <p>{t("按循环顺序自由开练，随时切换两/三/四/五分化或调整单次时长。", "Train through your split cycle in order—switch splits or duration anytime.")}</p>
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
          <p className="muted">{t("30 秒完成目标与场地选择，即刻生成你的专属分化计划。", "Complete the 30-second setup to generate your custom split plan.")}</p>
          <Link href="/onboarding/" className="button primary">
            {t("制定计划", "Build a plan")}
            <ArrowRight size={17} />
          </Link>
        </section>
      ) : (
        <>
          <section className="panel flex flex-wrap items-center justify-between gap-3 py-3.5 px-4">
            <span className="text-xs font-bold text-[var(--muted)]">{t("切换分化 / 时长：", "Adjust split / time:")}</span>
            <div className="flex flex-wrap items-center gap-2">
              {(["auto", "twoSplit", "threeSplit", "fourSplit", "fiveSplit"] as SplitPreference[]).map(sp => (
                <button
                  key={sp}
                  type="button"
                  disabled={pending}
                  className="quick-pill !h-8"
                  aria-pressed={(plan.profile.splitPreference ?? "auto") === sp}
                  onClick={() => void quickAdjust({ splitPreference: sp })}
                >
                  {sp === "auto" ? t("智能", "Auto") : splitShortLabels[sp as keyof typeof splitShortLabels].title[locale]}
                </button>
              ))}
              <span className="text-[var(--line)]">|</span>
              {[30, 45, 60, 75].map(m => (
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
