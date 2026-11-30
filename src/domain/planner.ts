import { getSplitBlueprint, type BlueprintDay, type BlueprintSlot, type SplitKind } from './blueprints';
import { defaultRules, type TrainingRules } from './rules';
import type {
  Benchmark, DayKind, Exercise, ExerciseCatalog, ExercisePrescription, MuscleId, PatternId,
  PlanDay, PlanDraft, PlanInput, PlanReason, PlanResult, SplitCycleDay, TrainingProfile, Weekday,
} from './types';

type Tier = PlanDraft['tier'];
type TrainingDayKind = Exclude<DayKind, 'rest'>;
type WorkingExercise = { exercise: Exercise; prescription: ExercisePrescription; substituteChain?: readonly string[] };
type WorkingDay = { weekday: Weekday; kind: TrainingDayKind; items: WorkingExercise[] };
type UnavailableCycleDay = { template: BlueprintDay; cause: 'candidates' | 'duration' | 'accessories' };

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
  else if (profile.splitPreference !== undefined && !isOneOf(profile.splitPreference, ['auto', 'twoSplit', 'threeSplit', 'fourSplit', 'fiveSplit', 'full', 'upperLower', 'ppl'])) field = 'splitPreference';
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

function targetSets(muscle: MuscleId, profile: TrainingProfile, tier: Tier, rules: TrainingRules) {
  const tierRules = rules.tiers[tier];
  const bonus = profile.priorityMuscles.includes(muscle) ? rules.priorityBonusSets : 0;
  return Math.min(tierRules.targetSets + bonus, tierRules.weeklySetLimit);
}

// =====================================================================
// Curated Split-Cycle Engine (Authoritative Blueprint + Fallback Chains)
// =====================================================================

function resolveSmartSplit(profile: TrainingProfile, candidates: Exercise[], tier: Tier): SplitKind | 'legacy' {
  const pref = profile.splitPreference;
  if (pref === 'twoSplit' || pref === 'threeSplit' || pref === 'fourSplit' || pref === 'fiveSplit') {
    return pref;
  }
  if (pref === 'full' || pref === 'upperLower' || pref === 'ppl' || profile.experience === undefined) {
    return 'legacy';
  }
  // Smart data-backed recommendation based on experience & available equipment
  const hasPullEquipment = candidates.some((e) => e.pattern === 'pull');
  if (profile.experience === 'beginner' || tier === 'conservative') {
    return hasPullEquipment ? 'twoSplit' : 'legacy';
  }
  if (profile.experience === 'advanced') {
    return 'fourSplit';
  }
  // Intermediate (3–12 mo, e.g., 4 months): 3-Split Chest / Back / Legs is the most effective crowd-proven baseline
  return 'threeSplit';
}

function buildBlueprintItems(
  picked: { slotIndex: number; slot: BlueprintSlot; exercise: Exercise }[],
  defaultSets: number,
  tier: Tier,
  profile: TrainingProfile,
  evaluationDay: number,
  rules: TrainingRules,
): WorkingExercise[] {
  const ordered = [...picked].sort(
    (a, b) => Number(b.exercise.kind === 'compound') - Number(a.exercise.kind === 'compound') || a.slotIndex - b.slotIndex,
  );
  return ordered.map(({ slot, exercise }, idx) => ({
    exercise,
    substituteChain: slot.chain,
    prescription: prescribe(
      exercise,
      defaultSets,
      idx === 0 && exercise.kind === 'compound' && profile.goal === 'strength',
      tier,
      profile,
      evaluationDay,
      rules,
    ),
  }));
}

