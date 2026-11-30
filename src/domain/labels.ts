import type { EquipmentId, Goal, MuscleId, PatternId, RegionId, Translation, Weekday } from "./types";

export const weekdays: Weekday[] = [1, 2, 3, 4, 5, 6, 7];
export const weekdayLabels: Record<Weekday, Translation> = {
  1: { zh: "周一", en: "Monday" }, 2: { zh: "周二", en: "Tuesday" }, 3: { zh: "周三", en: "Wednesday" },
  4: { zh: "周四", en: "Thursday" }, 5: { zh: "周五", en: "Friday" }, 6: { zh: "周六", en: "Saturday" }, 7: { zh: "周日", en: "Sunday" },
};
export const goalLabels: Record<Goal, Translation> = {
  muscle: { zh: "增肌", en: "Build muscle" }, strength: { zh: "力量提升", en: "Get stronger" },
  fatLoss: { zh: "减脂", en: "Fat loss" }, fitness: { zh: "综合体能", en: "General fitness" },
};
export const equipmentLabels: Record<EquipmentId, Translation> = {
  dumbbell: { zh: "哑铃", en: "Dumbbells" }, band: { zh: "弹力带", en: "Resistance band" },
  bandAnchor: { zh: "弹力带固定点", en: "Rated band anchor" }, bench: { zh: "训练凳", en: "Bench" },
  barbell: { zh: "杠铃", en: "Barbell" }, rack: { zh: "深蹲架", en: "Rack" },
  safeties: { zh: "安全杠", en: "Rack safeties" }, cable: { zh: "绳索器械", en: "Cable station" },
  legPress: { zh: "腿举机", en: "Leg press" }, legCurl: { zh: "腿弯举机", en: "Leg curl machine" },
  chestPress: { zh: "推胸机", en: "Chest press machine" }, latPulldown: { zh: "高位下拉机", en: "Lat pulldown" },
  seatedRow: { zh: "坐姿划船机", en: "Seated row machine" },
};
export const muscleLabels: Record<MuscleId, Translation> = {
  quads: { zh: "股四头肌", en: "Quadriceps" }, glutes: { zh: "臀部", en: "Glutes" },
  hamstrings: { zh: "大腿后侧", en: "Hamstrings" }, chest: { zh: "胸部", en: "Chest" },
  back: { zh: "背部", en: "Back" }, shoulders: { zh: "肩部", en: "Shoulders" },
  biceps: { zh: "肱二头肌", en: "Biceps" }, triceps: { zh: "肱三头肌", en: "Triceps" },
  core: { zh: "核心", en: "Core" }, calves: { zh: "小腿", en: "Calves" },
};
export const patternLabels: Record<PatternId, Translation> = {
  squat: { zh: "膝主导", en: "Knee-dominant" }, hinge: { zh: "髋主导", en: "Hip-dominant" },
  push: { zh: "上肢推", en: "Upper push" }, pull: { zh: "上肢拉", en: "Upper pull" },
  core: { zh: "核心", en: "Core" }, calf: { zh: "提踵", en: "Calf raise" },
  arms: { zh: "手臂", en: "Arms" }, shoulders: { zh: "肩部辅助", en: "Shoulder accessory" },
  kneeFlexion: { zh: "屈膝辅助", en: "Knee flexion" },
};
export const regionLabels: Record<RegionId, Translation> = {
  shoulder: { zh: "肩", en: "Shoulder" }, elbow: { zh: "肘", en: "Elbow" }, wrist: { zh: "腕", en: "Wrist" },
  back: { zh: "背 / 腰", en: "Back" }, hip: { zh: "髋", en: "Hip" }, knee: { zh: "膝", en: "Knee" }, ankle: { zh: "踝", en: "Ankle" },
};
export const dayKindLabels = {
  full: { zh: "全身训练", en: "Full body" }, upper: { zh: "上肢训练", en: "Upper body" },
  lower: { zh: "下肢训练", en: "Lower body" }, rest: { zh: "休息", en: "Rest" },
};
