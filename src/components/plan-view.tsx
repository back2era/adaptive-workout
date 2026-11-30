"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowRight, CalendarDays, ChevronDown, CircleHelp, Clock3, Dumbbell, Flame, MoonStar, Repeat2, Sparkles, TrendingUp } from "lucide-react";
import { useApp } from "@/components/app-provider";
import { BodyMap } from "@/components/body-map";
import { ExerciseDemo } from "@/components/exercise-demo";
import { catalog, planHasProtectionConflict } from "@/data/catalog";
import { dayKindLabels, muscleLabels, patternLabels, regionLabels, splitLabels, warmupCues, weekdayLabels } from "@/domain/labels";
import { calculateBarbellPlates, getProgressionAdvice } from "@/domain/progression";
import type { DayKind, MuscleId, PatternId, PlanDraft, PlanReason, RegionId, StoredPlan, Weekday } from "@/domain/types";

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
      case "noFeasibleCycle":
        return t("符合当前条件的动作不足以组成基础训练。所有保护设置均已保留。", "The available exercises cannot form a basic session under your current settings. All protection settings have been kept.");
      case "cycleReduced":
        return t(
          `当前条件下可安排 ${params?.actual} 练，原模板为 ${params?.requested} 练。请按下方实际安排训练。`,
          `Your current settings support ${params?.actual} of the template’s ${params?.requested} sessions. Follow the schedule shown below.`,
        );
      case "cycleDayUnavailable": {
        const name = dayKindLabels[params?.kind as DayKind]?.[locale];
        if (!name) return null;
        if (params?.cause === "protection") {
          const protection = String(params.regions).split(",")
            .map(region => regionLabels[region as RegionId]?.[locale])
            .filter(Boolean).join(t("、", ", "));
          return t(
            `「${name}」未排入。当前${protection}设置下，符合条件的动作不足以组成该训练日。`,
            `“${name}” was omitted. Too few exercises fit your ${protection} settings for this session.`,
          );
        }
        if (params?.cause === "duration") {
          return t(`「${name}」未排入。单次训练时长不足以完成基础动作和休息。`, `“${name}” was omitted. The session length cannot fit its basic exercises and rests.`);
        }
        return params?.cause === "accessories"
          ? t(`「${name}」未排入。剩余辅助动作覆盖不足。`, `“${name}” was omitted. The remaining accessory exercises provide too little coverage.`)
          : t(`「${name}」未排入。当前器械与动作限制下没有符合该训练日的动作。`, `“${name}” was omitted. No exercises match your equipment and movement limits for this session.`);
      }
      case "priorityLimited":
      case "priorityUnavailable": {
        const muscle = muscleLabels[params?.muscle as MuscleId]?.[locale];
        return muscle ? t(`当前安排对优先肌群「${muscle}」的覆盖有限。`, `The current schedule provides limited coverage for your priority muscle group: ${muscle}.`) : null;
      }
      case "conservative":
        return t("按稳妥入门档起步，给动作熟悉和身体适应留出余量。", "A beginner-friendly tier leaves room to learn movements and recover.");
      case "standard":
        return t("优先安排杠铃/自由重量主项复合动作，兼顾有效刺激与恢复。", "Standard tier prioritizes barbell/free-weight main lifts with balanced volume.");
      case "twoSplit":
        return t("两分化（上肢/下肢循环）：动作聚焦清晰、刺激频率高，不强制绑定周几，按顺序练即可。", "2-Split (Upper/Lower): high frequency & clear focus—train sequentially on your own schedule.");
      case "threeSplit":
        return t("三分化（胸·背·腿循环）：大众增肌和力量最均衡高效的经典分化，去健身房按第 1→2→3 练顺序推进即可。", "3-Split (Chest/Back/Legs): the most balanced crowd-proven split—follow Day 1→2→3 anytime.");
      case "fourSplit":
        return t("四分化（胸·背·肩臂·腿循环）：单部位刺激更充分，独立照顾肩部和手臂容量。", "4-Split (Chest/Back/Shoulders+Arms/Legs): deeper single-session volume with dedicated shoulder/arm work.");
      case "fiveSplit":
        return t("五分化（胸·背·肩·手臂·腿循环）：针对性雕琢各大部位，适合高频爱好者自由循环。", "5-Split (Chest/Back/Shoulders/Arms/Legs): dedicated focus per muscle group.");
      case "fullBody":
        return t("在现有日程内采用全身训练分化，兼顾恢复间隔。", "Full-body sessions fit your schedule with recovery space between workouts.");
      case "upperLower":
        return t("将训练分为上下肢分化，合理分配训练量与恢复窗口。", "Alternating upper and lower body spreads workload and recovery evenly.");
      case "pplSplit":
        return t("按推拉腿分化安排循环训练，兼顾局部刺激深度与恢复频率。", "Push / pull / legs splits work by movement focus for deeper stimulus and recovery.");
      case "goalStrength":
        return t("力量目标把主要复合动作放在训练前段，采用更高组间休息。", "The strength goal puts primary compound lifts first with longer rest.");
      case "goalMuscle":
        return t("增肌目标优先安排杠铃/哑铃复合主项，并搭配辅助塑形动作。", "The muscle-building goal pairs compound main lifts with targeted accessories.");
      case "goalFatLoss":
        return t("抗阻训练可有效维持瘦体重；结合日常活动与饮食管理效果最佳。", "Resistance training preserves lean mass during fat loss alongside daily activity.");
      case "goalFitness":
        return t("综合体能目标优先覆盖均衡的基础动作模式。", "The general fitness goal covers balanced foundational movement patterns.");
      case "coverageGap": {
        const label = patternLabels[params?.pattern as PatternId]?.[locale] ?? "";
        return t(`当前条件下缺少「${label}」训练。`, `The current settings leave a gap for ${label.toLowerCase()}.`);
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
  const locale = state.locale;
  const cycle = plan.cycle;
  const [selectedCycleDay, setSelectedCycleDay] = useState<number>(1);
  const [selectedWeekday, setSelectedWeekday] = useState<Weekday>(
    plan.days.find(item => item.kind !== "rest")?.weekday ?? 1,
  );

  const activeCycleDay = cycle?.find((c) => c.dayNumber === selectedCycleDay) ?? cycle?.[0];
  const activeWeekDay = plan.days.find(item => item.weekday === selectedWeekday) ?? plan.days[0];

  const count = cycle ? cycle.length : plan.days.filter(item => item.kind !== "rest").length;
  const reduced = plan.reasons.some(reason => reason.code === "cycleReduced");
  const total = Object.values(plan.volume).reduce((sum, item) => sum + item.sets, 0);
  const muscleIds = Object.keys(muscleLabels) as MuscleId[];
  const maxMuscleSets = Math.max(1, ...muscleIds.map(id => plan.volume[id].sets));

  async function swapExerciseInPlan(targetIndex: number, originalId: string, substituteId: string) {
    if (preview || pending) return;
    const stored = plan as StoredPlan;
    if (!stored.id) return;
    await mutate((current) => {
      const targetPlan = current.plans.find((p) => p.id === stored.id);
      if (!targetPlan) return current;

      const swapList = (exercises: PlanDraft["days"][number]["exercises"]) => {
        const idx = exercises.findIndex((ex) => ex.exerciseId === originalId);
        if (idx === -1) return exercises;
        const currentEx = exercises[idx];
        const sub = currentEx.substitutes.find((s) => s.exerciseId === substituteId);
        if (!sub) return exercises;
        const { substitutes, ...prevAsSub } = currentEx;
        const replacement = {
          ...sub,
          substitutes: [...substitutes.filter((s) => s.exerciseId !== substituteId), prevAsSub],
        };
        const next = [...exercises];
        next[idx] = replacement;
        return next;
      };

      const updatedCycle = targetPlan.cycle?.map((c) =>
        c.dayNumber === targetIndex ? { ...c, exercises: swapList(c.exercises) } : c,
      );
      const updatedDays = targetPlan.days.map((d) =>
        (!targetPlan.cycle && d.weekday === targetIndex) || (targetPlan.cycle && d.kind === updatedCycle?.find((c) => c.dayNumber === targetIndex)?.kind)
          ? { ...d, exercises: swapList(d.exercises) }
          : d,
      );
      return {
        ...current,
        plans: current.plans.map((p) =>
          p.id === stored.id ? { ...p, days: updatedDays, ...(updatedCycle ? { cycle: updatedCycle } : {}) } : p,
        ),
      };
    });
  }

  const activeDayData = activeCycleDay
    ? {
        id: activeCycleDay.dayNumber,
        title: `${t(`第 ${activeCycleDay.dayNumber} 练`, `Day ${activeCycleDay.dayNumber}`)} · ${dayKindLabels[activeCycleDay.kind][locale]}`,
        kind: activeCycleDay.kind,
        estimatedSeconds: activeCycleDay.estimatedSeconds,
        exercises: activeCycleDay.exercises,
        startHref: `/workout/?cycle=${activeCycleDay.dayNumber}`,
      }
    : {
        id: activeWeekDay.weekday,
        title: `${weekdayLabels[activeWeekDay.weekday][locale]} · ${dayKindLabels[activeWeekDay.kind][locale]}`,
        kind: activeWeekDay.kind,
        estimatedSeconds: activeWeekDay.estimatedSeconds,
        exercises: activeWeekDay.exercises,
        startHref: `/workout/?day=${activeWeekDay.weekday}`,
      };

  if (!preview && planHasProtectionConflict(plan)) {
    return (
      <section className="panel empty" role="alert">
        <h2>{t("请重新生成训练计划", "Regenerate your training plan")}</h2>
        <p className="muted">{t("这份计划中的动作与已选保护部位冲突。重新生成时会保留你的保护设置。", "This plan contains exercises that conflict with your protection settings. Regenerating keeps those settings.")}</p>
        <Link className="button primary" href="/onboarding/">{t("重新定制计划", "Update training plan")}</Link>
      </section>
    );
  }

  return (
    <div className="stack">
      <div className="bento-kpi-grid">
        <div className="bento-kpi">
          <span className="bento-kpi-label">{t("分化模式", "Training split")}</span>
          <strong className="bento-kpi-value">{reduced ? t("受限训练循环", "Reduced training cycle") : splitLabels[plan.split][locale]}</strong>
        </div>
        <div className="bento-kpi">
          <span className="bento-kpi-label">{t("每轮循环", "Cycle length")}</span>
          <strong className="bento-kpi-value">
            {count} <small>{t("练", "sessions")}</small>
          </strong>
        </div>
        <div className="bento-kpi">
          <span className="bento-kpi-label">{t("每轮工作组", "Work sets / cycle")}</span>
          <strong className="bento-kpi-value">
            {total} <small>{t("组", "sets")}</small>
          </strong>
        </div>
      </div>

      {(limited || reduced) && (
        <div className="alert" role="status">
          <CircleHelp size={19} />
          <span>
            {reduced ? t(
              `当前条件下每轮安排 ${count} 练。未排入的训练日和覆盖缺口见下方说明。`,
              `The current cycle has ${count} sessions. See the omitted days and coverage gaps below.`,
            ) : t(
              "在当前器械或关节保护下，部分动作模式有所调整，详情见下方说明。",
              "Your equipment or protection limits adjusted some movement patterns. See details below.",
            )}
          </span>
        </div>
      )}

      <section className="panel stack">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="section-heading">
            <CalendarDays size={20} />
            <h2>{cycle ? t("分化循环课表（按顺序开练，不限周几）", "Split cycle (train in order on your schedule)") : t("每周安排", "Weekly schedule")}</h2>
          </div>
        </div>

        {cycle ? (
          <div
            className="grid gap-2"
            style={{ gridTemplateColumns: `repeat(${cycle.length}, minmax(0, 1fr))` }}
            aria-label={t("选择循环训练日", "Choose a cycle day")}
          >
            {cycle.map((item) => {
              const selected = item.dayNumber === activeCycleDay?.dayNumber;
              return (
                <button
                  key={item.dayNumber}
                  type="button"
                  className="week-day-pill"
                  data-testid={`plan-cycle-${item.dayNumber}`}
                  aria-pressed={selected}
                  onClick={() => setSelectedCycleDay(item.dayNumber)}
                >
                  <b>{t(`第 ${item.dayNumber} 练`, `Day ${item.dayNumber}`)}</b>
                  <Dumbbell size={16} />
                  <small className="truncate max-w-full px-1">{dayKindLabels[item.kind][locale]}</small>
                </button>
              );
            })}
          </div>
        ) : (
          <div className="week-strip" aria-label={t("选择星期", "Choose a weekday")}>
            {plan.days.map(item => (
              <button
                key={item.weekday}
                type="button"
                className="week-day-pill"
                data-testid={`plan-day-${item.weekday}`}
                aria-pressed={selectedWeekday === item.weekday}
                onClick={() => setSelectedWeekday(item.weekday)}
              >
                <b>{locale === "zh" ? weekdayLabels[item.weekday].zh : weekdayLabels[item.weekday].en.slice(0, 3)}</b>
                <span>{item.kind === "rest" ? <MoonStar size={16} /> : <Dumbbell size={16} />}</span>
                <small>{dayKindLabels[item.kind][locale]}</small>
              </button>
            ))}
          </div>
        )}

        <div className="stack">
          <div className="screen-header">
            <div>
              <h3>{activeDayData.title}</h3>
              {activeDayData.kind !== "rest" && (
                <p className="inline-meta">
                  <Clock3 size={15} />
                  {t(`预计 ${Math.ceil(activeDayData.estimatedSeconds / 60)} 分钟`, `About ${Math.ceil(activeDayData.estimatedSeconds / 60)} min`)}
                  <span>·</span>
                  {t(`${activeDayData.exercises.length} 个动作`, `${activeDayData.exercises.length} exercises`)}
                </p>
              )}
            </div>
            {activeDayData.kind !== "rest" && !preview && !state.painPaused && !pendingSafetyId && (
              <Link className="button primary" data-testid="start-selected-day" href={activeDayData.startHref}>
                {t("开始这一练", "Start this session")}
                <ArrowRight size={17} />
              </Link>
            )}
          </div>

          {activeDayData.kind === "rest" ? (
            <div className="exercise-card text-center py-6">
              <p className="muted">{warmupCues.rest[locale]}</p>
            </div>
          ) : (
            <>
              <div className="alert info text-xs sm:text-sm">
                <Sparkles size={17} className="shrink-0 text-[var(--accent)]" />
                <span>{plan.profile.excludedRegions.length > 0
                  ? t("热身时也请遵守已选保护限制。", "Keep your selected protection limits during warm-up.")
                  : warmupCues[activeDayData.kind][locale]}</span>
              </div>

              <ol className="exercise-card-list">
                {activeDayData.exercises.map((prescription, idx) => {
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
                          {t("动作图解与一键替换", "Demo, cues & quick swap")}
                          <ChevronDown size={15} />
                        </summary>
                        {exercise && (
                          <div className="grid gap-3 pt-1">
                            <ExerciseDemo exerciseId={exercise.id} name={exercise.name[locale]} t={t} />
                            <p>{exercise.instructions[locale]}</p>
                            <p className="muted">{exercise.cautions[locale]}</p>
                          </div>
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
                                  onClick={() => void swapExerciseInPlan(activeDayData.id, prescription.exerciseId, option.exerciseId)}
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
            <h3 className="text-sm font-bold mb-2">{t("每轮肌群刺激热力图", "Cycle muscle stimulus map")}</h3>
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
                      {sets} {t("组", "sets")} · {freq} {t("练", "d")}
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