function buildSplitCycle(
  split: SplitKind,
  candidates: Exercise[],
  profile: TrainingProfile,
  tier: Tier,
  evaluationDay: number,
  rules: TrainingRules,
): { cycle: SplitCycleDay[]; week: WorkingDay[]; omitted: UnavailableCycleDay[] } {
  const includeCore = profile.priorityMuscles.includes('core');
  const blueprint = getSplitBlueprint(split, includeCore);
  const candidateById = new Map(candidates.map((ex) => [ex.id, ex]));
  const timeLimit = profile.minutes * 60;
  const maxExercises = profile.minutes >= 60 ? 6 : profile.minutes >= 45 ? 5 : 4;
  const defaultSets = tier === 'standard' ? 3 : 2;

  const builtDays: { kind: TrainingDayKind; items: WorkingExercise[] }[] = [];
  const omitted: UnavailableCycleDay[] = [];

  for (const template of blueprint) {
    const picked: { slotIndex: number; slot: BlueprintSlot; exercise: Exercise }[] = [];
    const prioritizedSlots = template.slots
      .map((slot, slotIndex) => ({ slot, slotIndex }))
      .sort((a, b) => b.slot.importance - a.slot.importance || a.slotIndex - b.slotIndex);

    for (const { slot, slotIndex } of prioritizedSlots) {
      if (picked.length >= maxExercises) break;
      const pickedIds = new Set(picked.map((p) => p.exercise.id));
      const resolvedId = slot.chain.find((id) => candidateById.has(id) && !pickedIds.has(id));
      if (!resolvedId) continue;
      const pick = candidateById.get(resolvedId)!;
      const testItems = buildBlueprintItems(
        [...picked, { slotIndex, slot, exercise: pick }],
        defaultSets,
        tier,
        profile,
        evaluationDay,
        rules,
      );
      if (estimateSeconds(testItems, rules) <= timeLimit || picked.length < 2) {
        picked.push({ slotIndex, slot, exercise: pick });
      }
    }

    if (picked.length === 0) {
      omitted.push({ template, cause: 'candidates' });
      continue;
    }

    const orderedPicked = [...picked].sort(
      (a, b) => Number(b.exercise.kind === 'compound') - Number(a.exercise.kind === 'compound') || a.slotIndex - b.slotIndex,
    );
    const items = buildBlueprintItems(orderedPicked, defaultSets, tier, profile, evaluationDay, rules);

    // Scale up compound sets to 4 on blueprint anchor lifts or user-prioritized muscles when time permits
    if (tier === 'standard') {
      items.forEach((item, idx) => {
        if (item.prescription.sets >= 4) return;
        const slotPreferred = orderedPicked[idx]?.slot.preferredSets ?? 3;
        const isMainOrPriority = idx === 0 || slotPreferred >= 4 || profile.priorityMuscles.includes(item.exercise.volumeMuscle);
        if (!isMainOrPriority) return;
        item.prescription.sets += 1;
        if (estimateSeconds(items, rules) > timeLimit) {
          item.prescription.sets -= 1;
        }
      });
    }

    const coversSession = () => items.some(({ exercise }) => exercise.kind === 'compound') ||
      new Set(items.map(({ exercise }) => exercise.volumeMuscle)).size >= 2;
    const coveredBeforeTrim = coversSession();
    while (items.length && estimateSeconds(items, rules) > timeLimit) {
      const target = items.findLast(item => item.prescription.sets > 1);
      if (target) {
        target.prescription.sets -= 1;
      } else {
        const lowest = orderedPicked.reduce((index, entry, current) =>
          entry.slot.importance <= orderedPicked[index].slot.importance ? current : index, 0);
        orderedPicked.splice(lowest, 1);
        items.splice(lowest, 1);
      }
    }

    if (!coversSession()) {
      omitted.push({ template, cause: coveredBeforeTrim ? 'duration' : 'accessories' });
      continue;
    }

    builtDays.push({ kind: template.kind, items });
  }

  // Distribute cycle days across 7 weekdays cleanly for compatibility with PlanDay[]
  const cycleDayMap: Record<number, Weekday[]> = {
    1: [1],
    2: [1, 4],
    3: [1, 3, 5],
    4: [1, 2, 4, 5],
    5: [1, 2, 3, 5, 6],
  };
  const assignedWeekdays = cycleDayMap[builtDays.length] ?? [1, 3, 5];

  const week: WorkingDay[] = builtDays.map((day, idx) => ({
    weekday: assignedWeekdays[idx] ?? ((idx + 1) as Weekday),
    kind: day.kind,
    items: day.items,
  }));

  const cycle: SplitCycleDay[] = builtDays.map((day, idx) => {
    const mockWorkingDay: WorkingDay = { weekday: (idx + 1) as Weekday, kind: day.kind, items: day.items };
    const { estimatedSeconds, exercises } = withSubstitutes(mockWorkingDay, candidates, profile, tier, evaluationDay, rules);
    return {
      dayNumber: idx + 1,
      kind: day.kind,
      estimatedSeconds,
      exercises,
    };
  });

  return { cycle, week, omitted };
}

