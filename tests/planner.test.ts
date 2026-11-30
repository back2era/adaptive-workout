import { describe, expect, test } from 'vitest';
import { generatePlan } from '../src/domain/planner';
import type { Exercise, ExerciseCatalog, PlanInput, TrainingProfile, Weekday } from '../src/domain/types';

function exercise(id: string, pattern: Exercise['pattern'], volumeMuscle: Exercise['volumeMuscle'], extra: Partial<Exercise> = {}): Exercise {
  return {
    id, pattern, volumeMuscle,
    name: { zh: id, en: id },
    instructions: { zh: '说明', en: 'Instructions' },
    cautions: { zh: '注意事项', en: 'Cautions' },
    primary: [volumeMuscle], secondary: [],
    equipment: [], difficulty: 1, kind: 'compound', regions: [], substitutes: [], mode: 'bodyweight', unilateral: false,
    ...extra,
  };
}

const catalog: ExerciseCatalog = {
  version: 'fixture-1',
  exercises: [
    exercise('hinge', 'hinge', 'glutes'),
    exercise('squat', 'squat', 'quads'),
    exercise('a-push', 'push', 'chest', { substitutes: ['b-push', 'c-over-shoulder'] }),
    exercise('b-push', 'push', 'chest'),
    exercise('c-over-shoulder', 'push', 'chest', { regions: ['shoulder'] }),
    exercise('pull', 'pull', 'back', { equipment: ['band'], mode: 'band' }),
    exercise('curl', 'arms', 'biceps', { equipment: ['dumbbell'], kind: 'isolation', mode: 'perHand' }),
  ],
};

const profile: TrainingProfile = {
  ageConfirmed: true, screening: 'clear', goal: 'fitness', days: [1, 3, 5], maxDays: 3, minutes: 30,
  equipment: ['band', 'dumbbell'], trainingMonths: 3, consistentWeeks: 4, technique: 'unknown', performance: 'unknown', recovery: 'unknown',
  priorityMuscles: [], excludedExercises: [], excludedPatterns: [], excludedRegions: [], benchmarks: [],
};

function request(overrides: Partial<TrainingProfile> = {}, option: Partial<PlanInput> = {}) {
  return generatePlan({ profile: { ...profile, ...overrides }, asOfDate: '2026-11-30', ...option }, catalog);
}

