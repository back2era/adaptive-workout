import { describe, expect, test } from 'vitest';
import { catalog } from '../src/data/catalog';
import { getSplitBlueprint } from '../src/domain/blueprints';
import { generatePlan } from '../src/domain/planner';
import { calculateBarbellPlates, getProgressionAdvice } from '../src/domain/progression';
import type { ExercisePrescription, TrainingProfile, WorkoutSession } from '../src/domain/types';

const gymEquipment: TrainingProfile['equipment'] = [
  'dumbbell', 'band', 'bandAnchor', 'bench', 'barbell', 'rack', 'safeties',
  'cable', 'legPress', 'legCurl', 'chestPress', 'latPulldown', 'seatedRow',
];

const baseProfile: TrainingProfile = {
  ageConfirmed: true,
  screening: 'clear',
  goal: 'muscle',
  days: [1, 2, 3, 4, 5, 6, 7],
  maxDays: 3,
  minutes: 60,
  equipment: gymEquipment,
  experience: 'intermediate',
  splitPreference: 'auto',
  trainingMonths: null,
  consistentWeeks: null,
  technique: 'unknown',
  performance: 'unknown',
  recovery: 'unknown',
  priorityMuscles: [],
  excludedExercises: [],
  excludedPatterns: [],
  excludedRegions: [],
  benchmarks: [],
};