function cycleExclusions(
  omitted: UnavailableCycleDay[],
  candidatesBeforeProtection: Exercise[],
  profile: TrainingProfile,
): PlanReason[] {
  return omitted.map(({ template, cause }) => {
    const slotIds = new Set(template.slots.flatMap(slot => slot.chain));
    const blockedRegions = new Set(candidatesBeforeProtection
      .filter(exercise => slotIds.has(exercise.id))
      .flatMap(exercise => exercise.regions.filter(region => profile.excludedRegions.includes(region))));
    return {
      code: 'cycleDayUnavailable',
      params: {
        kind: template.kind,
        cause: blockedRegions.size && cause !== 'duration' ? 'protection' : cause,
        regions: orderedStrings([...blockedRegions]).join(','),
      },
    };
  });
}

// =====================================================================
// Legacy / Compatibility Weekly Scheduler (for unit tests & Full Body)
// =====================================================================
function chooseDays(available: Weekday[], count: number, split: 'full' | 'upperLower' | 'ppl', rules: TrainingRules) {
  let selected: Weekday[] | undefined;
  let selectedGaps: number[] | undefined;

  function check(days: Weekday[]) {
    const cycleLength = rules.weekdays.length;
    const groups = split === 'full' ? [days] : [days.filter((_, index) => index % 2 === 0), days.filter((_, index) => index % 2 === 1)];
    const gaps = groups.flatMap((group) => group.map((day, index) => (
      (group[index + 1] ?? group[0] + cycleLength) - day
    ))).sort((left, right) => left - right);
    if (gaps[0] < rules.minimumSameTypeDayGap) return;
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

function selectCore(kind: TrainingDayKind, index: number, candidates: Exercise[], currentSets: Map<MuscleId, number>,
  profile: TrainingProfile, makeItems: (exercises: Exercise[]) => WorkingExercise[], limit: number, rules: TrainingRules) {
  const firstLower = index % 2 === 0 ? 'squat' : 'hinge';
  const secondLower = firstLower === 'squat' ? 'hinge' : 'squat';
  const orderedPatterns: PatternId[] = kind === 'upper' ? ['push', 'pull'] :
    kind === 'lower' ? [firstLower, secondLower] :
    [firstLower, 'push', 'pull', secondLower];
  const slots = orderedPatterns.map((pattern) => {
    const pool = candidates.filter((exercise) => exercise.pattern === pattern);
    if (pattern === 'push') {
      return pool.filter((e) => e.volumeMuscle === 'chest').concat(pool.filter((e) => e.volumeMuscle !== 'chest'));
    }
    return pool;
  });
  let best: Exercise[] = [];
  const timeLimit = profile.minutes * 60;

  function search(slotIndex: number, chosen: Exercise[]) {
    if (chosen.length + slots.length - slotIndex <= best.length) return;
    if (slotIndex === slots.length) {
      const lowerCount = chosen.filter(lower).length;
      if (kind === 'full' ? lowerCount > 0 && lowerCount < chosen.length : chosen.length === slots.length) best = chosen;
      return;
    }
    for (const exercise of slots[slotIndex]) {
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

function buildWeek(dateList: Weekday[], split: 'full' | 'upperLower', candidates: Exercise[], profile: TrainingProfile,
  tier: Tier, evaluationDay: number, rules: TrainingRules) {
  const { exerciseCountLimit, weeklySetLimit } = rules.tiers[tier];
  const timeLimit = profile.minutes * 60;
  const currentSets = new Map<MuscleId, number>();
  const days: WorkingDay[] = [];
  const addSets = (muscle: MuscleId, sets: number) => currentSets.set(muscle, (currentSets.get(muscle) ?? 0) + sets);

  function makeItems(exercises: Exercise[]): WorkingExercise[] {
    const ordered = [...exercises].sort((left, right) => Number(right.kind === 'compound') - Number(left.kind === 'compound'));
    return ordered.map((exercise, position) => ({
      exercise,
      prescription: prescribe(exercise, 1, position === 0 && exercise.kind === 'compound' && profile.goal === 'strength', tier, profile, evaluationDay, rules),
    }));
  }

  for (const [index, weekday] of dateList.entries()) {
    const kind = split === 'full' ? 'full' : index % 2 === 0 ? 'upper' : 'lower';
    const chosen = selectCore(kind, split === 'full' ? index : Math.floor(index / 2), candidates, currentSets, profile, makeItems, weeklySetLimit, rules);
    if (!chosen.length) return undefined;
    chosen.forEach((exercise) => addSets(exercise.volumeMuscle, 1));
    days.push({ weekday, kind, items: makeItems(chosen) });
  }

  for (const day of days) {
    const chosen = day.items.map((item) => item.exercise);
    const accessory = candidates.filter((exercise) => !rules.basePatterns.includes(exercise.pattern) &&
      (exercise.pattern !== 'core' || profile.priorityMuscles.includes('core')) &&
      (day.kind === 'full' || lower(exercise) === (day.kind === 'lower')));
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
    const { exercise, prescription, substituteChain } = item;
    let largestExtraSeconds = 0;
    const alternatives: ExercisePrescription['substitutes'] = [];
    const orderedCandidates = substituteChain
      ? [...candidates].sort((left, right) => {
          const leftIdx = substituteChain.indexOf(left.id);
          const rightIdx = substituteChain.indexOf(right.id);
          const leftRank = leftIdx === -1 ? Number.MAX_SAFE_INTEGER : leftIdx;
          const rightRank = rightIdx === -1 ? Number.MAX_SAFE_INTEGER : rightIdx;
          return leftRank - rightRank;
        })
      : candidates;
    for (const candidate of orderedCandidates) {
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

  // Use modern 2/3/4/5-way split cycle when applicable
  const smartSplit = resolveSmartSplit(profile, candidates, tier);
  if (smartSplit !== 'legacy') {
    const { cycle, week, omitted } = buildSplitCycle(smartSplit, candidates, profile, tier, evaluationDay, rules);
    const beforeProtection = omitted.length && profile.excludedRegions.length
      ? availableExercises({ ...profile, excludedRegions: [] }, catalog.exercises, tier, evaluationDay, rules)
      : [];
    const exclusions = cycleExclusions(omitted, beforeProtection, profile);
    const usedPatterns = new Set(cycle.length
      ? week.flatMap(day => day.items.map(item => item.exercise.pattern))
      : candidates.map(exercise => exercise.pattern));
    const gaps = rules.basePatterns.filter(pattern => !usedPatterns.has(pattern));
    const gapReasons = gaps.map(pattern => ({ code: 'coverageGap', params: { pattern } }));
    if (!cycle.length) {
      return { status: 'blocked', reasons: [{ code: 'noFeasibleCycle' }, ...exclusions, ...gapReasons] };
    }
    const volume = volumeFor(week);
    const byWeekday = new Map(week.map((day) => [day.weekday, day]));
    const days = rules.weekdays.map((weekday): PlanDay => {
      const day = byWeekday.get(weekday);
      return day ? { weekday, kind: day.kind, ...withSubstitutes(day, candidates, profile, tier, evaluationDay, rules) } :
        { weekday, kind: 'rest', estimatedSeconds: 0, exercises: [] };
    });

    const reasons: PlanReason[] = [
      { code: tier },
      omitted.length
        ? { code: 'cycleReduced', params: { requested: cycle.length + omitted.length, actual: cycle.length } }
        : { code: smartSplit },
      { code: goalReason[profile.goal] },
      ...exclusions,
      ...gapReasons,
    ];
    const missedPriorities = profile.priorityMuscles.filter(muscle => volume[muscle].sets === 0);
    missedPriorities.forEach(muscle => reasons.push({ code: 'priorityUnavailable', params: { muscle } }));

    return {
      status: omitted.length || gaps.length || missedPriorities.length ? 'limited' : 'ready',
      plan: {
        algorithmVersion: rules.version,
        catalogVersion: catalog.version,
        asOfDate: input.asOfDate,
        profile,
        tier,
        split: smartSplit,
        days,
        cycle,
        volume,
        reasons,
        gaps,
      },
    };
  }

  const available = Math.min(profile.maxDays, profile.days.length);
  let split: 'full' | 'upperLower' = 'full';
  let week: WorkingDay[] | undefined;
  if (tier === 'standard' && available >= rules.upperLowerDays) {
    const dates = chooseDays(profile.days, rules.upperLowerDays, 'upperLower', rules);
    if (dates) week = buildWeek(dates, 'upperLower', candidates, profile, tier, evaluationDay, rules);
    if (week) split = 'upperLower';
  }
  for (let count = Math.min(available, rules.maximumFullBodyDays); !week && count >= 1; count -= 1) {
    const dates = chooseDays(profile.days, count, 'full', rules);
    if (dates) week = buildWeek(dates, 'full', candidates, profile, tier, evaluationDay, rules);
  }
  if (!week) return { status: 'blocked', reasons: [{ code: 'noFeasiblePlan' }] };

  const reasons: PlanReason[] = [{ code: tier }, { code: split === 'full' ? 'fullBody' : 'upperLower' }, { code: goalReason[profile.goal] }];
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
