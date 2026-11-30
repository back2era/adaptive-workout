"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowRight, CalendarDays, ChevronDown, CircleHelp, Clock3, Dumbbell, Flame, MoonStar, Repeat2, Sparkles, TrendingUp } from "lucide-react";
import { useApp } from "@/components/app-provider";
import { BodyMap } from "@/components/body-map";
import { catalog } from "@/data/catalog";
import { dayKindLabels, muscleLabels, patternLabels, warmupCues, weekdayLabels } from "@/domain/labels";
import { calculateBarbellPlates, getProgressionAdvice } from "@/domain/progression";
import type { MuscleId, PatternId, PlanDraft, PlanReason, StoredPlan, Weekday } from "@/domain/types";

const catalogById = new Map(catalog.exercises.map(exercise => [exercise.id, exercise]));
const ringColors = ["var(--ring-move)", "var(--ring-stand)", "var(--ring-exercise)"];

export function ReasonList({ reasons }: { reasons: PlanReason[] }) {
  const { t, state } = useApp();
  const locale = state.locale;
  function describe({ code, params }: PlanReason) {
    switch (code) {
      case "age":
        return t("请先确认年龄在 18–64 岁范围内。", "Confirm you are within the supported age range of 18–64.");
      case "screening":
        return t("请先完成安全状态确认。若有异常症状，请暂停训练并咨询医疗专业人员。", "Complete the safety check first. Pause training and seek professional advice about unusual symptoms.");
      case "painPaused":
        return t("已暂停训练建议。请重新完成安全确认。", "Recommendations are paused. Complete the safety check again.");
      case "invalidInput":
        return t("请检查问卷中的训练日期、天数或时长。", "Review the dates, training days, or session length in your setup.");
      case "invalidBenchmark":
        return t("请检查近期参考训练组的数据格式。", "Check the format of optional benchmark sets.");
      case "noFeasiblePlan":
        return t("所选时间、器械和保护部位限制无法容纳基本训练。可尝试增加单次时间或调整可用器械。", "Your schedule, equipment, and protection limits cannot fit a basic session. Try allowing more time or adding equipment.");
      case "conservative":
        return t("按稳妥入门档起步，给动作熟悉和身体适应留出余量。", "A beginner-friendly tier leaves room to learn movements and recover.");
      case "standard":
        return t("采用标准进阶档，兼顾主项刺激与每周有效训练量。", "Standard tier balances compound stimulus with productive weekly volume.");
      case "fullBody":
        return t("在现有日程内采用全身训练分化，并尽量分散训练日以利恢复。", "Full-body sessions fit your schedule with recovery space between workouts.");
      case "upperLower":
        return t("将训练分为上下肢分化，合理分配每周训练量与恢复窗口。", "Alternating upper and lower body spreads workload and recovery evenly.");
      case "pplSplit":
        return t("按推拉腿（PPL）分化安排一周训练，让同肌群有充足恢复并提高单次专注度。", "Push / pull / legs splits work by movement focus for deeper stimulus and recovery.");
      case "goalStrength":
        return t("力量目标把主要复合动作放在训练前段，采用更高组间休息。", "The strength goal puts primary compound lifts first with longer rest.");
      case "goalMuscle":
        return t("增肌目标优先安排复合动作，并在预算内补足目标肌群训练组数。", "The muscle-building goal favors compound movements and adds volume for target muscles.");
      case "goalFatLoss":
        return t("抗阻训练可有效维持瘦体重；结合日常活动与饮食管理效果最佳。", "Resistance training preserves lean mass during fat loss alongside daily activity.");
      case "goalFitness":
        return t("综合体能目标优先覆盖蹲、推、拉、髋铰链等基础动作模式。", "The general fitness goal covers balanced foundational movement patterns.");
      case "reducedDays":
        return t(`为保证充足恢复间隔，实际安排了 ${params?.actual} 天训练（期望 ${params?.requested} 天）。`, `The schedule fits ${params?.actual} training days with recovery spacing (requested ${params?.requested}).`);
      case "coverageGap": {
        const label = patternLabels[params?.pattern as PatternId]?.[locale] ?? "";
        return t(`当前器械或关节保护下未能覆盖「${label}」。可在设置中补充器械后重排。`, `Current constraints leave a gap for ${label.toLowerCase()}. Review equipment or limits to reassess.`);
      }
      case "priorityLimited": {
        const label = muscleLabels[params?.muscle as MuscleId]?.[locale] ?? "";
        return t(`受限于时长或保护部位，${label}暂未达到额外加组上限。`, `Time or protection limits kept ${label.toLowerCase()} below its extra priority target.`);
      }
      case "initialLoad": {
        const name = catalogById.get(String(params?.exerciseId))?.name[locale] ?? "";
        return t(`${name}已参考近期同动作记录自动估算安全起始重量。`, `${name} uses a recent matching set for its starting load.`);
      }
      default:
        return null;
    }
  }
  return (
    <ul className="reason-list">
      {reasons.map((reason, index) => {
        const text = describe(reason);
        return text ? <li key={`${reason.code}-${index}`}>{text}</li> : null;
      })}
    </ul>
  );
}

