import { describe, expect, test } from 'vitest';
import { catalog } from '../src/data/catalog';
import { generatePlan } from '../src/domain/planner';
import { calculateBarbellPlates, getProgressionAdvice } from '../src/domain/progression';
import type { ExercisePrescription, TrainingProfile, WorkoutSession } from '../src/domain/types';

const baseProfile: TrainingProfile = {
  ageConfirmed: true,
  screening: 'clear',
  goal: 'muscle',
  days: [1, 2, 3, 5, 6],
  maxDays: 5,
  minutes: 60,
  equipment: ['dumbbell', 'barbell', 'bench', 'rack', 'safeties', 'cable'],
  experience: 'intermediate',
  splitPreference: 'ppl',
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

describe('ppl split and progression engine', () => {
  test('generates a 5-day push/pull/legs/upper/lower split for experienced/intermediate users', () => {
    const result = generatePlan({ profile: baseProfile, asOfDate: '2026-11-30' }, catalog);
    expect(result.status).toBe('ready');
    if (result.status === 'blocked') return;
    expect(result.plan.split).toBe('ppl');
    const activeKinds = result.plan.days.filter((d) => d.kind !== 'rest').map((d) => d.kind);
    expect(activeKinds).toEqual(['push', 'pull', 'legs', 'upper', 'lower']);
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

  test('prioritizes barbell bench press, back squat, RDL, and barbell row for a 4-month gym lifter', () => {
    const gymProfile: TrainingProfile = {
      ...baseProfile,
      experience: 'intermediate',
      splitPreference: 'ppl',
      equipment: [
        'dumbbell', 'band', 'bandAnchor', 'bench', 'barbell', 'rack', 'safeties',
        'cable', 'legPress', 'legCurl', 'chestPress', 'latPulldown', 'seatedRow',
      ],
    };
    const result = generatePlan({ profile: gymProfile, asOfDate: '2026-11-30' }, catalog);
    expect(result.status).toBe('ready');
    if (result.status === 'blocked') return;
    const allIds = result.plan.days.flatMap((d) => d.exercises.map((e) => e.exerciseId));
    expect(allIds).toContain('barbell-bench-press');
    expect(allIds).toContain('barbell-back-squat');
    expect(allIds).toContain('barbell-romanian-deadlift');
    expect(allIds).toContain('barbell-row');
  });

  test('breaks down barbell load into per-side plates', () => {
    expect(calculateBarbellPlates(60_000)).toEqual([20]);
    expect(calculateBarbellPlates(55_000)).toEqual([15, 2.5]);
    expect(calculateBarbellPlates(20_000)).toBeNull();
  });
});
