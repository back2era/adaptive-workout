"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { ArrowLeft, ArrowRight, Check, ClipboardList, Plus, ShieldCheck, Trash2 } from "lucide-react";
import { useApp } from "@/components/app-provider";
import { PlanOverview, ReasonList } from "@/components/plan-view";
import { Button } from "@/components/ui/button";
import { catalog } from "@/data/catalog";
import { localDate } from "@/domain/calendar";
import { equipmentLabels, goalLabels, muscleLabels, patternLabels, regionLabels, weekdayLabels, weekdays } from "@/domain/labels";
import { generatePlan } from "@/domain/planner";
import type { Benchmark, PlanResult, StoredPlan, TrainingProfile, WorkoutSession } from "@/domain/types";

const defaultProfile: TrainingProfile = {
  ageConfirmed: false, screening: "unknown", goal: "fitness", days: [1, 3, 5], maxDays: 3, minutes: 40, equipment: [],
  trainingMonths: null, consistentWeeks: null, technique: "unknown", performance: "unknown", recovery: "unknown",
  priorityMuscles: [], excludedExercises: [], excludedPatterns: [], excludedRegions: [], benchmarks: [],
};

type DraftBenchmark = { exerciseId: string; date: string; kg: string; reps: string; rir: string; available: string };
const newBenchmark = () => ({ exerciseId: "", date: localDate(), kg: "", reps: "", rir: "", available: "" });
const finishDrafts = (sessions: WorkoutSession[], endedAt: string) =>
  sessions.map(session => session.status === "inProgress" ? { ...session, status: "stopped" as const, endedAt } : session);
const toggle = <T,>(values: T[], value: T) => values.includes(value) ? values.filter(item => item !== value) : [...values, value];
const typedKeys = <T extends string>(record: Record<T, unknown>) => Object.keys(record) as T[];

function Choices<T extends string | number>({ legend, options, picked, onToggle, idPrefix, format, hint }: {
  legend: string; options: T[]; picked: T[]; onToggle: (item: T) => void; idPrefix: string; format: (item: T) => string; hint?: ReactNode;
}) {
  return <fieldset><legend>{legend}</legend>{hint && <p className="muted small">{hint}</p>}
    <div className="choice-group">{options.map(option => <label key={option} className="choice"><input type="checkbox" data-testid={`${idPrefix}-${option}`} checked={picked.includes(option)} onChange={() => onToggle(option)} />{format(option)}</label>)}</div>
  </fieldset>;
}

export function Onboarding() {
  const { ready, state, t } = useApp();
  if (!ready) return <div className="screen narrow" role="status">{t("正在读取本机资料…", "Loading your local profile…")}</div>;
  return <Questionnaire key={`${state.resetId ?? "original"}:${state.activePlanId ?? (state.profile ? "saved-profile" : "new-profile")}`} initial={state.profile ?? defaultProfile} />;
}

