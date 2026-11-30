"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, Building2, Check, ChevronDown, Dumbbell, Flame, Home, ShieldAlert, ShieldCheck, Sparkles, Sprout, Target, Zap } from "lucide-react";
import { useApp } from "@/components/app-provider";
import { BodyMap } from "@/components/body-map";
import { PlanOverview, ReasonList } from "@/components/plan-view";
import { Button } from "@/components/ui/button";
import { catalog } from "@/data/catalog";
import { localDate } from "@/domain/calendar";
import { equipmentLabels, experienceLabels, goalLabels, muscleLabels, regionLabels, splitShortLabels } from "@/domain/labels";
import { generatePlan } from "@/domain/planner";
import type { EquipmentId, EquipmentPreset, ExperienceLevel, Goal, PlanResult, RegionId, SplitPreference, StoredPlan, TrainingProfile, WorkoutSession } from "@/domain/types";

const PRESET_EQUIPMENT: Record<Exclude<EquipmentPreset, "custom">, EquipmentId[]> = {
  bodyweight: [],
  homeDumbbell: ["dumbbell", "band", "bandAnchor", "bench"],
  gym: [
    "dumbbell", "band", "bandAnchor", "bench", "barbell", "rack", "safeties",
    "cable", "legPress", "legCurl", "chestPress", "latPulldown", "seatedRow",
  ],
};

const SPLIT_CHOICES: ("twoSplit" | "threeSplit" | "fourSplit" | "fiveSplit")[] = [
  "twoSplit",
  "threeSplit",
  "fourSplit",
  "fiveSplit",
];

const defaultProfile: TrainingProfile = {
  ageConfirmed: true,
  screening: "unknown",
  goal: "muscle",
  days: [1, 2, 3, 4, 5, 6, 7],
  maxDays: 3,
  minutes: 45,
  equipment: PRESET_EQUIPMENT.gym,
  experience: "intermediate",
  equipmentPreset: "gym",
  splitPreference: "auto",
  trainingMonths: null,
  consistentWeeks: null,
  technique: "unknown",
  performance: "unknown",
  recovery: "unknown",
  priorityMuscles: [],
  excludedExercises: [],
  excludedPatterns: [],
  excludedRegions: [],
  benchmarks: [],
};

const finishDrafts = (sessions: WorkoutSession[], endedAt: string) =>
  sessions.map((session) => (session.status === "inProgress" ? { ...session, status: "stopped" as const, endedAt } : session));
const toggle = <T,>(values: T[], value: T) => (values.includes(value) ? values.filter((item) => item !== value) : [...values, value]);
const typedKeys = <T extends string>(record: Record<T, unknown>) => Object.keys(record) as T[];

const GOAL_CONFIG: { id: Goal; Icon: typeof Flame; zhHint: string; enHint: string }[] = [
  { id: "muscle", Icon: Flame, zhHint: "8–12 次为主 · 注重肌肥大与线条", enHint: "8–12 reps · Hypertrophy & shape" },
  { id: "strength", Icon: Dumbbell, zhHint: "6–8 次复合主导 · 突破最大力量", enHint: "6–8 reps · Heavy compound focus" },
  { id: "fatLoss", Icon: Zap, zhHint: "高效全身代谢 · 保留肌肉并燃脂", enHint: "High-efficiency · Burn & retain lean mass" },
  { id: "fitness", Icon: Sparkles, zhHint: "均衡动作模式 · 提升日常精力体能", enHint: "Balanced patterns · Everyday vitality" },
];

const EXP_ICONS: Record<ExperienceLevel, typeof Sprout> = {
  beginner: Sprout,
  intermediate: Target,
  advanced: Flame,
};

const QUICK_REGIONS: RegionId[] = ["knee", "back", "shoulder", "wrist", "elbow", "hip", "ankle"];

