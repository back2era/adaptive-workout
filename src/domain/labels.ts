import type { DayKind, EquipmentId, ExperienceLevel, Goal, MuscleId, PatternId, RegionId, SplitPreference, Translation, Weekday } from "./types";

export const weekdays: Weekday[] = [1, 2, 3, 4, 5, 6, 7];
export const weekdayLabels: Record<Weekday, Translation> = {
  1: { zh: "周一", en: "Monday" },
  2: { zh: "周二", en: "Tuesday" },
  3: { zh: "周三", en: "Wednesday" },
  4: { zh: "周四", en: "Thursday" },
  5: { zh: "周五", en: "Friday" },
  6: { zh: "周六", en: "Saturday" },
  7: { zh: "周日", en: "Sunday" },
};
export const goalLabels: Record<Goal, Translation> = {
  muscle: { zh: "增肌塑形", en: "Build muscle" },
  strength: { zh: "提升力量", en: "Get stronger" },
  fatLoss: { zh: "减脂紧致", en: "Fat loss" },
  fitness: { zh: "综合体能", en: "General fitness" },
};
export const experienceLabels: Record<ExperienceLevel, { label: Translation; desc: Translation }> = {
  beginner: {
    label: { zh: "新手入门", en: "Beginner" },
    desc: { zh: "0–3 个月 · 动作友好、高频打基础", en: "0–3 mo · Friendly movements, solid base" },
  },
  intermediate: {
    label: { zh: "有一定基础", en: "Intermediate" },
    desc: { zh: "3–12 个月 · 经典三分化胸背腿", en: "3–12 mo · Classic 3-day chest/back/legs" },
  },
  advanced: {
    label: { zh: "规律训练者", en: "Experienced" },
    desc: { zh: "1 年以上 · 四/五分化精准雕琢", en: "1+ yr · 4/5-way split precision" },
  },
};
export const splitLabels: Record<SplitPreference, Translation> = {
  auto: { zh: "智能推荐", en: "Smart auto" },
  twoSplit: { zh: "两分化（上下肢）", en: "2-Split (Upper/Lower)" },
  threeSplit: { zh: "三分化（胸·背·腿）", en: "3-Split (Chest/Back/Legs)" },
  fourSplit: { zh: "四分化（胸·背·肩臂·腿）", en: "4-Split (Chest/Back/Shoulders+Arms/Legs)" },
  fiveSplit: { zh: "五分化（胸·背·肩·手臂·腿）", en: "5-Split (Chest/Back/Shoulders/Arms/Legs)" },
  full: { zh: "全身训练", en: "Full body" },
  upperLower: { zh: "上下肢分化", en: "Upper / lower" },
  ppl: { zh: "推拉腿分化", en: "Push / pull / legs" },
};
export const splitShortLabels: Record<"twoSplit" | "threeSplit" | "fourSplit" | "fiveSplit", { title: Translation; sub: Translation }> = {
  twoSplit: {
    title: { zh: "两分化", en: "2-Split" },
    sub: { zh: "上肢 · 下肢循环", en: "Upper · Lower cycle" },
  },
  threeSplit: {
    title: { zh: "三分化", en: "3-Split" },
    sub: { zh: "胸 · 背 · 腿（大众最稳）", en: "Chest · Back · Legs" },
  },
  fourSplit: {
    title: { zh: "四分化", en: "4-Split" },
    sub: { zh: "胸 · 背 · 肩臂 · 腿", en: "Chest · Back · Shoulders/Arms · Legs" },
  },
  fiveSplit: {
    title: { zh: "五分化", en: "5-Split" },
    sub: { zh: "胸 · 背 · 肩 · 手臂 · 腿", en: "Chest · Back · Shoulders · Arms · Legs" },
  },
};
export const equipmentLabels: Record<EquipmentId, Translation> = {
  dumbbell: { zh: "哑铃", en: "Dumbbells" },
  band: { zh: "弹力带", en: "Resistance band" },
  bandAnchor: { zh: "弹力带固定点", en: "Rated band anchor" },
  bench: { zh: "训练凳", en: "Bench" },
  barbell: { zh: "杠铃", en: "Barbell" },
  rack: { zh: "深蹲架", en: "Rack" },
  safeties: { zh: "安全杠", en: "Rack safeties" },
  cable: { zh: "绳索器械", en: "Cable station" },
  legPress: { zh: "腿举机", en: "Leg press" },
  legCurl: { zh: "腿弯举机", en: "Leg curl machine" },
  chestPress: { zh: "推胸机", en: "Chest press machine" },
  latPulldown: { zh: "高位下拉机", en: "Lat pulldown" },
  seatedRow: { zh: "坐姿划船机", en: "Seated row machine" },
};
export const muscleLabels: Record<MuscleId, Translation> = {
  quads: { zh: "股四头肌", en: "Quadriceps" },
  glutes: { zh: "臀部", en: "Glutes" },
  hamstrings: { zh: "大腿后侧", en: "Hamstrings" },
  chest: { zh: "胸部", en: "Chest" },
  back: { zh: "背部", en: "Back" },
  shoulders: { zh: "肩部", en: "Shoulders" },
  biceps: { zh: "肱二头肌", en: "Biceps" },
  triceps: { zh: "肱三头肌", en: "Triceps" },
  core: { zh: "核心", en: "Core" },
  calves: { zh: "小腿", en: "Calves" },
};
export const patternLabels: Record<PatternId, Translation> = {
  squat: { zh: "膝主导", en: "Knee-dominant" },
  hinge: { zh: "髋主导", en: "Hip-dominant" },
  push: { zh: "上肢推", en: "Upper push" },
  pull: { zh: "上肢拉", en: "Upper pull" },
  core: { zh: "核心", en: "Core" },
  calf: { zh: "提踵", en: "Calf raise" },
  arms: { zh: "手臂", en: "Arms" },
  shoulders: { zh: "肩部辅助", en: "Shoulder accessory" },
  kneeFlexion: { zh: "屈膝辅助", en: "Knee flexion" },
};
export const regionLabels: Record<RegionId, Translation> = {
  shoulder: { zh: "肩部保护", en: "Shoulder" },
  elbow: { zh: "肘部保护", en: "Elbow" },
  wrist: { zh: "手腕保护", en: "Wrist" },
  back: { zh: "腰背保护", en: "Lower back" },
  hip: { zh: "髋部保护", en: "Hip" },
  knee: { zh: "膝盖保护", en: "Knee" },
  ankle: { zh: "脚踝保护", en: "Ankle" },
};
export const dayKindLabels: Record<DayKind, Translation> = {
  full: { zh: "全身训练", en: "Full body" },
  upper: { zh: "上肢训练", en: "Upper body" },
  lower: { zh: "下肢训练", en: "Lower body" },
  push: { zh: "推类训练（胸肩三头）", en: "Push (Chest & Shoulders)" },
  pull: { zh: "拉类训练（背与二头）", en: "Pull (Back & Biceps)" },
  legs: { zh: "腿部训练", en: "Legs" },
  chest: { zh: "胸部专攻", en: "Chest" },
  back: { zh: "背部专攻", en: "Back" },
  shoulders: { zh: "肩部专攻", en: "Shoulders" },
  arms: { zh: "手臂专攻", en: "Arms" },
  chestTriceps: { zh: "胸部与三头", en: "Chest & Triceps" },
  backBiceps: { zh: "背部与二头", en: "Back & Biceps" },
  legsShoulders: { zh: "腿部与肩", en: "Legs & Shoulders" },
  shouldersArms: { zh: "肩部与手臂", en: "Shoulders & Arms" },
  rest: { zh: "休息", en: "Rest" },
};

