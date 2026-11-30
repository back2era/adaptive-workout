import { defaultRules, type TrainingRules } from './rules';
import type {
  Benchmark, Exercise, ExerciseCatalog, ExercisePrescription, MuscleId, PatternId,
  PlanDay, PlanDraft, PlanInput, PlanReason, PlanResult, TrainingProfile, Weekday,
} from './types';

type Tier = PlanDraft['tier'];
type TrainingDayKind = Exclude<PlanDay['kind'], 'rest'>;
type WorkingExercise = { exercise: Exercise; prescription: ExercisePrescription };
type WorkingDay = { weekday: Weekday; kind: TrainingDayKind; items: WorkingExercise[] };

const muscles = ['quads', 'glutes', 'hamstrings', 'chest', 'back', 'shoulders', 'biceps', 'triceps', 'core', 'calves'] as const;
const equipment = ['dumbbell', 'band', 'bandAnchor', 'bench', 'barbell', 'rack', 'safeties', 'cable', 'legPress',
  'legCurl', 'chestPress', 'latPulldown', 'seatedRow'] as const;
const patterns = ['squat', 'hinge', 'push', 'pull', 'core', 'calf', 'arms', 'shoulders', 'kneeFlexion'] as const;
const regions = ['shoulder', 'elbow', 'wrist', 'back', 'hip', 'knee', 'ankle'] as const;
const goalReason = { fitness: 'goalFitness', fatLoss: 'goalFatLoss', strength: 'goalStrength', muscle: 'goalMuscle' } as const;
const weightedModes = ['total', 'perHand', 'stack'] as const;
const millisecondsPerDay = 86_400_000;

function compareStrings(left: string, right: string) {
  return left === right ? 0 : left < right ? -1 : 1;
}

function orderedStrings<T extends string>(items: T[]) {
  return [...new Set(items)].sort(compareStrings);
}

function integerWithin(value: unknown, low: number, high: number): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= low && value <= high;
}

function isOneOf<T>(value: unknown, options: readonly T[]) {
  return options.some((option) => option === value);
}

function isListOf<T>(value: unknown, options: readonly T[]) {
  return Array.isArray(value) && value.every((item) => isOneOf(item, options));
}

