"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowRight, CalendarDays, ChevronDown, CircleHelp, Clock3, Dumbbell, Flame, MoonStar } from "lucide-react";
import { useApp } from "@/components/app-provider";
import { catalog } from "@/data/catalog";
import { dayKindLabels, muscleLabels, patternLabels, weekdayLabels } from "@/domain/labels";
import type { MuscleId, PatternId, PlanDraft, PlanReason, Weekday } from "@/domain/types";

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
        return t("请先完成筛查。若有异常症状，请暂停训练并咨询医疗专业人员。", "Complete the screening first. Pause training and seek professional advice about unusual symptoms.");
      case "painPaused":
        return t("已暂停训练建议。请重新完成筛查。", "Recommendations are paused. Complete screening again.");
      case "invalidInput":
        return t("请检查问卷中的训练日期、天数或时长。", "Review the dates, training days, or session length in your questionnaire.");
      case "invalidBenchmark":
        return t("请检查选填训练组的日期、重量及计重方式。", "Check the dates, loads, and load conventions of optional recent sets.");
      case "noFeasiblePlan":
        return t("所选时间、器械和动作限制无法容纳基本训练。可尝试增加单次时间或添加现场可用器械。", "Your schedule, equipment, and movement limits cannot fit a basic session. Try allowing more time or selecting additional equipment you have.");
      case "conservative":
        return t("按保守档起步，给动作学习和恢复留出余量。", "A conservative start leaves room to learn the movements and recover.");
      case "standard":
        return t("近期训练规律、动作熟练、组次稳定且恢复正常，因此采用标准档。", "Consistent recent training, technique, performance, and recovery support the standard tier.");
      case "fullBody":
        return t("在现有日程内采用全身训练，并尽量分散训练日。", "Full-body sessions fit the available schedule with recovery time between them.");
      case "upperLower":
        return t("将训练分为上下肢，在四天日程中分配训练量和恢复时间。", "Alternating upper and lower body spreads the workload across four available days.");
      case "goalStrength":
        return t("力量目标把主要复合动作放在训练前段。", "The strength goal puts the main compound exercise early in each session.");
      case "goalMuscle":
        return t("增肌目标优先安排复合动作，并在预算内补足目标肌群训练组数。", "The muscle-building goal favors compound movements and adds sets for target muscles as time allows.");
      case "goalFatLoss":
        return t("抗阻训练可作为减脂期间的训练安排。体重变化也受日常活动与饮食影响。", "Resistance training can be part of a fat-loss routine. Daily activity and eating patterns also influence weight change.");
      case "goalFitness":
        return t("综合体能目标优先覆盖不同基础动作模式。", "The general fitness goal prioritizes a range of basic movement patterns.");
      case "reducedDays":
        return t(`为满足日程或恢复要求，安排了 ${params?.actual} 天训练（上限 ${params?.requested} 天）。`, `The schedule fits ${params?.actual} training days within your limit of ${params?.requested}.`);
      case "coverageGap": {
        const label = patternLabels[params?.pattern as PatternId]?.[locale] ?? "";
        return t(`目前没有条件覆盖「${label}」。调整可用器械或时长后可重新评估。`, `Current constraints leave a gap for ${label.toLowerCase()}. Review your equipment or time to reassess.`);
      }
      case "priorityLimited": {
        const label = muscleLabels[params?.muscle as MuscleId]?.[locale] ?? "";
        return t(`在当前条件下，${label}未达到设定的优先组数。`, `The current constraints leave ${label.toLowerCase()} below its priority set target.`);
      }
      case "initialLoad": {
        const name = catalogById.get(String(params?.exerciseId))?.name[locale] ?? "";
        return t(`${name}的起始重量来自近期同动作记录，并向下取至可用档位。`, `${name} uses a recent matching set, rounded down to an available starting load.`);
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
  const { t, state, pendingSafetyId } = useApp();
  const [selected, setSelected] = useState<Weekday>(plan.days.find(item => item.kind !== "rest")?.weekday ?? 1);
  const day = plan.days.find(item => item.weekday === selected) ?? plan.days[0];
  const locale = state.locale;
  const count = plan.days.filter(item => item.kind !== "rest").length;
  const total = Object.values(plan.volume).reduce((sum, item) => sum + item.sets, 0);
  const muscleIds = Object.keys(muscleLabels) as MuscleId[];
  const maxMuscleSets = Math.max(1, ...muscleIds.map(id => plan.volume[id].sets));

  return (
    <div className="stack">
      <div className="bento-kpi-grid">
        <div className="bento-kpi">
          <span className="bento-kpi-label">{t("训练分化", "Training split")}</span>
          <strong className="bento-kpi-value">
            {plan.split === "full" ? t("全身训练", "Full body") : t("上下肢分化", "Upper / lower")}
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
              "在当前器械、时间或限制下，计划的部分训练覆盖或优先组数有限。下方列出了原因。",
              "Your schedule, equipment, or limits reduce some training coverage or priority sets. See the reasons below.",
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
                <p className="muted">{t("这天为休息日。", "A recovery day in your weekly schedule.")}</p>
              </div>
            ) : (
              <>
                <p className="muted small">
                  {t(
                    "预计用时包含热身和组间休息。RIR 是一组结束后，估计还能以稳定动作再做的次数。",
                    "Estimated time includes warm-up and rest. RIR means how many more reps you could do with steady form at the end of a set.",
                  )}
                </p>
                <ol className="exercise-card-list">
                  {day.exercises.map((prescription, idx) => {
                    const exercise = catalogById.get(prescription.exerciseId);
                    const unit = exercise?.mode === "perHand" ? t("kg / 单只", "kg / dumbbell") : t("kg", "kg");
                    return (
                      <li key={prescription.exerciseId} className="exercise-card">
                        <div className="exercise-card-head">
                          <div className="flex items-center gap-3 min-w-0">
                            <span className="exercise-index-badge shrink-0">
                              {String(idx + 1).padStart(2, "0")}
                            </span>
                            <div className="grid gap-0.5 min-w-0">
                              <strong className="text-base">{exercise?.name[locale] ?? prescription.exerciseId}</strong>
                              <div className="muted small flex flex-wrap gap-x-3 gap-y-0.5 tabular-nums">
                                <span>{t(`休息 ${prescription.restSeconds} 秒`, `Rest ${prescription.restSeconds}s`)}</span>
                                <span>
                                  {prescription.initialLoadGrams === null
                                    ? exercise?.mode === "bodyweight"
                                      ? t("徒手", "Bodyweight")
                                      : t("按余力试重", "Choose load using RIR")
                                    : `${prescription.initialLoadGrams / 1000} ${unit}`}
                                </span>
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
                            {t("动作说明与替代", "Instructions and alternatives")}
                            <ChevronDown size={15} />
                          </summary>
                          {exercise && (
                            <>
                              <p>{exercise.instructions[locale]}</p>
                              <p className="muted">{exercise.cautions[locale]}</p>
                            </>
                          )}
                          {prescription.substitutes.length !== 0 && (
                            <p>
                              {t("可替代动作", "Alternatives")} ·{" "}
                              {prescription.substitutes
                                .map(option => catalogById.get(option.exerciseId)?.name[locale] ?? option.exerciseId)
                                .join(locale === "zh" ? "、" : ", ")}
                            </p>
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
            {t("工作组选定一个主要肌群计入。次要参与肌群可在动作库查看。", "Each work set counts toward one primary muscle. See the exercise library for secondary muscles.")}
          </p>
        </section>
      </div>
    </div>
  );
}
