import type { DayKind } from './types';

export type SplitKind = 'twoSplit' | 'threeSplit' | 'fourSplit' | 'fiveSplit';
export type BlueprintDayKind = Exclude<DayKind, 'rest'>;

export interface BlueprintSlot {
  /** Movement role for clarity and targeted fallback resolution. */
  role: string;
  /** Ordered exercise IDs from authoritative primary lift down to equipment/constraint fallbacks. */
  chain: readonly string[];
  /** Relative retention priority when session duration is constrained (higher = kept first). */
  importance: number;
  /** Preferred working sets when time budget permits (scales up to 4 on primary compounds). */
  preferredSets?: number;
}

export interface BlueprintDay {
  kind: BlueprintDayKind;
  slots: BlueprintSlot[];
}

// =====================================================================
// Curated Exercise Fallback Chains (Liftosaur / Boostcamp Style)
// =====================================================================

const CHAIN_FLAT_CHEST = [
  'barbell-bench-press',
  'dumbbell-bench-press',
  'machine-chest-press',
  'dumbbell-floor-press',
  'push-up',
  'bench-incline-push-up',
  'knee-push-up',
] as const;

const CHAIN_INCLINE_CHEST = [
  'dumbbell-incline-press',
  'machine-chest-press',
  'dumbbell-bench-press',
  'dumbbell-floor-press',
  'bench-incline-push-up',
  'push-up',
  'knee-push-up',
] as const;

const CHAIN_STABLE_CHEST = [
  'machine-chest-press',
  'dumbbell-floor-press',
  'push-up',
  'bench-incline-push-up',
  'knee-push-up',
] as const;

const CHAIN_CHEST_ISO = [
  'cable-chest-fly',
  'push-up',
  'bench-incline-push-up',
  'dumbbell-floor-press',
  'knee-push-up',
] as const;

const CHAIN_FREE_ROW = [
  'barbell-row',
  'dumbbell-supported-row',
  'dumbbell-row',
  'anchored-band-row',
  'cable-seated-row',
  'machine-seated-row',
] as const;

const CHAIN_VERTICAL_PULL = [
  'cable-lat-pulldown',
  'machine-lat-pulldown',
  'anchored-band-row',
  'dumbbell-supported-row',
  'dumbbell-row',
] as const;

const CHAIN_SEATED_ROW = [
  'cable-seated-row',
  'machine-seated-row',
  'dumbbell-supported-row',
  'anchored-band-row',
  'dumbbell-row',
] as const;

const CHAIN_EXTRA_PULL = [
  'dumbbell-supported-row',
  'machine-seated-row',
  'machine-lat-pulldown',
  'dumbbell-row',
  'anchored-band-row',
] as const;

const CHAIN_OVERHEAD_PRESS = [
  'barbell-overhead-press',
  'seated-dumbbell-overhead-press',
  'dumbbell-overhead-press',
  'pike-push-up',
  'dumbbell-lateral-raise',
  'cable-lateral-raise',
] as const;

const CHAIN_SEATED_OHP = [
  'seated-dumbbell-overhead-press',
  'dumbbell-overhead-press',
  'barbell-overhead-press',
  'pike-push-up',
] as const;

const CHAIN_LATERAL = [
  'dumbbell-lateral-raise',
  'cable-lateral-raise',
] as const;

const CHAIN_SECONDARY_LATERAL = [
  'cable-lateral-raise',
  'dumbbell-lateral-raise',
] as const;

const CHAIN_REAR_DELT = [
  'cable-face-pull',
  'dumbbell-rear-delt-fly',
] as const;

const CHAIN_TRICEPS_PRIMARY = [
  'cable-triceps-pushdown',
  'anchored-band-pushdown',
  'dumbbell-overhead-triceps',
] as const;

const CHAIN_TRICEPS_LONG_HEAD = [
  'dumbbell-overhead-triceps',
  'cable-triceps-pushdown',
  'anchored-band-pushdown',
] as const;

const CHAIN_BICEPS_PRIMARY = [
  'barbell-curl',
  'dumbbell-curl',
  'cable-biceps-curl',
  'standing-band-curl',
] as const;

const CHAIN_BICEPS_BRACHIALIS = [
  'dumbbell-hammer-curl',
  'cable-biceps-curl',
  'dumbbell-curl',
  'standing-band-curl',
] as const;

const CHAIN_BICEPS_CABLE = [
  'cable-biceps-curl',
  'dumbbell-curl',
  'dumbbell-hammer-curl',
  'standing-band-curl',
] as const;