function recommendedSplitSummary(exp: ExperienceLevel | undefined, t: (zh: string, en: string) => string) {
  if (exp === "beginner") {
    return t(
      "推荐两分化（上肢 / 下肢循环）：对新手动作学习与每周刺激频率最高效。",
      "Recommended: 2-Split (Upper/Lower) — best motor learning & frequency for beginners.",
    );
  }
  if (exp === "advanced") {
    return t(
      "推荐四分化（胸 / 背 / 肩臂 / 腿）：兼顾大肌群容量深度与充分恢复。",
      "Recommended: 4-Split (Chest/Back/Shoulders+Arms/Legs) — deep volume & recovery.",
    );
  }
  return t(
    "推荐三分化（胸 / 背 / 腿循环）：大众增肌与力量效率最均衡、最经久验证的黄金方案。",
    "Recommended: 3-Split (Chest/Back/Legs) — proven balance of stimulus and recovery.",
  );
}

export function Onboarding() {
  const { ready, state, t } = useApp();
  if (!ready) {
    return (
      <div className="screen narrow" role="status">
        {t("正在读取本机资料…", "Loading your local profile…")}
      </div>
    );
  }
  return (
    <Wizard
      key={`${state.resetId ?? "original"}:${state.activePlanId ?? (state.profile ? "saved-profile" : "new-profile")}`}
      initial={state.profile ?? defaultProfile}
    />
  );
}

