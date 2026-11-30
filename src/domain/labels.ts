import type { EquipmentId, ExperienceLevel, Goal, MuscleId, PatternId, RegionId, SplitPreference, Translation, Weekday } from "./types";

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
    desc: { zh: "0–3 个月 · 动作友好、全身打基础", en: "0–3 mo · Simple movements, full-body base" },
  },
  intermediate: {
    label: { zh: "有一定基础", en: "Intermediate" },
    desc: { zh: "3–12 个月 · 经典分化、稳步进阶", en: "3–12 mo · Classic splits, steady progress" },
  },
  advanced: {
    label: { zh: "规律训练者", en: "Experienced" },
    desc: { zh: "1 年以上 · 高容量与推拉腿分化", en: "1+ yr · Higher volume & PPL splits" },
  },
};
export const splitLabels: Record<SplitPreference, Translation> = {
  auto: { zh: "智能推荐", en: "Smart auto" },
  full: { zh: "全身训练", en: "Full body" },
  upperLower: { zh: "上下肢分化", en: "Upper / lower" },
  ppl: { zh: "推拉腿分化", en: "Push / pull / legs" },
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
export const dayKindLabels = {
  full: { zh: "全身训练", en: "Full body" },
  upper: { zh: "上肢训练", en: "Upper body" },
  lower: { zh: "下肢训练", en: "Lower body" },
  push: { zh: "推类训练（胸肩三头）", en: "Push (Chest & Shoulders)" },
  pull: { zh: "拉类训练（背与二头）", en: "Pull (Back & Biceps)" },
  legs: { zh: "下肢与核心", en: "Legs & Core" },
  rest: { zh: "休息", en: "Rest" },
};
export const warmupCues: Record<keyof typeof dayKindLabels, Translation> = {
  full: {
    zh: "热身建议（2–3 分钟）：猫牛式伸展 8 次 + 徒手深蹲 10 次 + 肩关节绕环，主项前做 1 组半重热身。",
    en: "Warm-up (2–3 min): 8 cat-cows + 10 bodyweight squats + arm circles, plus 1 light ramp-up set on the first lift.",
  },
  upper: {
    zh: "热身建议（2–3 分钟）：弹力带/徒手肩外旋 12 次 + 俯卧撑或轻重量推拉热身 1 组，激活肩胛稳定。",
    en: "Warm-up (2–3 min): 12 band/bodyweight shoulder external rotations + 1 light feeder set to prep your scapulae.",
  },
  lower: {
    zh: "热身建议（2–3 分钟）：90/90 髋关节活动 + 徒手臀桥 10 次 + 徒手深蹲 10 次，深蹲/硬拉前做 1–2 组渐进热身。",
    en: "Warm-up (2–3 min): 90/90 hip openers + 10 glute bridges + 10 bodyweight squats before loading.",
  },
  push: {
    zh: "热身建议（2–3 分钟）：肩袖外旋激活 12 次 + 墙壁天使 10 次，首项卧推/肩推前做 1–2 组轻重量适应。",
    en: "Warm-up (2–3 min): 12 scapular/rotator cuff warm-ups + 1–2 light sets on your primary press.",
  },
  pull: {
    zh: "热身建议（2–3 分钟）：弹力带拉背或肩胛后缩 12 次 + 轻重量划船/下拉 1 组找背部发力感。",
    en: "Warm-up (2–3 min): 12 scapular retractions + 1 light feeder set on your first pull to cue your lats.",
  },
  legs: {
    zh: "热身建议（2–3 分钟）：髋屈伸动态拉伸 + 踝关节前移 + 10 次徒手深蹲，激活臀腿与核心。",
    en: "Warm-up (2–3 min): Dynamic hip hinges + ankle mobility + 10 bodyweight squats before loading.",
  },
  rest: {
    zh: "主动恢复：保持日常步行或 10 分钟轻度拉伸，帮助肌肉与神经系统恢复。",
    en: "Active recovery: light walking or 10 min gentle mobility helps muscle and nervous system recovery.",
  },
};