const CHAIN_PRIMARY_SQUAT = [
  'barbell-back-squat',
  'goblet-squat',
  'machine-leg-press',
  'dumbbell-reverse-lunge',
  'bodyweight-squat',
  'bodyweight-split-squat',
] as const;

const CHAIN_HINGE_HAMSTRING = [
  'barbell-romanian-deadlift',
  'dumbbell-romanian-deadlift',
  'single-leg-dumbbell-rdl',
  'band-good-morning',
  'dumbbell-glute-bridge',
  'floor-glute-bridge',
] as const;

const CHAIN_LEG_PRESS_FIRST = [
  'machine-leg-press',
  'bulgarian-split-squat',
  'dumbbell-reverse-lunge',
  'goblet-squat',
  'bodyweight-split-squat',
] as const;

const CHAIN_UNILATERAL_SQUAT = [
  'bulgarian-split-squat',
  'machine-leg-press',
  'dumbbell-reverse-lunge',
  'goblet-squat',
  'bodyweight-split-squat',
] as const;

const CHAIN_GLUTE_THRUST = [
  'barbell-hip-thrust',
  'bench-hip-thrust',
  'dumbbell-glute-bridge',
  'single-leg-glute-bridge',
  'floor-glute-bridge',
] as const;

const CHAIN_LEG_CURL = [
  'machine-leg-curl',
  'single-leg-dumbbell-rdl',
  'floor-glute-bridge',
] as const;

const CHAIN_CALF = [
  'seated-dumbbell-calf-raise',
  'single-leg-calf-raise',
  'floor-calf-raise',
] as const;

const CHAIN_CORE = [
  'reverse-crunch',
  'forearm-plank',
  'dead-bug',
  'bird-dog',
] as const;

/**
 * Returns the curated workout blueprint for a split cycle.
 * Exercises are ordered in intended biomechanical sequence and carry
 * ordered equipment fallback chains plus importance weights for shorter sessions.
 */