function epochDay(date: string) {
  if (typeof date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return Number.NaN;
  const time = Date.parse(date);
  return Number.isFinite(time) && new Date(time).toISOString().slice(0, 10) === date
    ? time / millisecondsPerDay
    : Number.NaN;
}

function validBenchmark(benchmark: Benchmark, evaluationDay: number, rules: TrainingRules) {
  if (!benchmark || typeof benchmark.exerciseId !== 'string' || !benchmark.exerciseId.trim()) return false;
  const day = epochDay(benchmark.date);
  const { maximumGrams, maximumReps, maximumRir } = rules.startingLoad;
  return Number.isFinite(day) && day <= evaluationDay && isOneOf(benchmark.mode, weightedModes) &&
    integerWithin(benchmark.grams, 1, maximumGrams) && integerWithin(benchmark.reps, 1, maximumReps) &&
    (benchmark.rir === null || integerWithin(benchmark.rir, 0, maximumRir)) &&
    Array.isArray(benchmark.availableGrams) && benchmark.availableGrams.every((weight) => integerWithin(weight, 1, maximumGrams));
}

function inputIssue(profile: TrainingProfile, evaluationDay: number, rules: TrainingRules): PlanReason | undefined {
  let field: string | undefined;
  if (!Number.isFinite(evaluationDay)) field = 'asOfDate';
  else if (!isOneOf(profile.goal, ['fitness', 'fatLoss', 'strength', 'muscle'])) field = 'goal';
  else if (!isListOf(profile.days, rules.weekdays) || profile.days.length === 0 || profile.days.length > rules.weekdays.length) field = 'days';
  else if (!integerWithin(profile.maxDays, 1, rules.weekdays.length)) field = 'maxDays';
  else if (!integerWithin(profile.minutes, rules.minimumMinutes, rules.maximumMinutes)) field = 'minutes';
  else if (!isListOf(profile.equipment, equipment)) field = 'equipment';
  else if (profile.experience !== undefined && !isOneOf(profile.experience, ['beginner', 'intermediate', 'advanced'])) field = 'experience';
  else if (profile.splitPreference !== undefined && !isOneOf(profile.splitPreference, ['auto', 'full', 'upperLower', 'ppl'])) field = 'splitPreference';
  else if (profile.trainingMonths !== null && !integerWithin(profile.trainingMonths, 0, Number.MAX_SAFE_INTEGER)) field = 'trainingMonths';
  else if (profile.consistentWeeks !== null && !integerWithin(profile.consistentWeeks, 0, Number.MAX_SAFE_INTEGER)) field = 'consistentWeeks';
  else if (!isOneOf(profile.technique, ['independent', 'learning', 'unknown'])) field = 'technique';
  else if (!isOneOf(profile.performance, ['stable', 'variable', 'unknown'])) field = 'performance';
  else if (!isOneOf(profile.recovery, ['normal', 'limited', 'unknown'])) field = 'recovery';
  else if (!isListOf(profile.priorityMuscles, muscles)) field = 'priorityMuscles';
  else if (!isListOf(profile.excludedPatterns, patterns)) field = 'excludedPatterns';
  else if (!isListOf(profile.excludedRegions, regions)) field = 'excludedRegions';
  else if (!Array.isArray(profile.excludedExercises) || profile.excludedExercises.some((id) => typeof id !== 'string' || !id.trim())) field = 'excludedExercises';
  if (field) return { code: 'invalidInput', params: { field } };
  if (!Array.isArray(profile.benchmarks) || profile.benchmarks.some((benchmark) => !validBenchmark(benchmark, evaluationDay, rules))) {
    return { code: 'invalidBenchmark', params: { field: 'benchmarks' } };
  }
}

function normalizeProfile(profile: TrainingProfile): TrainingProfile {
  const benchmarks = profile.benchmarks.map(({ exerciseId, date, grams, reps, rir, mode, availableGrams }) => ({
    exerciseId, date, grams, reps, rir, mode, availableGrams: [...new Set(availableGrams)].sort((left, right) => left - right),
  }));
  const uniqueBenchmarks = new Map(benchmarks.map((benchmark) => [JSON.stringify(benchmark), benchmark]));
  return {
    ageConfirmed: profile.ageConfirmed,
    screening: profile.screening,
    goal: profile.goal,
    days: [...new Set(profile.days)].sort((left, right) => left - right),
    maxDays: profile.maxDays,
    minutes: profile.minutes,
    equipment: orderedStrings(profile.equipment),
    ...(profile.experience ? { experience: profile.experience } : {}),
    ...(profile.equipmentPreset ? { equipmentPreset: profile.equipmentPreset } : {}),
    ...(profile.splitPreference ? { splitPreference: profile.splitPreference } : {}),
    trainingMonths: profile.trainingMonths,
    consistentWeeks: profile.consistentWeeks,
    technique: profile.technique,
    performance: profile.performance,
    recovery: profile.recovery,
    priorityMuscles: orderedStrings(profile.priorityMuscles),
    excludedExercises: orderedStrings(profile.excludedExercises),
    excludedPatterns: orderedStrings(profile.excludedPatterns),
    excludedRegions: orderedStrings(profile.excludedRegions),
    benchmarks: [...uniqueBenchmarks.entries()].sort(([left], [right]) => compareStrings(left, right)).map(([, benchmark]) => benchmark),
  };
}

function assess(profile: TrainingProfile, rules: TrainingRules): Tier {
  if (profile.experience === 'intermediate' || profile.experience === 'advanced') {
    return 'standard';
  }
  if (profile.experience === 'beginner') {
    return 'conservative';
  }
  return profile.consistentWeeks !== null && profile.consistentWeeks >= rules.standardTrainingWeeks &&
    profile.technique === 'independent' && profile.performance === 'stable' && profile.recovery === 'normal'
    ? 'standard'
    : 'conservative';
}

function dayKindSequence(split: PlanDraft['split'], count: number): TrainingDayKind[] {
  if (split === 'full') return Array.from({ length: count }, () => 'full');
  if (split === 'upperLower') {
    return Array.from({ length: count }, (_, i) => (i % 2 === 0 ? 'upper' : 'lower'));
  }
  // Push / Pull / Legs (and PPL + Upper/Lower for 4–5 days)
  const pplCycle: TrainingDayKind[] = ['push', 'pull', 'legs', 'upper', 'lower'];
  return pplCycle.slice(0, count);
}

function chooseDays(available: Weekday[], count: number, split: PlanDraft['split'], rules: TrainingRules) {
  let selected: Weekday[] | undefined;
  let selectedGaps: number[] | undefined;
  const sequence = dayKindSequence(split, count);

  function check(days: Weekday[]) {
    const cycleLength = rules.weekdays.length;
    const byType = new Map<TrainingDayKind, Weekday[]>();
    days.forEach((day, idx) => {
      const kind = sequence[idx];
      const bucket = byType.get(kind) ?? [];
      bucket.push(day);
      byType.set(kind, bucket);
    });

    const gaps = [...byType.values()].flatMap((group) =>
      group.map((day, index) => (group[index + 1] ?? group[0] + cycleLength) - day),
    ).sort((left, right) => left - right);

    if (gaps[0] < rules.minimumSameTypeDayGap) return;
    // When using 4–5 day PPL+UL, ensure consecutive push/pull/upper or legs/lower aren't identical stress back-to-back if avoidable
    const firstDifference = selectedGaps?.findIndex((gap, index) => gap !== gaps[index]) ?? -1;
    if (!selectedGaps || (firstDifference !== -1 && gaps[firstDifference] > selectedGaps[firstDifference])) {
      selected = days;
      selectedGaps = gaps;
    }
  }

  function enumerate(start: number, days: Weekday[]) {
    const needed = count - days.length;
    if (needed === 0) {
      check(days);
      return;
    }
    for (let index = start; index <= available.length - needed; index += 1) {
      enumerate(index + 1, [...days, available[index]]);
    }
  }

  enumerate(0, []);
  return selected;
}

function scoreExercise(exercise: Exercise, profile: TrainingProfile, tier: Tier, familiar: Set<string>) {
  let score = 0;
  if (familiar.has(exercise.id)) score += 200;

  const isExperienced = profile.experience === 'intermediate' || profile.experience === 'advanced' || tier === 'standard';
  const hasBarbell = exercise.equipment.includes('barbell');
  const hasFreeWeight = exercise.equipment.includes('dumbbell') || exercise.equipment.includes('cable');
  const hasMachine = exercise.equipment.some((eq) => isOneOf(eq, ['legPress', 'legCurl', 'chestPress', 'latPulldown', 'seatedRow']));

  if (isExperienced) {
    if (exercise.kind === 'compound') {
      if (hasBarbell) score += 100;
      else if (hasFreeWeight) score += 78;
      else if (hasMachine) score += 62;
      else if (exercise.equipment.includes('band')) score += 35;
      else score += 20;
    } else {
      if (hasFreeWeight || hasMachine) score += 45;
      else score += 20;
    }
    if (exercise.difficulty === 2) score += 15;
    if (exercise.difficulty === 3 && profile.experience === 'advanced') score += 18;
  } else {
    // True beginner: prioritize supported machines & stable dumbbells over heavy spinal-loaded barbells
    if (exercise.kind === 'compound') {
      if (hasMachine) score += 90;
      else if (hasFreeWeight) score += 78;
      else if (exercise.equipment.length === 0) score += 55;
      else if (exercise.equipment.includes('band')) score += 48;
      else if (hasBarbell) score += 30;
    } else {
      score += hasMachine || hasFreeWeight ? 40 : 25;
    }
    if (exercise.difficulty === 1) score += 12;
  }

  return score;
}

function availableExercises(profile: TrainingProfile, all: Exercise[], tier: Tier, evaluationDay: number, rules: TrainingRules) {
  const difficultyLimit = profile.experience === 'advanced' ? 3 :
    profile.experience === 'intermediate' ? 2 : rules.tiers[tier].difficultyLimit;
  const haveEquipment = new Set(profile.equipment);
  const familiar = new Set(profile.benchmarks.filter((benchmark) => evaluationDay - epochDay(benchmark.date) <= rules.startingLoad.days)
    .map((benchmark) => benchmark.exerciseId));
  const useSmartScoring = profile.experience !== undefined || tier === 'standard';

  return all.filter((exercise) => exercise.difficulty <= difficultyLimit &&
    !profile.excludedExercises.includes(exercise.id) && !profile.excludedPatterns.includes(exercise.pattern) &&
    !exercise.regions.some((region) => profile.excludedRegions.includes(region)) &&
    exercise.equipment.every((item) => haveEquipment.has(item)))
    .sort((left, right) => {
      if (useSmartScoring) {
        return scoreExercise(right, profile, tier, familiar) - scoreExercise(left, profile, tier, familiar) ||
          compareStrings(left.id, right.id);
      }
      return Number(familiar.has(right.id)) - Number(familiar.has(left.id)) ||
        left.difficulty - right.difficulty || compareStrings(left.id, right.id);
    });
}

function startingWeight(exercise: Exercise, reps: number, benchmarks: Benchmark[], evaluationDay: number, rules: TrainingRules) {
  const { minimumRir, days, percent } = rules.startingLoad;
  const matches = benchmarks.filter((benchmark) => benchmark.exerciseId === exercise.id &&
    benchmark.mode === exercise.mode && evaluationDay - epochDay(benchmark.date) <= days &&
    benchmark.reps >= reps && benchmark.rir !== null && benchmark.rir >= minimumRir && benchmark.availableGrams.length > 0)
    .sort((left, right) => compareStrings(right.date, left.date) || left.grams - right.grams);
  const match = matches[0];
  if (!match) return null;
  const maximum = Math.floor(match.grams * percent / 100);
  return match.availableGrams.findLast((weight) => weight <= maximum) ?? null;
}

function prescribe(exercise: Exercise, sets: number, strengthMain: boolean, tier: Tier, profile: TrainingProfile, evaluationDay: number, rules: TrainingRules): ExercisePrescription {
  const reps = exercise.kind === 'isolation' ? rules.reps.accessory :
    strengthMain && tier === 'standard' ? rules.reps.strength : rules.reps.main;
  return {
    exerciseId: exercise.id,
    sets,
    reps: [...reps],
    rir: [...rules.tiers[tier].rir],
    restSeconds: strengthMain ? rules.restSeconds.strength : exercise.kind === 'compound' ? rules.restSeconds.compound : rules.restSeconds.accessory,
    initialLoadGrams: startingWeight(exercise, reps[1], profile.benchmarks, evaluationDay, rules),
    substitutes: [],
  };
}

function itemSeconds({ exercise, prescription }: WorkingExercise, rules: TrainingRules) {
  const { setup, rep, loadedCompoundWarmup } = rules.timeSeconds;
  const warmup = exercise.kind === 'compound' && isOneOf(exercise.mode, weightedModes) ? loadedCompoundWarmup : 0;
  const sideCount = exercise.unilateral ? 2 : 1;
  return setup + warmup + prescription.sets * prescription.reps[1] * sideCount * rep + (prescription.sets - 1) * prescription.restSeconds;
}

function estimateSeconds(items: WorkingExercise[], rules: TrainingRules) {
  return rules.timeSeconds.generalWarmup + rules.timeSeconds.buffer + items.reduce((total, item) => total + itemSeconds(item, rules), 0);
}

function lower(exercise: Exercise) {
  return isOneOf(exercise.pattern, ['squat', 'hinge', 'calf', 'core', 'kneeFlexion']);
}

function fitsDayKind(exercise: Exercise, kind: TrainingDayKind) {
  if (kind === 'full') return true;
  if (kind === 'upper') return !lower(exercise);
  if (kind === 'lower') return lower(exercise);
  if (kind === 'push') return exercise.pattern === 'push' || exercise.pattern === 'shoulders' || exercise.volumeMuscle === 'triceps';
  if (kind === 'pull') return exercise.pattern === 'pull' || exercise.volumeMuscle === 'biceps';
  // legs
  return lower(exercise);
}

function targetSets(muscle: MuscleId, profile: TrainingProfile, tier: Tier, rules: TrainingRules) {
  const tierRules = rules.tiers[tier];
  const bonus = profile.priorityMuscles.includes(muscle) ? rules.priorityBonusSets : 0;
  return Math.min(tierRules.targetSets + bonus, tierRules.weeklySetLimit);
}

function selectCore(kind: TrainingDayKind, index: number, candidates: Exercise[], currentSets: Map<MuscleId, number>,
  profile: TrainingProfile, makeItems: (exercises: Exercise[]) => WorkingExercise[], limit: number, rules: TrainingRules) {
  const firstLower = index % 2 === 0 ? 'squat' : 'hinge';
  const secondLower = firstLower === 'squat' ? 'hinge' : 'squat';
  const orderedPatterns: PatternId[] =
    kind === 'upper' ? ['push', 'pull'] :
    kind === 'lower' || kind === 'legs' ? [firstLower, secondLower] :
    kind === 'push' ? ['push', 'push'] :
    kind === 'pull' ? ['pull', 'pull'] :
    [firstLower, 'push', 'pull', secondLower];

  const slots = orderedPatterns.map((pattern, slotIdx) => {
    const pool = candidates.filter((exercise) => exercise.pattern === pattern && fitsDayKind(exercise, kind));
    if (pattern === 'push') {
      const preferShoulders = (kind === 'push' && slotIdx === 1) || (kind === 'full' && index % 2 === 1);
      if (preferShoulders) {
        return pool.filter((e) => e.volumeMuscle === 'shoulders').concat(pool.filter((e) => e.volumeMuscle !== 'shoulders'));
      }
      return pool.filter((e) => e.volumeMuscle === 'chest').concat(pool.filter((e) => e.volumeMuscle !== 'chest'));
    }
    if (pattern === 'pull' && kind === 'pull' && slotIdx === 1) {
      const verticalFirst = pool.filter((e) => e.id.includes('pulldown') || e.id.includes('pull-up'));
      const rest = pool.filter((e) => !e.id.includes('pulldown') && !e.id.includes('pull-up'));
      return verticalFirst.concat(rest);
    }
    return pool;
  });
  let best: Exercise[] = [];
  const timeLimit = profile.minutes * 60;

  function search(slotIndex: number, chosen: Exercise[]) {
    if (chosen.length + slots.length - slotIndex <= best.length) return;
    if (slotIndex === slots.length) {
      const lowerCount = chosen.filter(lower).length;
      if (kind === 'full' ? lowerCount > 0 && lowerCount < chosen.length : chosen.length >= 1) {
        if (kind === 'upper' || kind === 'lower' || kind === 'legs') {
          if (chosen.length === slots.length) best = chosen;
        } else {
          best = chosen;
        }
      }
      return;
    }
    for (const exercise of slots[slotIndex]) {
      if (chosen.some((item) => item.id === exercise.id)) continue;
      const used = (currentSets.get(exercise.volumeMuscle) ?? 0) + chosen.filter((item) => item.volumeMuscle === exercise.volumeMuscle).length;
      if (used >= limit) continue;
      const next = [...chosen, exercise];
      if (estimateSeconds(makeItems(next), rules) <= timeLimit) search(slotIndex + 1, next);
    }
    search(slotIndex + 1, chosen);
  }

  search(0, []);
  return best;
}

function buildWeek(dateList: Weekday[], split: PlanDraft['split'], candidates: Exercise[], profile: TrainingProfile,
  tier: Tier, evaluationDay: number, rules: TrainingRules) {
  const { exerciseCountLimit, weeklySetLimit } = rules.tiers[tier];
  const timeLimit = profile.minutes * 60;
  const currentSets = new Map<MuscleId, number>();
  const days: WorkingDay[] = [];
  const addSets = (muscle: MuscleId, sets: number) => currentSets.set(muscle, (currentSets.get(muscle) ?? 0) + sets);
  const sequence = dayKindSequence(split, dateList.length);

  function makeItems(exercises: Exercise[]): WorkingExercise[] {
    const ordered = [...exercises].sort((left, right) => Number(right.kind === 'compound') - Number(left.kind === 'compound'));
    return ordered.map((exercise, position) => ({
      exercise,
      prescription: prescribe(exercise, 1, position === 0 && exercise.kind === 'compound' && profile.goal === 'strength', tier, profile, evaluationDay, rules),
    }));
  }

  for (const [index, weekday] of dateList.entries()) {
    const kind = sequence[index];
    const chosen = selectCore(kind, split === 'full' ? index : Math.floor(index / 2), candidates, currentSets, profile, makeItems, weeklySetLimit, rules);
    if (!chosen.length) return undefined;
    chosen.forEach((exercise) => addSets(exercise.volumeMuscle, 1));
    days.push({ weekday, kind, items: makeItems(chosen) });
  }

  for (const day of days) {
    const chosen = day.items.map((item) => item.exercise);
    const secondaryCompounds = candidates.filter((exercise) =>
      exercise.kind === 'compound' &&
      fitsDayKind(exercise, day.kind) &&
      !chosen.some((item) => item.id === exercise.id) &&
      !chosen.some((item) => item.volumeMuscle === exercise.volumeMuscle),
    );
    for (const exercise of secondaryCompounds) {
      if (chosen.length >= exerciseCountLimit) break;
      if ((currentSets.get(exercise.volumeMuscle) ?? 0) >= targetSets(exercise.volumeMuscle, profile, tier, rules)) continue;
      if (estimateSeconds(makeItems([...chosen, exercise]), rules) > timeLimit) continue;
      chosen.push(exercise);
      addSets(exercise.volumeMuscle, 1);
    }

    const accessory = candidates.filter((exercise) =>
      !rules.basePatterns.includes(exercise.pattern) &&
      fitsDayKind(exercise, day.kind) &&
      !chosen.some((item) => item.id === exercise.id),
    );
    accessory.sort((left, right) => Number(profile.priorityMuscles.includes(right.volumeMuscle)) -
      Number(profile.priorityMuscles.includes(left.volumeMuscle)) ||
      (currentSets.get(left.volumeMuscle) ?? 0) - (currentSets.get(right.volumeMuscle) ?? 0));
    for (const exercise of accessory) {
      if (chosen.length >= exerciseCountLimit) break;
      if ((currentSets.get(exercise.volumeMuscle) ?? 0) >= targetSets(exercise.volumeMuscle, profile, tier, rules)) continue;
      if (chosen.some((item) => item.volumeMuscle === exercise.volumeMuscle)) continue;
      if (estimateSeconds(makeItems([...chosen, exercise]), rules) > timeLimit) continue;
      chosen.push(exercise);
      addSets(exercise.volumeMuscle, 1);
    }
    day.items = makeItems(chosen);
  }

  const orderedItems = days.flatMap((day) => day.items.map((item) => ({ day, item }))).sort((left, right) => {
    const leftPriority = profile.priorityMuscles.includes(left.item.exercise.volumeMuscle);
    const rightPriority = profile.priorityMuscles.includes(right.item.exercise.volumeMuscle);
    const prioritizeCompound = profile.goal === 'strength' || profile.goal === 'muscle';
    return Number(rightPriority) - Number(leftPriority) || (prioritizeCompound
      ? Number(right.item.exercise.kind === 'compound') - Number(left.item.exercise.kind === 'compound') : 0);
  });

  let added: boolean;
  do {
    added = false;
    for (const { day, item } of orderedItems) {
      const muscle = item.exercise.volumeMuscle;
      if (item.prescription.sets >= rules.tiers[tier].exerciseSetLimit ||
        (currentSets.get(muscle) ?? 0) >= targetSets(muscle, profile, tier, rules)) continue;
      item.prescription.sets += 1;
      if (estimateSeconds(day.items, rules) > timeLimit) {
        item.prescription.sets -= 1;
        continue;
      }
      addSets(muscle, 1);
      added = true;
    }
  } while (added);
  return days;
}

function withSubstitutes(day: WorkingDay, candidates: Exercise[], profile: TrainingProfile, tier: Tier, evaluationDay: number, rules: TrainingRules) {
  const seconds = estimateSeconds(day.items, rules);
  let unreservedSeconds = profile.minutes * 60 - seconds;
  const reservedIds = new Set(day.items.map((item) => item.exercise.id));
  const exercises = day.items.map((item) => {
    const { exercise, prescription } = item;
    let largestExtraSeconds = 0;
    const alternatives: ExercisePrescription['substitutes'] = [];
    for (const candidate of candidates) {
      if (reservedIds.has(candidate.id) || !exercise.substitutes.includes(candidate.id) ||
        candidate.pattern !== exercise.pattern || candidate.volumeMuscle !== exercise.volumeMuscle ||
        candidate.kind !== exercise.kind) continue;
      const strengthMain = profile.goal === 'strength' && prescription.restSeconds === rules.restSeconds.strength;
      const replacement = prescribe(candidate, prescription.sets, strengthMain, tier, profile, evaluationDay, rules);
      const extraSeconds = itemSeconds({ exercise: candidate, prescription: replacement }, rules) - itemSeconds(item, rules);
      if (extraSeconds > unreservedSeconds) continue;
      largestExtraSeconds = Math.max(largestExtraSeconds, extraSeconds);
      reservedIds.add(candidate.id);
      const { substitutes: _substitutes, ...option } = replacement;
      alternatives.push(option);
    }
    unreservedSeconds -= largestExtraSeconds;
    return { ...prescription, substitutes: alternatives };
  });
  return { estimatedSeconds: seconds, exercises };
}

function volumeFor(days: WorkingDay[]): PlanDraft['volume'] {
  const entries = muscles.map((muscle) => {
    const setsPerDay = days.map((day) => day.items.filter((item) => item.exercise.volumeMuscle === muscle)
      .reduce((count, item) => count + item.prescription.sets, 0));
    return [muscle, { sets: setsPerDay.reduce((sum, sets) => sum + sets, 0), frequency: setsPerDay.filter(Boolean).length }] as const;
  });
  return Object.fromEntries(entries) as PlanDraft['volume'];
}

export function generatePlan(input: PlanInput, catalog: ExerciseCatalog, rules: TrainingRules = defaultRules): PlanResult {
  if (input.painPaused) return { status: 'blocked', reasons: [{ code: 'painPaused' }] };
  if (input.profile?.ageConfirmed !== true) return { status: 'blocked', reasons: [{ code: 'age' }] };
  if (input.profile.screening !== 'clear') return { status: 'blocked', reasons: [{ code: 'screening' }] };
  const evaluationDay = epochDay(input.asOfDate);
  const issue = inputIssue(input.profile, evaluationDay, rules);
  if (issue) return { status: 'blocked', reasons: [issue] };

  const profile = normalizeProfile(input.profile);
  const tier = assess(profile, rules);
  const candidates = availableExercises(profile, catalog.exercises, tier, evaluationDay, rules);
  const available = Math.min(profile.maxDays, profile.days.length);
  const pref = profile.splitPreference ?? 'auto';
  let split: PlanDraft['split'] = 'full';
  let week: WorkingDay[] | undefined;

  // 1. PPL / PPLUL when explicitly chosen (3-5 days) or auto with 5 days & standard tier
  if ((pref === 'ppl' && available >= rules.pplMinDays) || (pref === 'auto' && tier === 'standard' && available >= 5)) {
    const targetPplDays = Math.min(available, rules.pplMaxDays);
    for (let count = targetPplDays; !week && count >= rules.pplMinDays; count -= 1) {
      const dates = chooseDays(profile.days, count, 'ppl', rules);
      if (dates) week = buildWeek(dates, 'ppl', candidates, profile, tier, evaluationDay, rules);
      if (week) split = 'ppl';
    }
  }

  // 2. Upper/Lower when chosen or auto with 4+ days & standard tier
  if (!week && (pref === 'upperLower' || pref === 'auto') && tier === 'standard' && available >= rules.upperLowerDays) {
    const dates = chooseDays(profile.days, rules.upperLowerDays, 'upperLower', rules);
    if (dates) week = buildWeek(dates, 'upperLower', candidates, profile, tier, evaluationDay, rules);
    if (week) split = 'upperLower';
  }

  // 3. Full-body fallback (1-3 days)
  for (let count = Math.min(available, rules.maximumFullBodyDays); !week && count >= 1; count -= 1) {
    const dates = chooseDays(profile.days, count, 'full', rules);
    if (dates) week = buildWeek(dates, 'full', candidates, profile, tier, evaluationDay, rules);
  }
  if (!week) return { status: 'blocked', reasons: [{ code: 'noFeasiblePlan' }] };

  const splitReasonCode = split === 'full' ? 'fullBody' : split === 'upperLower' ? 'upperLower' : 'pplSplit';
  const reasons: PlanReason[] = [{ code: tier }, { code: splitReasonCode }, { code: goalReason[profile.goal] }];
  if (week.length < profile.maxDays) reasons.push({ code: 'reducedDays', params: { requested: profile.maxDays, actual: week.length } });
  const usedPatterns = new Set(week.flatMap((day) => day.items.map((item) => item.exercise.pattern)));
  const gaps = rules.basePatterns.filter((pattern) => !usedPatterns.has(pattern));
  gaps.forEach((pattern) => reasons.push({ code: 'coverageGap', params: { pattern } }));
  const volume = volumeFor(week);
  const unmetPriorities = profile.priorityMuscles.filter((muscle) => volume[muscle].sets < targetSets(muscle, profile, tier, rules));
  unmetPriorities.forEach((muscle) => reasons.push({ code: 'priorityLimited', params: { muscle } }));

  const byWeekday = new Map(week.map((day) => [day.weekday, day]));
  const days = rules.weekdays.map((weekday): PlanDay => {
    const day = byWeekday.get(weekday);
    return day ? { weekday, kind: day.kind, ...withSubstitutes(day, candidates, profile, tier, evaluationDay, rules) } :
      { weekday, kind: 'rest', estimatedSeconds: 0, exercises: [] };
  });
  const weightedExerciseIds = orderedStrings(days.flatMap((day) => day.exercises
    .filter((item) => item.initialLoadGrams !== null).map((item) => item.exerciseId)));
  weightedExerciseIds.forEach((exerciseId) => reasons.push({ code: 'initialLoad', params: { exerciseId } }));
  return {
    status: gaps.length || week.length < profile.maxDays || unmetPriorities.length ? 'limited' : 'ready',
    plan: { algorithmVersion: rules.version, catalogVersion: catalog.version, asOfDate: input.asOfDate, profile, tier, split,
      days, volume, reasons, gaps },
  };
}