function Wizard({ initial }: { initial: TrainingProfile }) {
  const router = useRouter();
  const { t, state, pending, pendingSafetyId, readSafetyHold, holdSafety, clearSafetyHold, mutate } = useApp();
  const locale = state.locale;
  const [profile, setProfile] = useState<TrainingProfile>({
    ...initial,
    days: [1, 2, 3, 4, 5, 6, 7],
    experience: initial.experience ?? "intermediate",
    equipmentPreset: initial.equipmentPreset ?? (initial.equipment.length === 0 ? "bodyweight" : "custom"),
    splitPreference: initial.splitPreference ?? "auto",
    screening: state.painPaused ? "unknown" : initial.screening === "clear" ? "clear" : "unknown",
  });
  const [step, setStep] = useState(0);
  const [message, setMessage] = useState("");
  const [preview, setPreview] = useState<PlanResult | null>(null);
  const [screeningGuard, setScreeningGuard] = useState<{ saved: string | null; hold: string | null } | null>(null);
  const guardChanged =
    screeningGuard !== null && (screeningGuard.saved !== state.safetyEventId || screeningGuard.hold !== pendingSafetyId);
  const title = useRef<HTMLHeadingElement>(null);
  const before = useRef(step);

  useEffect(() => {
    if (before.current !== step) {
      title.current?.focus();
      window.scrollTo({ top: 0, behavior: "instant" });
      before.current = step;
    }
  }, [step]);

  const titles = [
    t("目标与基础", "Goal & Experience"),
    t("场地与分化", "Gear & Split"),
    t("重点部位与保护", "Focus & Comfort"),
    t("你的专属训练计划", "Your Custom Plan"),
  ];

  function change<K extends keyof TrainingProfile>(field: K, value: TrainingProfile[K]) {
    setProfile((current) => ({ ...current, [field]: value }));
  }

  function applyPreset(preset: Exclude<EquipmentPreset, "custom">) {
    setProfile((current) => ({
      ...current,
      equipmentPreset: preset,
      equipment: [...PRESET_EQUIPMENT[preset]],
    }));
  }

  function regenerateFromPreview(updated: TrainingProfile) {
    setProfile(updated);
    setPreview(generatePlan({ profile: updated, asOfDate: localDate() }, catalog));
  }

  function screenAgain() {
    setStep(0);
    setPreview(null);
    setMessage("");
    setScreeningGuard(null);
    change("screening", "unknown");
  }

  async function triggerSafetyPause(nextProfile: TrainingProfile, reasonMsg: string) {
    if (state.profile || state.activePlanId) {
      const safetyEventId = holdSafety();
      const endedAt = new Date().toISOString();
      const saved = await mutate((current) => ({
        ...current,
        painPaused: true,
        safetyEventId,
        profile: nextProfile,
        sessions: finishDrafts(current.sessions, endedAt),
      }));
      if (saved) clearSafetyHold(safetyEventId);
    }
    setMessage(reasonMsg);
  }

  async function forward() {
    setMessage("");
    if (step === 0) {
      if (!profile.ageConfirmed) {
        await triggerSafetyPause(
          profile,
          t("本应用适用于 18–64 岁成年人。请确认年龄符合适用范围。", "This planner supports ages 18–64. Confirm your age range to continue."),
        );
        return;
      }
      if (profile.screening !== "clear") {
        if (profile.screening === "flagged") {
          await triggerSafetyPause(
            profile,
            t("请先暂停训练计划。若有新发疼痛或异常不适，建议先咨询医疗专业人员。", "Pause training plans for now. Consult a healthcare professional about new pain or unusual symptoms."),
          );
        } else {
          setMessage(t("请先完成下方的安全状态确认。", "Please confirm your training readiness below."));
        }
        return;
      }
      setScreeningGuard({ saved: state.safetyEventId, hold: readSafetyHold() });
    }

    if (step === 2) {
      setPreview(generatePlan({ profile, asOfDate: localDate() }, catalog));
    }

    setStep(step + 1);
  }

  async function activate() {
    if (!preview || preview.status === "blocked" || !screeningGuard) return;
    if (guardChanged || screeningGuard.hold !== readSafetyHold()) {
      screenAgain();
      return;
    }
    setMessage("");
    let accepted = false;
    const activated = await mutate((current) => {
      if (
        current.resetId !== state.resetId ||
        current.activePlanId !== state.activePlanId ||
        current.safetyEventId !== screeningGuard.saved ||
        readSafetyHold() !== screeningGuard.hold
      ) {
        return current;
      }
      accepted = true;
      const plan: StoredPlan = {
        ...preview.plan,
        id: crypto.randomUUID(),
        revision: Math.max(0, ...current.plans.map((item) => item.revision)) + 1,
        createdAt: new Date().toISOString(),
      };
      return {
        ...current,
        profile: preview.plan.profile,
        painPaused: false,
        plans: [...current.plans, plan],
        activePlanId: plan.id,
        sessions: finishDrafts(current.sessions, plan.createdAt),
      };
    });
    if (activated && accepted) {
      clearSafetyHold(screeningGuard.hold);
      router.push("/plan/");
    } else if (activated) {
      screenAgain();
    }
  }

  return (
    <section className={`screen ${step === 3 ? "" : "narrow"}`}>
      <div className="step-progress" aria-label={t(`第 ${step + 1} 步，共 4 步`, `Step ${step + 1} of 4`)}>
        <span className="eyebrow">
          {t("30 秒智能定制", "QUICK PLAN BUILDER")} · {step + 1}/4
        </span>
        <div aria-hidden="true">
          {titles.map((item, index) => (
            <i key={item} className={index <= step ? "filled" : ""} />
          ))}
        </div>
      </div>

      <header className="screen-header">
        <div>
          <h1 ref={title} tabIndex={-1}>
            {titles[step]}
          </h1>
          <p>
            {step === 0
              ? t("选出目标与经验水平，无需繁琐填写历史数字。", "Pick your goal and experience level—no tedious spreadsheets required.")
              : step === 1
                ? t("选择训练场地与分化循环（如胸背腿三分化），去练时按顺序推进即可，不必死板绑定星期几。", "Choose your gear and split cycle—train on your own schedule without rigid weekday locks.")
                : step === 2
                  ? t("点选想重点加强的部位或需要保护的关节，没有特殊要求可直接生成计划。", "Tap muscles to emphasize or joints to protect—or skip straight to your plan.")
                  : t("随时可在下方直接切换两/三/四/五分化或调整单次时长。", "Switch splits or session duration right here before activating.")}
          </p>
        </div>
      </header>

      {step < 3 && (
        <div className="panel stack">
          {step === 0 && (
            <>
              {(state.painPaused || pendingSafetyId) && (
                <div className="alert danger">
                  <ShieldAlert size={19} />
                  {t("训练建议处于暂停状态。确认恢复且无异常不适后，即可重新生成计划。", "Recommendations are paused. Confirm you are ready before generating a new plan.")}
                </div>
              )}

              <fieldset className="stack">
                <legend>{t("1. 你的主要训练目标", "1. Primary training goal")}</legend>
                <div className="grid gap-2.5 sm:grid-cols-2">
                  {GOAL_CONFIG.map(({ id, Icon, zhHint, enHint }) => {
                    const active = profile.goal === id;
                    return (
                      <button
                        key={id}
                        type="button"
                        data-testid={`goal-${id}`}
                        aria-pressed={active}
                        onClick={() => change("goal", id)}
                        className="flex items-start gap-3 rounded-2xl border p-3.5 text-left transition-all"
                        style={{
                          background: active ? "var(--tint)" : "var(--surface-subtle)",
                          borderColor: active ? "var(--accent)" : "var(--line)",
                        }}
                      >
                        <span
                          className="grid h-10 w-10 shrink-0 place-items-center rounded-xl"
                          style={{
                            background: active ? "var(--accent)" : "var(--surface-alt)",
                            color: active ? "var(--accent-ink)" : "var(--muted)",
                          }}
                        >
                          <Icon size={19} />
                        </span>
                        <span className="grid gap-0.5">
                          <strong className="text-sm font-bold">{goalLabels[id][locale]}</strong>
                          <span className="muted text-xs">{t(zhHint, enHint)}</span>
                        </span>
                      </button>
                    );
                  })}
                </div>
              </fieldset>

              <fieldset className="stack">
                <legend>{t("2. 你的力量训练经验", "2. Training experience")}</legend>
                <div className="grid gap-2.5 sm:grid-cols-3">
                  {(["beginner", "intermediate", "advanced"] as const).map((lvl) => {
                    const active = profile.experience === lvl;
                    const Icon = EXP_ICONS[lvl];
                    return (
                      <button
                        key={lvl}
                        type="button"
                        data-testid={`exp-${lvl}`}
                        aria-pressed={active}
                        onClick={() => change("experience", lvl)}
                        className="grid content-start gap-2 rounded-2xl border p-3.5 text-left transition-all"
                        style={{
                          background: active ? "var(--tint)" : "var(--surface-subtle)",
                          borderColor: active ? "var(--accent)" : "var(--line)",
                        }}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <Icon size={18} className={active ? "text-[var(--accent)]" : "text-[var(--muted)]"} />
                          {active && <Check size={16} className="text-[var(--accent)]" />}
                        </div>
                        <strong className="text-sm font-bold">{experienceLabels[lvl].label[locale]}</strong>
                        <span className="muted text-xs leading-snug">{experienceLabels[lvl].desc[locale]}</span>
                      </button>
                    );
                  })}
                </div>
              </fieldset>

              <fieldset className="stack rounded-2xl border border-[var(--line)] bg-[var(--surface-subtle)] p-4">
                <legend className="mb-1 flex items-center gap-2 text-sm font-bold">
                  <ShieldCheck size={17} className="text-[var(--accent)]" />
                  {t("3. 安全与适用范围确认", "3. Readiness & safety check")}
                </legend>
                <div className="grid gap-2.5">
                  <label className="choice justify-between">
                    <span>{t("我确认年龄在 18–64 岁之间", "I confirm I am between 18 and 64 years old")}</span>
                    <input
                      type="checkbox"
                      data-testid="age-confirm"
                      checked={profile.ageConfirmed}
                      onChange={(e) => change("ageConfirmed", e.target.checked)}
                    />
                  </label>
                  <div className="grid gap-2 sm:grid-cols-2">
                    <button
                      type="button"
                      data-testid="screening-clear"
                      aria-pressed={profile.screening === "clear"}
                      onClick={() => change("screening", "clear")}
                      className="choice justify-center font-semibold"
                    >
                      <Check size={16} />
                      {t("目前状态良好，无运动禁忌不适", "Feeling good, ready to train")}
                    </button>
                    <button
                      type="button"
                      data-testid="screening-flagged"
                      aria-pressed={profile.screening === "flagged"}
                      onClick={() => change("screening", "flagged")}
                      className="choice justify-center font-semibold"
                    >
                      <ShieldAlert size={16} />
                      {t("有新发疼痛、胸闷或不适", "Have pain or unusual symptoms")}
                    </button>
                  </div>
                </div>
              </fieldset>
            </>
          )}

          {step === 1 && (
            <>
              <fieldset className="stack">
                <legend>{t("1. 你平时在哪里训练？", "1. Where do you train?")}</legend>
                <div className="grid gap-2.5 sm:grid-cols-3">
                  {[
                    { id: "bodyweight" as const, Icon: Home, zh: "纯徒手居家", en: "Bodyweight only", subZh: "零器械 · 随时随地", subEn: "No gear needed" },
                    { id: "homeDumbbell" as const, Icon: Dumbbell, zh: "家用哑铃 / 弹力带", en: "Home Dumbbell", subZh: "哑铃 + 弹力带 + 凳子", subEn: "Dumbbells, bands, bench" },
                    { id: "gym" as const, Icon: Building2, zh: "商业健身房", en: "Full Gym", subZh: "杠铃 / 龙门架 / 固定器械", subEn: "Barbells, cables & machines" },
                  ].map(({ id, Icon, zh, en, subZh, subEn }) => {
                    const active = profile.equipmentPreset === id;
                    return (
                      <button
                        key={id}
                        type="button"
                        data-testid={`preset-${id}`}
                        aria-pressed={active}
                        onClick={() => applyPreset(id)}
                        className="grid content-start gap-1.5 rounded-2xl border p-3.5 text-left transition-all"
                        style={{
                          background: active ? "var(--tint)" : "var(--surface-subtle)",
                          borderColor: active ? "var(--accent)" : "var(--line)",
                        }}
                      >
                        <Icon size={20} className={active ? "text-[var(--accent)]" : "text-[var(--muted)]"} />
                        <strong className="text-sm font-bold">{t(zh, en)}</strong>
                        <span className="muted text-xs">{t(subZh, subEn)}</span>
                      </button>
                    );
                  })}
                </div>
                <details className="rounded-2xl border border-[var(--line)] bg-[var(--surface-subtle)] p-3.5">
                  <summary className="flex items-center justify-between text-xs font-semibold text-[var(--muted)]">
                    {t(`微调具体器械（已选 ${profile.equipment.length} 项）`, `Customize equipment (${profile.equipment.length} selected)`)}
                    <ChevronDown size={15} />
                  </summary>
                  <div className="choice-group mt-3">
                    {typedKeys(equipmentLabels).map((item) => (
                      <label key={item} className="choice">
                        <input
                          type="checkbox"
                          data-testid={`equipment-${item}`}
                          checked={profile.equipment.includes(item)}
                          onChange={() => {
                            setProfile((cur) => ({
                              ...cur,
                              equipmentPreset: "custom",
                              equipment: toggle(cur.equipment, item),
                            }));
                          }}
                        />
                        {equipmentLabels[item][locale]}
                      </label>
                    ))}
                  </div>
                </details>
              </fieldset>

              <fieldset className="stack">
                <legend>{t("2. 选择分化模式（按循环自由开练，不限星期几）", "2. Training split cycle")}</legend>
                <button
                  type="button"
                  data-testid="split-auto"
                  aria-pressed={(profile.splitPreference ?? "auto") === "auto"}
                  onClick={() => change("splitPreference", "auto")}
                  className="flex items-start gap-3 rounded-2xl border p-3.5 text-left transition-all"
                  style={{
                    background: (profile.splitPreference ?? "auto") === "auto" ? "var(--tint)" : "var(--surface-subtle)",
                    borderColor: (profile.splitPreference ?? "auto") === "auto" ? "var(--accent)" : "var(--line)",
                  }}
                >
                  <Sparkles size={19} className="shrink-0 text-[var(--accent)] mt-0.5" />
                  <span className="grid gap-0.5">
                    <strong className="text-sm font-bold">{t("智能推荐（基于大众训练效率）", "Smart Recommendation (Evidence-based)")}</strong>
                    <span className="muted text-xs">{recommendedSplitSummary(profile.experience, t)}</span>
                  </span>
                </button>
                <div className="grid gap-2 sm:grid-cols-2">
                  {SPLIT_CHOICES.map((sp) => {
                    const active = profile.splitPreference === sp;
                    return (
                      <button
                        key={sp}
                        type="button"
                        data-testid={`split-${sp}`}
                        aria-pressed={active}
                        onClick={() => change("splitPreference", sp)}
                        className="grid content-start gap-0.5 rounded-2xl border p-3 text-left transition-all"
                        style={{
                          background: active ? "var(--tint)" : "var(--surface-subtle)",
                          borderColor: active ? "var(--accent)" : "var(--line)",
                        }}
                      >
                        <strong className="text-sm font-bold">{splitShortLabels[sp].title[locale]}</strong>
                        <span className="muted text-xs">{splitShortLabels[sp].sub[locale]}</span>
                      </button>
                    );
                  })}
                </div>
              </fieldset>

              <fieldset className="stack">
                <legend>{t("3. 每次训练时长", "3. Session duration")}</legend>
                <div className="grid grid-cols-4 gap-2">
                  {[30, 45, 60, 75].map((mins) => {
                    const active = profile.minutes === mins;
                    return (
                      <button
                        key={mins}
                        type="button"
                        data-testid={`minutes-${mins}`}
                        aria-pressed={active}
                        onClick={() => change("minutes", mins)}
                        className="quick-pill !h-12 !rounded-2xl"
                      >
                        {mins} {t("分", "m")}
                      </button>
                    );
                  })}
                </div>
              </fieldset>
            </>
          )}

          {step === 2 && (
            <>
              <fieldset className="stack">
                <legend>{t("1. 重点想加强哪些部位？（可选，默认均衡安排）", "1. Muscles to prioritize (optional)")}</legend>
                <div className="rounded-2xl border border-[var(--line)] bg-[var(--surface-subtle)] p-4">
                  <BodyMap
                    locale={locale}
                    mode="select"
                    selected={profile.priorityMuscles}
                    onToggle={(muscle) => change("priorityMuscles", toggle(profile.priorityMuscles, muscle))}
                  />
                  <div className="choice-group mt-3 justify-center">
                    {typedKeys(muscleLabels).map((muscle) => (
                      <button
                        key={muscle}
                        type="button"
                        className="quick-pill !rounded-full"
                        data-testid={`priority-${muscle}`}
                        aria-pressed={profile.priorityMuscles.includes(muscle)}
                        onClick={() => change("priorityMuscles", toggle(profile.priorityMuscles, muscle))}
                      >
                        {muscleLabels[muscle][locale]}
                      </button>
                    ))}
                  </div>
                </div>
              </fieldset>

              <fieldset className="stack">
                <legend>{t("2. 需要回避或保护的关节部位（可选）", "2. Joints to protect (optional)")}</legend>
                <div className="choice-group">
                  {QUICK_REGIONS.map((region) => (
                    <label key={region} className="choice">
                      <input
                        type="checkbox"
                        data-testid={`region-${region}`}
                        checked={profile.excludedRegions.includes(region)}
                        onChange={() => change("excludedRegions", toggle(profile.excludedRegions, region))}
                      />
                      {regionLabels[region][locale]}
                    </label>
                  ))}
                </div>
              </fieldset>
            </>
          )}
        </div>
      )}

      {step > 0 && guardChanged && (
        <div className="alert danger" role="alert">
          {t("训练安全状态已更新。请重新完成安全确认。", "Your safety status has changed. Complete the safety check again.")}
        </div>
      )}

      {step === 3 && !guardChanged && preview && (
        <>
          <section className="panel flex flex-wrap items-center justify-between gap-3 py-3.5 px-4">
            <span className="text-xs font-bold text-[var(--muted)]">{t("切换分化 / 时长：", "Adjust split / time:")}</span>
            <div className="flex flex-wrap items-center gap-2">
              {(["auto", "twoSplit", "threeSplit", "fourSplit", "fiveSplit"] as SplitPreference[]).map((sp) => (
                <button
                  key={sp}
                  type="button"
                  className="quick-pill !h-8"
                  aria-pressed={(profile.splitPreference ?? "auto") === sp}
                  onClick={() => regenerateFromPreview({ ...profile, splitPreference: sp })}
                >
                  {sp === "auto" ? t("智能", "Auto") : splitShortLabels[sp as keyof typeof splitShortLabels].title[locale]}
                </button>
              ))}
              <span className="text-[var(--line)]">|</span>
              {[30, 45, 60, 75].map((m) => (
                <button
                  key={m}
                  type="button"
                  className="quick-pill !h-8"
                  aria-pressed={profile.minutes === m}
                  onClick={() => regenerateFromPreview({ ...profile, minutes: m })}
                >
                  {m}{t("分", "m")}
                </button>
              ))}
            </div>
          </section>

          {preview.status === "blocked" ? (
            <div className="panel stack" role="alert">
              <h2>{t("当前条件下无法生成计划", "No plan fits the current constraints")}</h2>
              <ReasonList reasons={preview.reasons} />
            </div>
          ) : (
            <PlanOverview plan={preview.plan} preview limited={preview.status === "limited"} />
          )}
        </>
      )}

      {message && (
        <div className="alert danger" role="alert">
          {message}
        </div>
      )}

      {step === 3 && !guardChanged && preview?.status !== "blocked" && state.sessions.some((session) => session.status === "inProgress") && (
        <div className="alert info">
          {t("启用新计划将结束进行中的训练，已记录的组会保留。", "Activating a new plan ends the session in progress and keeps its logged sets.")}
        </div>
      )}

      <div className="button-row">
        {step > 0 && guardChanged && <Button onClick={screenAgain}>{t("重新确认", "Restart check")}</Button>}
        {step > 0 && !guardChanged && (
          <Button
            variant="secondary"
            onClick={() => {
              setMessage("");
              setStep(step - 1);
            }}
          >
            <ArrowLeft size={17} />
            {t("上一步", "Back")}
          </Button>
        )}
        {step < 3 && (step === 0 || !guardChanged) && (
          <Button data-testid="onboarding-next" disabled={pending} onClick={() => void forward()}>
            {step === 2 ? t("立即生成计划", "Generate my plan") : t("下一步", "Continue")}
            <ArrowRight size={17} />
          </Button>
        )}
        {step === 3 && !guardChanged && preview?.status !== "blocked" && (
          <Button data-testid="activate-plan" disabled={pending} onClick={() => void activate()}>
            <Check size={18} />
            {pending ? t("正在保存计划…", "Saving your plan…") :
              preview?.plan.reasons.some(reason => reason.code === "cycleReduced")
                ? t("启用受限方案", "Activate reduced plan")
                : t("启用这份计划", "Activate this plan")}
          </Button>
        )}
      </div>
    </section>
  );
}