export function getSplitBlueprint(split: SplitKind, includeCore: boolean): BlueprintDay[] {
  if (split === 'twoSplit') {
    return [
      {
        kind: 'upper',
        slots: [
          { role: 'flatChest', chain: CHAIN_FLAT_CHEST, importance: 100, preferredSets: 4 },
          { role: 'freeRow', chain: CHAIN_FREE_ROW, importance: 95, preferredSets: 4 },
          { role: 'overheadPress', chain: CHAIN_OVERHEAD_PRESS, importance: 85 },
          { role: 'verticalPull', chain: CHAIN_VERTICAL_PULL, importance: 80 },
          { role: 'tricepsPrimary', chain: CHAIN_TRICEPS_PRIMARY, importance: 60 },
          { role: 'bicepsPrimary', chain: CHAIN_BICEPS_PRIMARY, importance: 55 },
        ],
      },
      {
        kind: 'lower',
        slots: includeCore
          ? [
              { role: 'primarySquat', chain: CHAIN_PRIMARY_SQUAT, importance: 100, preferredSets: 4 },
              { role: 'hingeHamstring', chain: CHAIN_HINGE_HAMSTRING, importance: 95 },
              { role: 'unilateralSquat', chain: CHAIN_UNILATERAL_SQUAT, importance: 80 },
              { role: 'legCurl', chain: CHAIN_LEG_CURL, importance: 70 },
              { role: 'core', chain: CHAIN_CORE, importance: 65 },
              { role: 'calf', chain: CHAIN_CALF, importance: 50 },
            ]
          : [
              { role: 'primarySquat', chain: CHAIN_PRIMARY_SQUAT, importance: 100, preferredSets: 4 },
              { role: 'hingeHamstring', chain: CHAIN_HINGE_HAMSTRING, importance: 95 },
              { role: 'unilateralSquat', chain: CHAIN_UNILATERAL_SQUAT, importance: 80 },
              { role: 'legCurl', chain: CHAIN_LEG_CURL, importance: 70 },
              { role: 'calf', chain: CHAIN_CALF, importance: 60 },
              { role: 'gluteThrust', chain: CHAIN_GLUTE_THRUST, importance: 50 },
            ],
      },
    ];
  }

  if (split === 'threeSplit') {
    return [
      {
        kind: 'chestTriceps',
        slots: [
          { role: 'flatChest', chain: CHAIN_FLAT_CHEST, importance: 100, preferredSets: 4 },
          { role: 'inclineChest', chain: CHAIN_INCLINE_CHEST, importance: 90 },
          { role: 'chestIso', chain: CHAIN_CHEST_ISO, importance: 75 },
          { role: 'tricepsPrimary', chain: CHAIN_TRICEPS_PRIMARY, importance: 65 },
          { role: 'tricepsLongHead', chain: CHAIN_TRICEPS_LONG_HEAD, importance: 55 },
        ],
      },
      {
        kind: 'backBiceps',
        slots: [
          { role: 'freeRow', chain: CHAIN_FREE_ROW, importance: 100, preferredSets: 4 },
          { role: 'verticalPull', chain: CHAIN_VERTICAL_PULL, importance: 90 },
          { role: 'seatedRow', chain: CHAIN_SEATED_ROW, importance: 80 },
          { role: 'rearDelt', chain: CHAIN_REAR_DELT, importance: 70 },
          { role: 'bicepsPrimary', chain: CHAIN_BICEPS_PRIMARY, importance: 60 },
          { role: 'bicepsBrachialis', chain: CHAIN_BICEPS_BRACHIALIS, importance: 50 },
        ],
      },
      {
        kind: 'legsShoulders',
        slots: includeCore
          ? [
              { role: 'primarySquat', chain: CHAIN_PRIMARY_SQUAT, importance: 100, preferredSets: 4 },
              { role: 'hingeHamstring', chain: CHAIN_HINGE_HAMSTRING, importance: 95 },
              { role: 'overheadPress', chain: CHAIN_OVERHEAD_PRESS, importance: 85 },
              { role: 'secondaryQuad', chain: CHAIN_LEG_PRESS_FIRST, importance: 75 },
              { role: 'lateralRaise', chain: CHAIN_LATERAL, importance: 70 },
              { role: 'core', chain: CHAIN_CORE, importance: 60 },
            ]
          : [
              { role: 'primarySquat', chain: CHAIN_PRIMARY_SQUAT, importance: 100, preferredSets: 4 },
              { role: 'hingeHamstring', chain: CHAIN_HINGE_HAMSTRING, importance: 95 },
              { role: 'overheadPress', chain: CHAIN_OVERHEAD_PRESS, importance: 85 },
              { role: 'secondaryQuad', chain: CHAIN_LEG_PRESS_FIRST, importance: 75 },
              { role: 'lateralRaise', chain: CHAIN_LATERAL, importance: 70 },
              { role: 'calf', chain: CHAIN_CALF, importance: 60 },
            ],
      },
    ];
  }

  if (split === 'fourSplit') {
    return [
      {
        kind: 'chest',
        slots: [
          { role: 'flatChest', chain: CHAIN_FLAT_CHEST, importance: 100, preferredSets: 4 },
          { role: 'inclineChest', chain: CHAIN_INCLINE_CHEST, importance: 90 },
          { role: 'stableChest', chain: CHAIN_STABLE_CHEST, importance: 75 },
          { role: 'chestIso', chain: CHAIN_CHEST_ISO, importance: 65 },
        ],
      },
      {
        kind: 'back',
        slots: [
          { role: 'freeRow', chain: CHAIN_FREE_ROW, importance: 100, preferredSets: 4 },
          { role: 'verticalPull', chain: CHAIN_VERTICAL_PULL, importance: 90 },
          { role: 'seatedRow', chain: CHAIN_SEATED_ROW, importance: 80 },
          { role: 'rearDelt', chain: CHAIN_REAR_DELT, importance: 70 },
        ],
      },
      {
        kind: 'shouldersArms',
        slots: [
          { role: 'overheadPress', chain: CHAIN_OVERHEAD_PRESS, importance: 100, preferredSets: 4 },
          { role: 'lateralRaise', chain: CHAIN_LATERAL, importance: 90 },
          { role: 'tricepsPrimary', chain: CHAIN_TRICEPS_PRIMARY, importance: 80 },
          { role: 'bicepsPrimary', chain: CHAIN_BICEPS_PRIMARY, importance: 75 },
          { role: 'tricepsLongHead', chain: CHAIN_TRICEPS_LONG_HEAD, importance: 65 },
          { role: 'bicepsBrachialis', chain: CHAIN_BICEPS_BRACHIALIS, importance: 60 },
        ],
      },
      {
        kind: 'legs',
        slots: includeCore
          ? [
              { role: 'primarySquat', chain: CHAIN_PRIMARY_SQUAT, importance: 100, preferredSets: 4 },
              { role: 'hingeHamstring', chain: CHAIN_HINGE_HAMSTRING, importance: 90 },
              { role: 'unilateralSquat', chain: CHAIN_UNILATERAL_SQUAT, importance: 80 },
              { role: 'legCurl', chain: CHAIN_LEG_CURL, importance: 70 },
              { role: 'core', chain: CHAIN_CORE, importance: 65 },
              { role: 'calf', chain: CHAIN_CALF, importance: 50 },
            ]
          : [
              { role: 'primarySquat', chain: CHAIN_PRIMARY_SQUAT, importance: 100, preferredSets: 4 },
              { role: 'hingeHamstring', chain: CHAIN_HINGE_HAMSTRING, importance: 90 },
              { role: 'unilateralSquat', chain: CHAIN_UNILATERAL_SQUAT, importance: 80 },
              { role: 'legCurl', chain: CHAIN_LEG_CURL, importance: 70 },
              { role: 'calf', chain: CHAIN_CALF, importance: 65 },
              { role: 'gluteThrust', chain: CHAIN_GLUTE_THRUST, importance: 50 },
            ],
      },
    ];
  }

  // fiveSplit: Chest / Back / Shoulders / Arms / Legs
  return [
    {
      kind: 'chest',
      slots: [
        { role: 'flatChest', chain: CHAIN_FLAT_CHEST, importance: 100, preferredSets: 4 },
        { role: 'inclineChest', chain: CHAIN_INCLINE_CHEST, importance: 90 },
        { role: 'stableChest', chain: CHAIN_STABLE_CHEST, importance: 75 },
        { role: 'chestIso', chain: CHAIN_CHEST_ISO, importance: 65 },
      ],
    },
    {
      kind: 'back',
      slots: [
        { role: 'freeRow', chain: CHAIN_FREE_ROW, importance: 100, preferredSets: 4 },
        { role: 'verticalPull', chain: CHAIN_VERTICAL_PULL, importance: 90 },
        { role: 'seatedRow', chain: CHAIN_SEATED_ROW, importance: 80 },
        { role: 'extraPull', chain: CHAIN_EXTRA_PULL, importance: 70 },
        { role: 'rearDelt', chain: CHAIN_REAR_DELT, importance: 60 },
      ],
    },
    {
      kind: 'shoulders',
      slots: [
        { role: 'overheadPress', chain: CHAIN_OVERHEAD_PRESS, importance: 100, preferredSets: 4 },
        { role: 'seatedOhp', chain: CHAIN_SEATED_OHP, importance: 85 },
        { role: 'lateralRaise', chain: CHAIN_LATERAL, importance: 80 },
        { role: 'secondaryLateral', chain: CHAIN_SECONDARY_LATERAL, importance: 70 },
        { role: 'rearDelt', chain: CHAIN_REAR_DELT, importance: 65 },
      ],
    },
    {
      kind: 'arms',
      slots: [
        { role: 'bicepsPrimary', chain: CHAIN_BICEPS_PRIMARY, importance: 95 },
        { role: 'tricepsPrimary', chain: CHAIN_TRICEPS_PRIMARY, importance: 95 },
        { role: 'bicepsBrachialis', chain: CHAIN_BICEPS_BRACHIALIS, importance: 80 },
        { role: 'tricepsLongHead', chain: CHAIN_TRICEPS_LONG_HEAD, importance: 80 },
        { role: 'bicepsCable', chain: CHAIN_BICEPS_CABLE, importance: 65 },
      ],
    },
    {
      kind: 'legs',
      slots: includeCore
        ? [
            { role: 'primarySquat', chain: CHAIN_PRIMARY_SQUAT, importance: 100, preferredSets: 4 },
            { role: 'hingeHamstring', chain: CHAIN_HINGE_HAMSTRING, importance: 90 },
            { role: 'unilateralSquat', chain: CHAIN_UNILATERAL_SQUAT, importance: 80 },
            { role: 'legCurl', chain: CHAIN_LEG_CURL, importance: 70 },
            { role: 'core', chain: CHAIN_CORE, importance: 65 },
            { role: 'calf', chain: CHAIN_CALF, importance: 50 },
          ]
        : [
            { role: 'primarySquat', chain: CHAIN_PRIMARY_SQUAT, importance: 100, preferredSets: 4 },
            { role: 'hingeHamstring', chain: CHAIN_HINGE_HAMSTRING, importance: 90 },
            { role: 'unilateralSquat', chain: CHAIN_UNILATERAL_SQUAT, importance: 80 },
            { role: 'legCurl', chain: CHAIN_LEG_CURL, importance: 70 },
            { role: 'calf', chain: CHAIN_CALF, importance: 65 },
            { role: 'gluteThrust', chain: CHAIN_GLUTE_THRUST, importance: 50 },
          ],
    },
  ];
}