describe('plan generation', () => {
  test('blocks safety concerns before providing training guidance', () => {
    expect(request({ screening: 'flagged' }).status).toBe('blocked');
    expect(request({ screening: 'unknown' }).status).toBe('blocked');
    expect(request({ ageConfirmed: false }).status).toBe('blocked');
    expect(request({}, { painPaused: true }).status).toBe('blocked');
  });

  test('normalizes unordered user preferences and available weekdays', () => {
    expect(request({ days: [5, 3, 1], equipment: ['dumbbell', 'band'], priorityMuscles: ['quads', 'back'] })).toEqual(
      request({ days: [1, 3, 5], equipment: ['band', 'dumbbell'], priorityMuscles: ['back', 'quads'] }),
    );
  });

  test('treats Sunday and Monday as adjacent', () => {
    const result = request({ days: [7, 1], maxDays: 2 });
    expect(result.status).not.toBe('blocked');
    if (result.status === 'blocked') return;
    expect(result.plan.days.filter((day) => day.kind !== 'rest').map((day) => day.weekday)).toEqual([1]);
  });

  test('uses upper and lower training days only after all standard assessment criteria are met', () => {
    const days: Weekday[] = [1, 2, 3, 4, 5, 6, 7];
    const standard: Partial<TrainingProfile> = {
      maxDays: 4, days, consistentWeeks: 8, technique: 'independent', performance: 'stable', recovery: 'normal', goal: 'strength',
    };
    const result = request(standard);
    expect(result.status).not.toBe('blocked');
    if (result.status === 'blocked') return;
    expect(result.plan.days.filter((day) => day.kind !== 'rest').map((day) => day.kind)).toEqual(['upper', 'lower', 'upper', 'lower']);
    for (const day of result.plan.days.filter((candidate) => candidate.kind !== 'rest')) {
      expect(day.exercises[0]).toMatchObject({ reps: [6, 8], rir: [2, 3], restSeconds: 180 });
    }
    const conservative = request({ ...standard, recovery: 'unknown' });
    expect(conservative.status).not.toBe('blocked');
    if (conservative.status === 'blocked') return;
    expect(conservative.plan.days.filter((day) => day.kind === 'full')).toHaveLength(3);
  });

  test('generates a time-limited plan for each goal while respecting direct volume and exercise exclusions', () => {
    for (const goal of ['muscle', 'fitness', 'fatLoss', 'strength'] as const) {
      const result = request({ goal, minutes: 15, priorityMuscles: ['quads'], excludedRegions: ['shoulder'] });
      expect(result.status).not.toBe('blocked');
      if (result.status === 'blocked') return;
      for (const day of result.plan.days) {
        expect(day.estimatedSeconds).toBeLessThanOrEqual(900);
        expect(day.exercises.flatMap((item) => [item.exerciseId, ...item.substitutes.map((option) => option.exerciseId)])).not.toContain('c-over-shoulder');
      }
      const quadSets = result.plan.days.flatMap((day) => day.exercises).filter((item) => item.exerciseId === 'squat').reduce((total, item) => total + item.sets, 0);
      expect(quadSets).toBeLessThanOrEqual(6);
    }
  });

  test('reports a coverage gap for safe exercise plans without suitable pulling equipment', () => {
    const result = request({ equipment: [] });
    expect(result.status).toBe('limited');
    if (result.status === 'blocked') return;
    expect(result.plan.gaps).toEqual(['pull']);
  });

  test('falls back to a full-body split when an upper day cannot cover push and pull', () => {
    const result = request({
      equipment: [], maxDays: 4, days: [1, 2, 4, 5, 6],
      consistentWeeks: 9, technique: 'independent', performance: 'stable', recovery: 'normal',
    });
    expect(result.status).toBe('limited');
    if (result.status === 'blocked') return;
    expect(result.plan.split).toBe('full');
    expect(result.plan.reasons).toContainEqual({ code: 'reducedDays', params: { requested: 4, actual: 3 } });
  });

  test('blocks all-excluded and malformed profiles', () => {
    expect(request({ excludedPatterns: ['squat', 'hinge', 'push', 'pull', 'arms'] }).status).toBe('blocked');
    expect(request({ minutes: 14 }).status).toBe('blocked');
    expect(request({ maxDays: 8 }).status).toBe('blocked');
    expect(request({}, { asOfDate: '2026-11-31' }).status).toBe('blocked');
    expect(request({ minutes: 90, days: [1], maxDays: 1 }).status).not.toBe('blocked');
  });

  test('rounds a recent matching benchmark downward to a confirmed equipment option', () => {
    const result = request({
      priorityMuscles: ['biceps'],
      benchmarks: [{ exerciseId: 'curl', date: '2026-11-20', grams: 20000, reps: 15, rir: 3, mode: 'perHand', availableGrams: [20000, 18000, 2000] }],
    });
    expect(result.status).not.toBe('blocked');
    if (result.status === 'blocked') return;
    const loads = result.plan.days.flatMap((day) => day.exercises).filter((item) => item.exerciseId === 'curl').map((item) => item.initialLoadGrams);
    expect(loads.length).toBeGreaterThan(0);
    expect(new Set(loads)).toEqual(new Set([18000]));
  });

  test('rejects future-dated benchmark sets and holds unknown estimates at null', () => {
    const benchmark = { exerciseId: 'curl', date: '2026-12-01', grams: 20000, reps: 15, rir: 3, mode: 'perHand' as const, availableGrams: [18000] };
    expect(request({ benchmarks: [benchmark] })).toEqual({ status: 'blocked', reasons: [{ code: 'invalidBenchmark', params: { field: 'benchmarks' } }] });
    const result = request({ benchmarks: [{ ...benchmark, date: '2026-11-21', rir: null }], priorityMuscles: ['biceps'] });
    expect(result.status).not.toBe('blocked');
    if (result.status === 'blocked') return;
    expect(result.plan.days.flatMap((day) => day.exercises).some((item) => item.exerciseId === 'curl' && item.initialLoadGrams === null)).toBe(true);
  });

  test('requires the equipment anchor in addition to the resistance band', () => {
    const anchorPull = exercise('anchor-pull', 'pull', 'back', { equipment: ['band', 'bandAnchor'], mode: 'band' });
    const anchoredCatalog = { ...catalog, exercises: catalog.exercises.filter((item) => item.id !== 'pull').concat(anchorPull) };
    const input = { profile: { ...profile, equipment: ['band'] as const }, asOfDate: '2026-11-30' };
    const withoutAnchor = generatePlan({ ...input, profile: { ...input.profile, equipment: ['band'] } }, anchoredCatalog);
    const withAnchor = generatePlan({ ...input, profile: { ...input.profile, equipment: ['band', 'bandAnchor'] } }, anchoredCatalog);
    expect(withoutAnchor.status).toBe('limited');
    expect(withAnchor.status).toBe('ready');
  });

  test('avoids importing the original exercise load when it offers a compatible substitute', () => {
    const a = exercise('a-weighted-push', 'push', 'chest', {
      equipment: ['dumbbell'], mode: 'perHand', substitutes: ['b-bodyweight-push'],
    });
    const b = exercise('b-bodyweight-push', 'push', 'chest');
    const local = { ...catalog, exercises: catalog.exercises.filter((item) => item.pattern !== 'push').concat([a, b]) };
    const result = generatePlan({
      profile: {
        ...profile, benchmarks: [{ exerciseId: a.id, date: '2026-11-20', grams: 20000, reps: 12, rir: 3, mode: 'perHand', availableGrams: [18000] }],
      },
      asOfDate: '2026-11-30',
    }, local);
    expect(result.status).not.toBe('blocked');
    if (result.status === 'blocked') return;
    const item = result.plan.days.flatMap((day) => day.exercises).find((planned) => planned.exerciseId === a.id);
    expect(item).toMatchObject({ initialLoadGrams: 18000, substitutes: [{ exerciseId: b.id, initialLoadGrams: null }] });
  });

  test('keeps every combination of offered substitutes within the same session budget', () => {
    const local: ExerciseCatalog = {
      version: 'replacement-fixtures',
      exercises: [
        exercise('squat', 'squat', 'quads', { substitutes: ['weighted-squat'] }),
        exercise('push', 'push', 'chest', { substitutes: ['weighted-push'] }),
        exercise('pull', 'pull', 'back'),
        exercise('weighted-squat', 'squat', 'quads', { equipment: ['dumbbell'], mode: 'perHand' }),
        exercise('weighted-push', 'push', 'chest', { equipment: ['dumbbell'], mode: 'perHand' }),
      ],
    };
    const result = generatePlan({ profile: { ...profile, days: [1], maxDays: 1, minutes: 15 }, asOfDate: '2026-11-30' }, local);
    expect(result.status).toBe('limited');
    if (result.status === 'blocked') return;
    const day = result.plan.days[0];
    expect(day.estimatedSeconds).toBe(744);
    // The two loaded variants each require a 90-second warm-up. Only one fits in the remaining 156 seconds.
    expect(day.exercises.flatMap((item) => item.substitutes.map((option) => option.exerciseId))).toEqual(['weighted-squat']);
  });

  test('respects partial availability for 1–7 selected days and provides exactly seven calendar entries', () => {
    const allDays: Weekday[] = [1, 2, 3, 4, 5, 6, 7];
    for (let requested = 1; requested <= allDays.length; requested += 1) {
      const days = allDays.slice(0, requested);
      const result = request({ days, maxDays: requested });
      expect(result.status).not.toBe('blocked');
      if (result.status === 'blocked') return;
      expect(result.plan.days.map((entry) => entry.weekday)).toEqual(allDays);
      const training = result.plan.days.filter((entry) => entry.kind !== 'rest').map((entry) => entry.weekday);
      expect(training.length).toBeLessThanOrEqual(Math.min(requested, 3));
      expect(training.every((day) => days.includes(day))).toBe(true);
    }
  });
});
