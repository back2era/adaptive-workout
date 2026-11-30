import type { PatternId, Weekday } from './types';

/** Versioned defaults for planning heuristics and time budgets. */
export type TrainingRules = {
  version: string;
  weekdays: Weekday[];
  minimumMinutes: number;
  maximumMinutes: number;
  standardTrainingWeeks: number;
  minimumSameTypeDayGap: number;
  maximumFullBodyDays: number;
  upperLowerDays: number;
  pplMinDays: number;
  pplMaxDays: number;
  tiers: Record<'conservative' | 'standard', {
    difficultyLimit: 1 | 2 | 3;
    targetSets: number;
    weeklySetLimit: number;
    exerciseSetLimit: number;
    exerciseCountLimit: number;
    rir: [number, number];
  }>;
  priorityBonusSets: number;
  basePatterns: PatternId[];
  reps: {
    main: [number, number];
    strength: [number, number];
    accessory: [number, number];
  };
  restSeconds: {
    strength: number;
    compound: number;
    accessory: number;
  };
  timeSeconds: {
    generalWarmup: number;
    buffer: number;
    setup: number;
    loadedCompoundWarmup: number;
    rep: number;
  };
  startingLoad: {
    days: number;
    minimumRir: number;
    percent: number;
    maximumGrams: number;
    maximumReps: number;
    maximumRir: number;
  };
};

export const defaultRules: TrainingRules = {
  version: '2.0.1',
  weekdays: [1, 2, 3, 4, 5, 6, 7],
  minimumMinutes: 15,
  maximumMinutes: 90,
  standardTrainingWeeks: 8,
  minimumSameTypeDayGap: 2,
  maximumFullBodyDays: 3,
  upperLowerDays: 4,
  pplMinDays: 3,
  pplMaxDays: 5,
  tiers: {
    conservative: { difficultyLimit: 1, targetSets: 4, weeklySetLimit: 6, exerciseSetLimit: 2, exerciseCountLimit: 5, rir: [3, 4] },
    standard: { difficultyLimit: 2, targetSets: 6, weeklySetLimit: 8, exerciseSetLimit: 3, exerciseCountLimit: 6, rir: [2, 3] },
  },
  priorityBonusSets: 1,
  basePatterns: ['squat', 'hinge', 'push', 'pull'],
  reps: { main: [8, 12], strength: [6, 8], accessory: [10, 15] },
  restSeconds: { strength: 180, compound: 120, accessory: 90 },
  timeSeconds: { generalWarmup: 300, buffer: 120, setup: 60, loadedCompoundWarmup: 90, rep: 4 },
  startingLoad: { days: 28, minimumRir: 3, percent: 90, maximumGrams: 500_000, maximumReps: 100, maximumRir: 10 },
};