export function PlanOverview({
  plan,
  preview = false,
  limited = plan.gaps.length > 0,
}: {
  plan: PlanDraft;
  preview?: boolean;
  limited?: boolean;
}) {
  const { t, state, pending, pendingSafetyId, mutate } = useApp();
  const [selected, setSelected] = useState<Weekday>(plan.days.find(item => item.kind !== "rest")?.weekday ?? 1);
  const day = plan.days.find(item => item.weekday === selected) ?? plan.days[0];
  const locale = state.locale;
  const count = plan.days.filter(item => item.kind !== "rest").length;
  const total = Object.values(plan.volume).reduce((sum, item) => sum + item.sets, 0);
  const muscleIds = Object.keys(muscleLabels) as MuscleId[];
  const maxMuscleSets = Math.max(1, ...muscleIds.map(id => plan.volume[id].sets));

  async function swapExerciseInPlan(weekday: Weekday, originalId: string, substituteId: string) {
    if (preview || pending) return;
    const stored = plan as StoredPlan;
    if (!stored.id) return;
    await mutate((current) => {
      const targetPlan = current.plans.find((p) => p.id === stored.id);
      if (!targetPlan) return current;
      const updatedDays = targetPlan.days.map((d) => {
        if (d.weekday !== weekday) return d;
        const idx = d.exercises.findIndex((ex) => ex.exerciseId === originalId);
        if (idx === -1) return d;
        const currentEx = d.exercises[idx];
        const sub = currentEx.substitutes.find((s) => s.exerciseId === substituteId);
        if (!sub) return d;
        const { substitutes, ...prevAsSub } = currentEx;
        const replacement = {
          ...sub,
          substitutes: [...substitutes.filter((s) => s.exerciseId !== substituteId), prevAsSub],
        };
        const nextExercises = [...d.exercises];
        nextExercises[idx] = replacement;
        return { ...d, exercises: nextExercises };
      });
      return {
        ...current,
        plans: current.plans.map((p) => (p.id === stored.id ? { ...p, days: updatedDays } : p)),
      };
    });
  }

  return (
    <div className="stack">
      <div className="bento-kpi-grid">
        <div className="bento-kpi">
          <span className="bento-kpi-label">{t("训练分化", "Training split")}</span>
          <strong className="bento-kpi-value">
            {plan.split === "full"
              ? t("全身训练", "Full body")
              : plan.split === "upperLower"
                ? t("上下肢分化", "Upper / lower")
                : t("推拉腿分化", "Push / pull / legs")}
          </strong>
        </div>
        <div className="bento-kpi">
          <span className="bento-kpi-label">{t("每周训练", "Training per week")}</span>
          <strong className="bento-kpi-value">
            {count} <small>{t("天", "days")}</small>
          </strong>
        </div>
        <div className="bento-kpi">
          <span className="bento-kpi-label">{t("每周工作组", "Work sets per week")}</span>
          <strong className="bento-kpi-value">
            {total} <small>{t("组", "sets")}</small>
          </strong>
        </div>
      </div>

      {limited && (
        <div className="alert" role="status">
          <CircleHelp size={19} />
          <span>
            {t(
              "在当前器械、时间或保护部位限制下，部分动作模式或额外加组有调整，下方已说明原因。",
              "Your schedule, equipment, or protection limits adjusted some coverage. See details below.",
            )}
          </span>
        </div>
      )}

      <section className="panel stack">
        <div className="section-heading">
          <CalendarDays size={20} />
          <h2>{t("每周安排", "Weekly schedule")}</h2>
        </div>

        <div className="week-strip" aria-label={t("选择星期", "Choose a weekday")}>
          {plan.days.map(item => (
            <button
              key={item.weekday}
              type="button"
              className="week-day-pill"
              data-testid={`plan-day-${item.weekday}`}
              aria-pressed={selected === item.weekday}
              onClick={() => setSelected(item.weekday)}
            >
              <b>{locale === "zh" ? weekdayLabels[item.weekday].zh : weekdayLabels[item.weekday].en.slice(0, 3)}</b>
              <span>{item.kind === "rest" ? <MoonStar size={16} /> : <Dumbbell size={16} />}</span>
              <small>{dayKindLabels[item.kind][locale]}</small>
            </button>
          ))}
        </div>

        {day && (
          <div className="stack">
            <div className="screen-header">
              <div>
                <h3>
                  {weekdayLabels[day.weekday][locale]} · {dayKindLabels[day.kind][locale]}
                </h3>
                {day.kind !== "rest" && (
                  <p className="inline-meta">
                    <Clock3 size={15} />
                    {t(`预计 ${Math.ceil(day.estimatedSeconds / 60)} 分钟`, `About ${Math.ceil(day.estimatedSeconds / 60)} min`)}
                    <span>·</span>
                    {t(`${day.exercises.length} 个动作`, `${day.exercises.length} exercises`)}
                  </p>
                )}
              </div>
              {day.kind !== "rest" && !preview && !state.painPaused && !pendingSafetyId && (
                <Link className="button primary" data-testid="start-selected-day" href={`/workout/?day=${day.weekday}`}>
                  {t("开始这天的训练", "Start this session")}
                  <ArrowRight size={17} />
                </Link>
              )}
            </div>

            {day.kind === "rest" ? (
              <div className="exercise-card text-center py-6">
                <p className="muted">{warmupCues.rest[locale]}</p>
              </div>
            ) : (
              <>
                <div className="alert info text-xs sm:text-sm">
                  <Sparkles size={17} className="shrink-0 text-[var(--accent)]" />
                  <span>{warmupCues[day.kind][locale]}</span>
                </div>

                <ol className="exercise-card-list">
                  {day.exercises.map((prescription, idx) => {
                    const exercise = catalogById.get(prescription.exerciseId);
                    const unit = exercise?.mode === "perHand" ? t("kg / 单只", "kg / dumbbell") : t("kg", "kg");
                    const advice = !preview && exercise
                      ? getProgressionAdvice(prescription.exerciseId, prescription, exercise.mode, state.sessions)
                      : null;
                    const displayGrams = advice?.suggestedGrams ?? prescription.initialLoadGrams;
                    const plates =
                      exercise?.equipment.includes("barbell") && displayGrams !== null
                        ? calculateBarbellPlates(displayGrams)
                        : null;

                    return (
                      <li key={prescription.exerciseId} className="exercise-card">
                        <div className="exercise-card-head">
                          <div className="flex items-center gap-3 min-w-0">
                            <span className="exercise-index-badge shrink-0">
                              {String(idx + 1).padStart(2, "0")}
                            </span>
                            <div className="grid gap-1 min-w-0">
                              <div className="flex flex-wrap items-center gap-2">
                                <strong className="text-base">{exercise?.name[locale] ?? prescription.exerciseId}</strong>
                                {exercise && (
                                  <span className="pill-muted !py-0.5 !text-[11px]">
                                    {exercise.kind === "compound" ? t("核心复合", "Compound") : t("孤立塑形", "Accessory")}
                                  </span>
                                )}
                                {advice?.action === "increaseLoad" && advice.suggestedGrams !== null && (
                                  <span className="pill !py-0.5 !text-[11px]">
                                    <TrendingUp size={12} />
                                    {t(`建议进阶 ${advice.suggestedGrams / 1000} kg`, `Try ${advice.suggestedGrams / 1000} kg`)}
                                  </span>
                                )}
                              </div>
                              <div className="muted small flex flex-wrap gap-x-3 gap-y-0.5 tabular-nums">
                                <span>{t(`休息 ${prescription.restSeconds} 秒`, `Rest ${prescription.restSeconds}s`)}</span>
                                <span>
                                  {displayGrams === null
                                    ? exercise?.mode === "bodyweight"
                                      ? t("徒手", "Bodyweight")
                                      : t("按余力试重", "Choose load using RIR")
                                    : `${displayGrams / 1000} ${unit}`}
                                </span>
                                {plates && plates.length > 0 && (
                                  <span className="text-[var(--accent)] font-medium">
                                    ({t(`每边 ${plates.join("+")} kg`, `${plates.join("+")} kg/side`)})
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="pill tabular-nums">
                              {prescription.sets} × {prescription.reps.join("–")}
                            </span>
                            <span className="pill-muted tabular-nums">RIR {prescription.rir.join("–")}</span>
                          </div>
                        </div>

                        <details>
                          <summary>
                            {t("动作要领与一键替换", "Instructions & quick swap")}
                            <ChevronDown size={15} />
                          </summary>
                          {exercise && (
                            <>
                              <p>{exercise.instructions[locale]}</p>
                              <p className="muted">{exercise.cautions[locale]}</p>
                            </>
                          )}
                          {prescription.substitutes.length !== 0 && (
                            <div className="mt-2.5 flex flex-wrap items-center gap-2">
                              <span className="muted text-xs font-semibold flex items-center gap-1">
                                <Repeat2 size={14} /> {t("替换为：", "Swap to:")}
                              </span>
                              {prescription.substitutes.map(option => {
                                const altName = catalogById.get(option.exerciseId)?.name[locale] ?? option.exerciseId;
                                return preview ? (
                                  <span key={option.exerciseId} className="pill-muted">
                                    {altName}
                                  </span>
                                ) : (
                                  <button
                                    key={option.exerciseId}
                                    type="button"
                                    disabled={pending}
                                    onClick={() => void swapExerciseInPlan(day.weekday, prescription.exerciseId, option.exerciseId)}
                                    className="button secondary compact !min-h-[32px] !text-xs"
                                  >
                                    {altName}
                                  </button>
                                );
                              })}
                            </div>
                          )}
                        </details>
                      </li>
                    );
                  })}
                </ol>
              </>
            )}
          </div>
        )}
      </section>

      <div className="cols">
        <section className="panel stack">
          <div className="section-heading">
            <CircleHelp size={19} />
            <h2>{t("为什么这样安排", "Why this plan fits")}</h2>
          </div>
          <ReasonList reasons={plan.reasons} />
          <div className="divider" />
          <div>
            <h3 className="text-sm font-bold mb-2">{t("本周肌群刺激热力图", "Weekly muscle stimulus map")}</h3>
            <BodyMap locale={locale} mode="heatmap" volume={plan.volume} />
          </div>
        </section>

        <section className="panel stack">
          <div className="section-heading">
            <Flame size={19} />
            <h2>{t("各肌群训练量", "Work sets by muscle")}</h2>
          </div>
          <div className="volume-bars">
            {muscleIds.map((id, idx) => {
              const sets = plan.volume[id].sets;
              const freq = plan.volume[id].frequency;
              const pct = sets > 0 ? Math.max(8, Math.round((sets / maxMuscleSets) * 100)) : 0;
              return (
                <div className="volume-bar-row" key={id}>
                  <div className="volume-bar-meta">
                    <span className="font-semibold">{muscleLabels[id][locale]}</span>
                    <span className="muted tabular-nums text-xs">
                      {sets} {t("组", "sets")} · {freq} {t("天", "d")}
                    </span>
                  </div>
                  <div className="volume-bar-track" aria-hidden="true">
                    <div
                      className="volume-bar-fill"
                      style={{
                        width: `${pct}%`,
                        background: ringColors[idx % ringColors.length],
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
          <p className="muted small">
            {t("工作组按动作主要归属肌群计入。次要参与肌群可在动作库查看。", "Each work set counts toward one primary muscle. See the exercise library for secondary muscles.")}
          </p>
        </section>
      </div>
    </div>
  );
}