describe('split cycle and progression engine', () => {
  test('explains why the gym three-split is blocked with knee and wrist protection', () => {
    const profile: TrainingProfile = {
      ...baseProfile,
      goal: 'strength',
      experience: 'advanced',
      splitPreference: 'threeSplit',
      minutes: 75,
      equipment: gymEquipment.filter(item => item !== 'safeties'),
      excludedRegions: ['knee', 'wrist'],
      priorityMuscles: ['back'],
    };
    const result = generatePlan({ profile, asOfDate: '2026-11-30' }, catalog);
    expect(result).toMatchObject({
      status: 'blocked',
      reasons: expect.arrayContaining([
        { code: 'cycleDayUnavailable', params: { kind: 'legsShoulders', cause: 'protection', regions: 'knee,wrist' } },
        { code: 'coverageGap', params: { pattern: 'pull' } },
      ]),
    });
    expect(generatePlan({ profile, asOfDate: '2026-11-30', painPaused: true }, catalog))
      .toEqual({ status: 'blocked', reasons: [{ code: 'painPaused' }] });
  });

  test('returns a reduced gym cycle when only the upper day fits knee protection', () => {
    const profile: TrainingProfile = { ...baseProfile, splitPreference: 'twoSplit', excludedRegions: ['knee'] };
    const result = generatePlan({ profile, asOfDate: '2026-11-30' }, catalog);
    expect(result.status).toBe('limited');
    if (result.status !== 'limited') return;
    expect(result.plan.cycle?.map(({ dayNumber, kind }) => [dayNumber, kind])).toEqual([[1, 'upper']]);
    expect(result.plan.reasons).toContainEqual({ code: 'cycleReduced', params: { requested: 2, actual: 1 } });
    expect(result.plan.reasons).toContainEqual({
      code: 'cycleDayUnavailable', params: { kind: 'lower', cause: 'protection', regions: 'knee' },
    });
    for (const day of result.plan.cycle ?? []) {
      expect(day.estimatedSeconds).toBeLessThanOrEqual(profile.minutes * 60);
      const ids = day.exercises.flatMap(exercise => [exercise.exerciseId, ...exercise.substitutes.map(option => option.exerciseId)]);
      for (const id of ids) expect(catalog.exercises.find(exercise => exercise.id === id)?.regions).not.toContain('knee');
    }
  });

  test('auto-recommends 3-split (chest/back/legs) for intermediate lifters without forcing core work', () => {
    const result = generatePlan({ profile: baseProfile, asOfDate: '2026-11-30' }, catalog);
    expect(result.status).toBe('ready');
    if (result.status === 'blocked') return;
    expect(result.plan.split).toBe('threeSplit');
    expect(result.plan.cycle?.map((c) => c.kind)).toEqual(['chestTriceps', 'backBiceps', 'legsShoulders']);
    expect(result.plan.volume.core.sets).toBe(0);
  });

  test('supports 2-split, 4-split, and 5-split cycles and includes core only when prioritized', () => {
    const two = generatePlan({ profile: { ...baseProfile, experience: 'beginner', splitPreference: 'twoSplit' }, asOfDate: '2026-11-30' }, catalog);
    expect(two.status).toBe('ready');
    if (two.status !== 'blocked') expect(two.plan.cycle?.map((c) => c.kind)).toEqual(['upper', 'lower']);

    const four = generatePlan({ profile: { ...baseProfile, splitPreference: 'fourSplit', priorityMuscles: ['core'] }, asOfDate: '2026-11-30' }, catalog);
    expect(four.status).toBe('ready');
    if (four.status !== 'blocked') {
      expect(four.plan.cycle?.map((c) => c.kind)).toEqual(['chest', 'back', 'shouldersArms', 'legs']);
      expect(four.plan.volume.core.sets).toBeGreaterThan(0);
    }

    const five = generatePlan({ profile: { ...baseProfile, splitPreference: 'fiveSplit' }, asOfDate: '2026-11-30' }, catalog);
    expect(five.status).toBe('ready');
    if (five.status !== 'blocked') expect(five.plan.cycle?.map((c) => c.kind)).toEqual(['chest', 'back', 'shoulders', 'arms', 'legs']);
  });

  test('avoids duplicating flat bench presses and places all compounds before isolations on chest day', () => {
    const result = generatePlan({ profile: baseProfile, asOfDate: '2026-11-30' }, catalog);
    expect(result.status).toBe('ready');
    if (result.status === 'blocked') return;
    const chestDay = result.plan.cycle?.find((c) => c.kind === 'chestTriceps');
    expect(chestDay).toBeDefined();
    const ids = chestDay!.exercises.map((e) => e.exerciseId);
    expect(ids).toEqual([
      'barbell-bench-press',
      'dumbbell-incline-press',
      'cable-chest-fly',
      'cable-triceps-pushdown',
      'dumbbell-overhead-triceps',
    ]);
    expect(chestDay!.exercises[0].substitutes[0]?.exerciseId).toBe('dumbbell-bench-press');
    const kinds = ids.map((id) => catalog.exercises.find((e) => e.id === id)!.kind);
    const firstIso = kinds.indexOf('isolation');
    const lastCompound = kinds.lastIndexOf('compound');
    if (firstIso !== -1) expect(lastCompound).toBeLessThan(firstIso);
  });

  test('falls back deterministically by equipment chain and preserves primary lifts under tight time limits', () => {
    const homeResult = generatePlan(
      { profile: { ...baseProfile, equipment: ['dumbbell', 'bench'] }, asOfDate: '2026-11-30' },
      catalog,
    );
    expect(homeResult.status).toBe('ready');
    if (homeResult.status !== 'blocked') {
      const homeChest = homeResult.plan.cycle?.find((c) => c.kind === 'chestTriceps');
      expect(homeChest?.exercises.map((e) => e.exerciseId)).toEqual([
        'dumbbell-bench-press',
        'dumbbell-incline-press',
        'push-up',
        'dumbbell-overhead-triceps',
      ]);
    }

    const shortResult = generatePlan(
      { profile: { ...baseProfile, minutes: 30 }, asOfDate: '2026-11-30' },
      catalog,
    );
    expect(shortResult.status).toBe('ready');
    if (shortResult.status !== 'blocked') {
      const shortChest = shortResult.plan.cycle?.find((c) => c.kind === 'chestTriceps');
      const shortIds = shortChest!.exercises.map((e) => e.exerciseId);
      expect(shortIds[0]).toBe('barbell-bench-press');
      expect(shortIds[1]).toBe('dumbbell-incline-press');
    }
  });

  test('references only existing catalog exercise IDs across all curated blueprints', () => {
    const validIds = new Set(catalog.exercises.map((e) => e.id));
    for (const split of ['twoSplit', 'threeSplit', 'fourSplit', 'fiveSplit'] as const) {
      for (const includeCore of [false, true]) {
        const blueprint = getSplitBlueprint(split, includeCore);
        for (const day of blueprint) {
          for (const slot of day.slots) {
            expect(slot.chain.length).toBeGreaterThan(0);
            for (const id of slot.chain) {
              expect(validIds.has(id)).toBe(true);
            }
          }
        }
      }
    }
  });

  test('prioritizes barbell bench press, back squat, RDL, and barbell row for a 4-month gym lifter', () => {
    const result = generatePlan({ profile: baseProfile, asOfDate: '2026-11-30' }, catalog);
    expect(result.status).toBe('ready');
    if (result.status === 'blocked') return;
    const allIds = result.plan.cycle!.flatMap((d) => d.exercises.map((e) => e.exerciseId));
    expect(allIds).toContain('barbell-bench-press');
    expect(allIds).toContain('barbell-back-squat');
    expect(allIds).toContain('barbell-romanian-deadlift');
    expect(allIds).toContain('barbell-row');
  });

  test('recommends increasing weight when all working sets hit top reps with reserve', () => {
    const rx: ExercisePrescription = {
      exerciseId: 'dumbbell-bench-press',
      sets: 3,
      reps: [8, 12],
      rir: [2, 3],
      restSeconds: 120,
      initialLoadGrams: 10000,
      substitutes: [],
    };
    const sessions: WorkoutSession[] = [
      {
        id: 's1',
        planId: 'p1',
        planRevision: 1,
        weekday: 1,
        startedAt: '2026-11-28T10:00:00Z',
        endedAt: '2026-11-28T10:45:00Z',
        status: 'completed',
        pain: false,
        exercises: [],
        sets: [
          { exerciseId: 'dumbbell-bench-press', setIndex: 1, load: { mode: 'perHand', grams: 12000 }, reps: 12, rir: 2, fatigue: 3, notes: '', status: 'completed' },
          { exerciseId: 'dumbbell-bench-press', setIndex: 2, load: { mode: 'perHand', grams: 12000 }, reps: 12, rir: 2, fatigue: 3, notes: '', status: 'completed' },
          { exerciseId: 'dumbbell-bench-press', setIndex: 3, load: { mode: 'perHand', grams: 12000 }, reps: 12, rir: 2, fatigue: 3, notes: '', status: 'completed' },
        ],
      },
    ];
    const advice = getProgressionAdvice('dumbbell-bench-press', rx, 'perHand', sessions);
    expect(advice).toMatchObject({ action: 'increaseLoad', suggestedGrams: 13000 });
  });

  test('breaks down barbell load into per-side plates', () => {
    expect(calculateBarbellPlates(60_000)).toEqual([20]);
    expect(calculateBarbellPlates(55_000)).toEqual([15, 2.5]);
    expect(calculateBarbellPlates(20_000)).toBeNull();
  });
});