function Questionnaire({ initial }: { initial: TrainingProfile }) {
  const { t, state, pending, pendingSafetyId, readSafetyHold, holdSafety, clearSafetyHold, mutate } = useApp();
  const locale = state.locale;
  const [profile, setProfile] = useState<TrainingProfile>({ ...initial, screening: "unknown" });
  const [age, setAge] = useState("");
  const [step, setStep] = useState(0);
  const [message, setMessage] = useState("");
  const [preview, setPreview] = useState<PlanResult | null>(null);
  const [screeningGuard, setScreeningGuard] = useState<{ saved: string | null; hold: string | null } | null>(null);
  const guardChanged = screeningGuard !== null &&
    (screeningGuard.saved !== state.safetyEventId || screeningGuard.hold !== pendingSafetyId);
  const [benchmarkFields, setBenchmarkFields] = useState<DraftBenchmark[]>(initial.benchmarks.map(item => ({
    exerciseId: item.exerciseId, date: item.date, kg: String(item.grams / 1000), reps: String(item.reps),
    rir: String(item.rir ?? ""), available: item.availableGrams.map(weight => weight / 1000).join(", "),
  })));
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
    t("确认适用范围", "Check your eligibility"), t("目标与日程", "Goals and schedule"),
    t("你的训练经验", "Your training experience"), t("器械与动作限制", "Equipment and movement limits"),
    t("近期训练数据", "Recent sets"), t("预览训练计划", "Preview your training plan"),
  ];

  function change<K extends keyof TrainingProfile>(field: K, value: TrainingProfile[K]) {
    setProfile(current => ({ ...current, [field]: value }));
  }

  function changeBenchmark(index: number, key: keyof DraftBenchmark, value: string) {
    setBenchmarkFields(current => current.map((field, i) => i === index ? { ...field, [key]: value } : field));
  }

  function screenAgain() {
    setStep(0);
    setPreview(null);
    setMessage("");
    setScreeningGuard(null);
    change("screening", "unknown");
  }

  function benchmarks(): Benchmark[] | null {
    const complete: Benchmark[] = [];
    for (const input of benchmarkFields) {
      if (!input.exerciseId && !input.kg && !input.reps && !input.rir && !input.available) continue;
      const exercise = catalog.exercises.find(item => item.id === input.exerciseId);
      const grams = Math.round(Number(input.kg) * 1000);
      const reps = Number(input.reps);
      const rir = input.rir === "" ? null : Number(input.rir);
      const availableGrams = input.available.split(/[,，]/).map(value => value.trim()).filter(Boolean).map(value => Math.round(Number(value) * 1000));
      if (!exercise || exercise.mode === "bodyweight" || exercise.mode === "band" || !input.date || input.date > localDate() ||
          !Number.isInteger(grams) || grams <= 0 || grams > 500000 || !Number.isInteger(reps) || reps < 1 || reps > 100 ||
          (rir !== null && (!Number.isInteger(rir) || rir < 0 || rir > 10)) || availableGrams.some(value => !Number.isInteger(value) || value <= 0 || value > 500000)) return null;
      complete.push({ exerciseId: exercise.id, mode: exercise.mode, date: input.date, grams, reps, rir, availableGrams });
    }
    return complete;
  }

  async function forward() {
    setMessage("");
    if (step === 0) {
      const ageConfirmed = age === "" ? initial.ageConfirmed : /^\d+$/.test(age) && Number(age) >= 18 && Number(age) <= 64;
      change("ageConfirmed", ageConfirmed);
      if (!ageConfirmed || profile.screening !== "clear") {
        if ((profile.screening === "flagged" || (age !== "" && !ageConfirmed)) && (state.profile || state.activePlanId)) {
          const safetyEventId = holdSafety();
          const endedAt = new Date().toISOString();
          const saved = await mutate(current => ({ ...current, painPaused: true, safetyEventId, profile: { ...profile, ageConfirmed }, sessions: finishDrafts(current.sessions, endedAt) }));
          if (saved) clearSafetyHold(safetyEventId);
        }
        setMessage(!ageConfirmed ? t("首版计划适用于 18–64 岁。请输入符合范围的年龄。", "This version supports ages 18–64. Enter an age in that range.") :
          profile.screening === "flagged" ? t("请先暂停训练计划。若有持续或异常症状，请咨询医疗专业人员。", "Pause training plans for now. Talk with a healthcare professional about persistent or unusual symptoms.") :
            t("请先完成筛查。", "Complete the screening question first."));
        return;
      }
      setScreeningGuard({ saved: state.safetyEventId, hold: readSafetyHold() });
    }
    if (step === 1 && (!profile.days.length || !Number.isInteger(profile.minutes) || profile.minutes < 15 || profile.minutes > 90 ||
        !Number.isInteger(profile.maxDays) || profile.maxDays < 1 || profile.maxDays > 7)) {
      setMessage(t("至少选择一天，填写 1–7 天的周上限和 15–90 分钟的单次时长。", "Choose at least one day, a weekly limit of 1–7 days, and 15–90 minutes per session."));
      return;
    }
    if (step === 2 && ((profile.trainingMonths !== null && (!Number.isInteger(profile.trainingMonths) || profile.trainingMonths < 0 || profile.trainingMonths > 600)) ||
        (profile.consistentWeeks !== null && (!Number.isInteger(profile.consistentWeeks) || profile.consistentWeeks < 0 || profile.consistentWeeks > 520)))) {
      setMessage(t("请填写范围内的整数字，或留空。", "Enter whole numbers in range or leave these fields blank."));
      return;
    }
    if (step === 4) {
      const recent = benchmarks();
      if (!recent) {
        setMessage(t("请检查训练日期、重量、次数和档位，或删除这条可选记录。", "Check the set date, load, reps, and increments, or remove the optional set."));
        return;
      }
      change("benchmarks", recent);
      setPreview(generatePlan({ profile: { ...profile, benchmarks: recent }, asOfDate: localDate() }, catalog));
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
    const activated = await mutate(current => {
      if (current.resetId !== state.resetId || current.activePlanId !== state.activePlanId || current.safetyEventId !== screeningGuard.saved || readSafetyHold() !== screeningGuard.hold) return current;
      accepted = true;
      const plan: StoredPlan = { ...preview.plan, id: crypto.randomUUID(), revision: Math.max(0, ...current.plans.map(item => item.revision)) + 1, createdAt: new Date().toISOString() };
      return { ...current, profile: preview.plan.profile, painPaused: false, plans: [...current.plans, plan], activePlanId: plan.id, sessions: finishDrafts(current.sessions, plan.createdAt) };
    });
    if (activated && accepted) {
      clearSafetyHold(screeningGuard.hold);
      // Open the static page after IndexedDB commits the plan.
      window.location.assign("/plan/");
    } else if (activated) {
      screenAgain();
    }
  }

  return <section className={`screen ${step === 5 ? "" : "narrow"}`}>
    <div className="step-progress" aria-label={t(`第 ${step + 1} 步，共 6 步`, `Step ${step + 1} of 6`)}>
      <span className="eyebrow">{t("制定训练计划", "PLAN BUILDER")} · {step + 1}/6</span>
      <div aria-hidden="true">{titles.map((item, index) => <i key={item} className={index <= step ? "filled" : ""} />)}</div>
    </div>
    <header className="screen-header"><div><h1 ref={title} tabIndex={-1}>{titles[step]}</h1><p>{step === 0 ? t("回答以下问题后，系统会判断是否适合生成首版抗阻训练计划。", "These answers help determine whether this version can generate a resistance-training plan.") : step === 5 ? t("检查安排、可用动作和建议。确认后才会启用。", "Review the schedule and recommendations before activating it.") : t("带有选填标记的问题可以留空。", "Fields marked optional can be skipped.")}</p></div></header>

    {step < 5 && <div className="panel stack">
      {step === 0 && <>
        {(state.painPaused || pendingSafetyId) && <div className="alert danger"><ShieldCheck size={19}/>{t("训练建议处于暂停状态。确认情况后，再生成新计划。", "Training recommendations are paused. Check your eligibility before creating a new plan.")}</div>}
        <label className="field">{t("年龄", "Age")}<input inputMode="numeric" data-testid="age-input" value={age} placeholder={initial.ageConfirmed ? t("已确认 18–64 岁", "18–64 previously confirmed") : t("输入年龄", "Enter your age")} onChange={event => setAge(event.target.value)}/><small>{t("仅用于检查 18–64 岁的适用范围。", "Used to verify eligibility for ages 18–64.")}</small></label>
        <label className="field">{t("你目前有新发或加重的疼痛、运动时胸部不适、异常气短或晕厥，或有需要专业人员指导训练的健康情况吗？", "Do you have new or worsening pain, chest discomfort during exercise, unusual breathlessness, fainting, or a health condition that requires supervised exercise?")}
          <select data-testid="screening" value={profile.screening} onChange={e => change("screening", e.target.value as TrainingProfile["screening"])}><option value="unknown">{t("请选择", "Choose an answer")}</option><option value="clear">{t("没有", "No")}</option><option value="flagged">{t("有，或不确定", "Yes, or unsure")}</option></select>
        </label>
      </>}
      {step === 1 && <>
        <fieldset><legend>{t("主要训练目标", "Primary training goal")}</legend><div className="choice-group">{typedKeys(goalLabels).map(goal => <label className="choice" key={goal}><input type="radio" name="goal" value={goal} checked={profile.goal === goal} onChange={() => change("goal", goal)}/>{goalLabels[goal][locale]}</label>)}</div></fieldset>
        <Choices legend={t("哪些日子可以训练？", "Which days can you train?")} options={weekdays} picked={profile.days} onToggle={day => change("days", toggle(profile.days, day))} idPrefix="day" format={day => weekdayLabels[day][locale]}/>
        <div className="cols"><label className="field">{t("每周最多训练天数", "Maximum days per week")}<input type="number" min="1" max="7" value={profile.maxDays || ""} onChange={e => change("maxDays", Number(e.target.value))}/></label><label className="field">{t("每次可训练分钟数", "Minutes per session")}<input data-testid="minutes" type="number" min="15" max="90" value={profile.minutes || ""} onChange={e => change("minutes", Number(e.target.value))}/></label></div>
        <Choices legend={t("优先发展的肌群（选填）", "Muscle priorities (optional)")} options={typedKeys(muscleLabels)} picked={profile.priorityMuscles} onToggle={muscle => change("priorityMuscles", toggle(profile.priorityMuscles, muscle))} idPrefix="priority" format={muscle => muscleLabels[muscle][locale]}/>
      </>}
      {step === 2 && <>
        <div className="cols"><label className="field">{t("累计抗阻训练月数（选填）", "Months of resistance training (optional)")}<input type="number" min="0" max="600" value={profile.trainingMonths ?? ""} onChange={e => change("trainingMonths", e.target.value === "" ? null : Number(e.target.value))}/></label><label className="field">{t("近期连续规律训练周数（选填）", "Recent consistent training weeks (optional)")}<input type="number" min="0" max="520" value={profile.consistentWeeks ?? ""} onChange={e => change("consistentWeeks", e.target.value === "" ? null : Number(e.target.value))}/></label></div>
        <label className="field">{t("你能独立完成常见动作吗？", "Can you perform common exercises independently?")}<select value={profile.technique} onChange={e => change("technique", e.target.value as TrainingProfile["technique"])}><option value="unknown">{t("不确定 / 跳过", "Unsure / skip")}</option><option value="learning">{t("还在学习动作", "Still learning")}</option><option value="independent">{t("能够独立完成", "I can train independently")}</option></select></label>
        <label className="field">{t("近期能稳定完成惯常的组数和次数吗？", "Have you consistently completed your usual sets and reps?")}<select value={profile.performance} onChange={e => change("performance", e.target.value as TrainingProfile["performance"])}><option value="unknown">{t("不确定 / 跳过", "Unsure / skip")}</option><option value="variable">{t("经常波动", "Often varies")}</option><option value="stable">{t("大致稳定", "Generally consistent")}</option></select></label>
        <label className="field">{t("两次训练之间的恢复如何？", "How do you recover between sessions?")}<select value={profile.recovery} onChange={e => change("recovery", e.target.value as TrainingProfile["recovery"])}><option value="unknown">{t("不确定 / 跳过", "Unsure / skip")}</option><option value="normal">{t("通常能恢复", "Usually recovered")}</option><option value="limited">{t("经常恢复不足", "Often under-recovered")}</option></select></label>
      </>}
      {step === 3 && <>
        <Choices legend={t("可使用的器械", "Available equipment")} hint={t("全不选时按徒手训练安排。只勾选现场确实可用的设备。", "Leave blank for bodyweight training. Select equipment you can actually use.")} options={typedKeys(equipmentLabels)} picked={profile.equipment} onToggle={item => change("equipment", toggle(profile.equipment, item))} idPrefix="equipment" format={item => equipmentLabels[item][locale]}/>
        <Choices legend={t("需要回避的部位（选填）", "Areas to avoid (optional)")} options={typedKeys(regionLabels)} picked={profile.excludedRegions} onToggle={item => change("excludedRegions", toggle(profile.excludedRegions, item))} idPrefix="region" format={item => regionLabels[item][locale]}/>
        <Choices legend={t("需要排除的动作模式（选填）", "Movement patterns to exclude (optional)")} options={typedKeys(patternLabels)} picked={profile.excludedPatterns} onToggle={item => change("excludedPatterns", toggle(profile.excludedPatterns, item))} idPrefix="pattern" format={item => patternLabels[item][locale]}/>
        <details><summary className="text-link small">{t("按名称排除具体动作（选填）", "Exclude individual exercises (optional)")}</summary>
          <div className="choice-group mt-3">{catalog.exercises.map(exercise => <label className="choice" key={exercise.id}><input type="checkbox" checked={profile.excludedExercises.includes(exercise.id)} onChange={() => change("excludedExercises", toggle(profile.excludedExercises, exercise.id))}/>{exercise.name[locale]}</label>)}</div>
        </details>
      </>}
      {step === 4 && <>
        <p className="muted">{t("选填近期完成的训练组。只有相同动作、余力和实际可用重量档位都明确时，才估算起始重量。", "Optional: enter recent sets. Starting loads require a matching exercise, known reps in reserve, and available weight increments.")}</p>
        {benchmarkFields.map((item, index) => {
          const exercise = catalog.exercises.find(entry => entry.id === item.exerciseId);
          return <fieldset className="panel stack" key={index}><legend>{t(`训练组 ${index + 1}`, `Set ${index + 1}`)}</legend>
            <label className="field">{t("动作", "Exercise")}<select value={item.exerciseId} onChange={e => changeBenchmark(index, "exerciseId", e.target.value)}><option value="">{t("请选择", "Choose an exercise")}</option>{catalog.exercises.filter(entry => entry.mode !== "bodyweight" && entry.mode !== "band" && entry.equipment.every(equipment => profile.equipment.includes(equipment))).map(entry => <option key={entry.id} value={entry.id}>{entry.name[locale]}</option>)}</select></label>
            <div className="cols"><label className="field">{t("训练日期", "Training date")}<input type="date" max={localDate()} value={item.date} onChange={e => changeBenchmark(index, "date", e.target.value)}/></label><label className="field">{exercise?.mode === "perHand" ? t("单只哑铃重量 (kg)", "Per-dumbbell weight (kg)") : exercise?.mode === "stack" ? t("器械重量 (kg)", "Machine setting (kg)") : t("总重量 (kg)", "Total load (kg)")}<input type="number" min=".001" max="500" step=".001" value={item.kg} onChange={e => changeBenchmark(index, "kg", e.target.value)}/></label><label className="field">{t("完成次数", "Reps completed")}<input type="number" value={item.reps} min="1" max="100" onChange={e => changeBenchmark(index, "reps", e.target.value)}/></label><label className="field">{t("余力 RIR（选填）", "Reps in reserve (optional)")}<input type="number" min="0" max="10" value={item.rir} onChange={e => changeBenchmark(index, "rir", e.target.value)}/></label></div>
            <label className="field">{t("确实可用的重量档位（选填，kg）", "Available load settings (optional, kg)")}<input placeholder="8, 10, 12" value={item.available} onChange={e => changeBenchmark(index, "available", e.target.value)}/><small>{t("用逗号分隔，计重方式与上面一致。", "Separate values with commas and use the same load convention.")}</small></label>
            <div><Button variant="quiet" onClick={() => setBenchmarkFields(current => current.filter((_, i) => i !== index))}><Trash2 size={16}/>{t("移除训练组", "Remove set")}</Button></div>
          </fieldset>;
        })}
        <div><Button variant="secondary" disabled={benchmarkFields.length >= 5} onClick={() => setBenchmarkFields(current => [...current, newBenchmark()])}><Plus size={17}/>{t("添加近期训练组", "Add a recent set")}</Button></div>
      </>}
    </div>}

    {step > 0 && guardChanged && <div className="alert danger" role="alert">{t("训练安全状态已更新。请重新完成筛查。", "Your safety status has changed. Complete screening again.")}</div>}
    {step === 5 && !guardChanged && preview && (preview.status === "blocked" ?
      <div className="panel stack" role="alert"><h2>{t("当前条件下无法生成计划", "No plan fits the current constraints")}</h2><ReasonList reasons={preview.reasons}/></div> :
      <PlanOverview plan={preview.plan} preview limited={preview.status === "limited"}/>)}
    {message && <div className="alert danger" role="alert">{message}</div>}
    {step === 5 && !guardChanged && preview?.status !== "blocked" && state.sessions.some(session => session.status === "inProgress") && <div className="alert info">{t("启用新计划将结束进行中的训练，已记录的组会保留。", "Activating a new plan ends the session in progress and keeps its logged sets.")}</div>}
    <div className="button-row">
      {step > 0 && guardChanged && <Button onClick={screenAgain}>{t("重新筛查", "Repeat screening")}</Button>}
      {step > 0 && !guardChanged && <Button variant="secondary" onClick={() => { setMessage(""); setStep(step - 1); }}><ArrowLeft size={17}/>{t("上一步", "Back")}</Button>}
      {step < 5 && (step === 0 || !guardChanged) && <Button data-testid="onboarding-next" disabled={pending} onClick={() => void forward()}>{step === 4 ? t("预览计划", "Preview plan") : t("下一步", "Continue")}<ArrowRight size={17}/></Button>}
      {step === 5 && !guardChanged && preview?.status !== "blocked" && <Button data-testid="activate-plan" disabled={pending} onClick={() => void activate()}><Check size={18}/>{pending ? t("正在保存计划…", "Saving your plan…") : t("启用这份计划", "Activate this plan")}</Button>}
    </div>
    {step === 0 && <p className="muted small flex items-start gap-2"><ClipboardList size={16}/>{t("筛查用于判断应用能否提供一般抗阻训练安排。", "Screening determines whether the app can provide a general resistance-training plan.")}</p>}
  </section>;
}
