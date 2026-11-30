export type Locale = "zh" | "en";
export type Theme = "system" | "light" | "dark";
export type Translation = Record<Locale, string>;
export type Weekday = 1 | 2 | 3 | 4 | 5 | 6 | 7;
export type Goal = "strength" | "muscle" | "fatLoss" | "fitness";
export type EquipmentId = "dumbbell" | "band" | "bandAnchor" | "bench" | "barbell" | "rack" | "safeties" | "cable" | "legPress" | "legCurl" | "chestPress" | "latPulldown" | "seatedRow";
export type MuscleId = "quads" | "glutes" | "hamstrings" | "chest" | "back" | "shoulders" | "biceps" | "triceps" | "core" | "calves";
export type PatternId = "squat" | "hinge" | "push" | "pull" | "core" | "calf" | "arms" | "shoulders" | "kneeFlexion";
export type RegionId = "shoulder" | "elbow" | "wrist" | "back" | "hip" | "knee" | "ankle";
export type WeightedMode = "total" | "perHand" | "stack";
export type LoadMode = WeightedMode | "bodyweight" | "band";
export type Range = [number, number];

export interface Benchmark {
  exerciseId: string;
  date: string;
  grams: number;
  reps: number;
  rir: number | null;
  mode: WeightedMode;
  availableGrams: number[];
}

export interface TrainingProfile {
  ageConfirmed: boolean;
  screening: "clear" | "flagged" | "unknown";
  goal: Goal;
  days: Weekday[];
  maxDays: number;
  minutes: number;
  equipment: EquipmentId[];
  trainingMonths: number | null;
  consistentWeeks: number | null;
  technique: "independent" | "learning" | "unknown";
  performance: "stable" | "variable" | "unknown";
  recovery: "normal" | "limited" | "unknown";
  priorityMuscles: MuscleId[];
  excludedExercises: string[];
  excludedPatterns: PatternId[];
  excludedRegions: RegionId[];
  benchmarks: Benchmark[];
}

export interface Exercise {
  id: string;
  name: Translation;
  instructions: Translation;
  cautions: Translation;
  primary: MuscleId[];
  secondary: MuscleId[];
  volumeMuscle: MuscleId;
  equipment: EquipmentId[];
  difficulty: 1 | 2 | 3;
  kind: "compound" | "isolation";
  pattern: PatternId;
  regions: RegionId[];
  substitutes: string[];
  mode: LoadMode;
  unilateral: boolean;
}

export interface ExerciseCatalog {
  version: string;
  exercises: Exercise[];
}

export interface PlanInput {
  profile: TrainingProfile;
  asOfDate: string;
  painPaused?: boolean;
}

export interface PlanReason {
  code: string;
  params?: Record<string, string | number>;
}

export type SubstitutePrescription = Pick<ExercisePrescription, "exerciseId" | "sets" | "reps" | "rir" | "restSeconds" | "initialLoadGrams">;

export interface ExercisePrescription {
  exerciseId: string;
  sets: number;
  reps: Range;
  rir: Range;
  restSeconds: number;
  initialLoadGrams: number | null;
  substitutes: SubstitutePrescription[];
}

export interface PlanDay {
  weekday: Weekday;
  kind: "rest" | "full" | "upper" | "lower";
  estimatedSeconds: number;
  exercises: ExercisePrescription[];
}

export interface PlanDraft {
  algorithmVersion: string;
  catalogVersion: string;
  asOfDate: string;
  profile: TrainingProfile;
  tier: "conservative" | "standard";
  split: "full" | "upperLower";
  days: PlanDay[];
  volume: Record<MuscleId, { sets: number; frequency: number }>;
  reasons: PlanReason[];
  gaps: PatternId[];
}

export type PlanResult =
  | { status: "ready" | "limited"; plan: PlanDraft }
  | { status: "blocked"; reasons: PlanReason[] };

export interface StoredPlan extends PlanDraft {
  id: string;
  revision: number;
  createdAt: string;
}

export interface SessionExercise extends ExercisePrescription {
  name: Translation;
  mode: LoadMode;
  unilateral: boolean;
  planExerciseId: string;
}

export type ActualLoad =
  | { mode: WeightedMode; grams: number }
  | { mode: "bodyweight" }
  | { mode: "band"; label: string | null };

export interface SetLog {
  exerciseId: string;
  setIndex: number;
  load: ActualLoad | null;
  reps: number | null;
  rir: number | null;
  fatigue: number | null;
  notes: string;
  status: "completed" | "skipped" | "stopped";
}

export interface WorkoutSession {
  id: string;
  planId: string;
  planRevision: number;
  weekday: Weekday;
  startedAt: string;
  endedAt: string | null;
  status: "inProgress" | "completed" | "stopped";
  pain: boolean;
  exercises: SessionExercise[];
  sets: SetLog[];
}

export interface AppState {
  revision: number;
  locale: Locale;
  theme: Theme;
  profile: TrainingProfile | null;
  plans: StoredPlan[];
  activePlanId: string | null;
  sessions: WorkoutSession[];
  painPaused: boolean;
  safetyEventId: string | null;
  resetId: string | null;
}