const upperWarmup: Translation = {
  zh: "热身建议（2–3 分钟）：肩袖外旋激活 12 次 + 肩胛绕环，首个复合推/拉动作先做 1–2 组轻重量热身。",
  en: "Warm-up (2–3 min): 12 rotator cuff external rotations + arm circles, then 1–2 light ramp-up sets on your primary lift.",
};
const lowerWarmup: Translation = {
  zh: "热身建议（2–3 分钟）：90/90 髋关节活动 + 徒手深蹲 10 次，杠铃深蹲/硬拉前做 2 组渐进空杆热身。",
  en: "Warm-up (2–3 min): 90/90 hip openers + 10 bodyweight squats, then 2 progressive warm-up sets before loading.",
};

export const warmupCues: Record<DayKind, Translation> = {
  full: lowerWarmup,
  upper: upperWarmup,
  lower: lowerWarmup,
  push: upperWarmup,
  pull: upperWarmup,
  legs: lowerWarmup,
  chest: upperWarmup,
  back: upperWarmup,
  shoulders: upperWarmup,
  arms: upperWarmup,
  chestTriceps: upperWarmup,
  backBiceps: upperWarmup,
  legsShoulders: lowerWarmup,
  shouldersArms: upperWarmup,
  rest: {
    zh: "主动恢复：保持日常步行或 10 分钟轻度拉伸，帮助肌肉与神经系统恢复。",
    en: "Active recovery: light walking or 10 min gentle mobility helps muscle and nervous system recovery.",
  },
};
