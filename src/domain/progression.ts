import type { ExercisePrescription, LoadMode, WorkoutSession } from './types';

export interface ProgressionAdvice {
  action: 'increaseLoad' | 'addReps' | 'hold' | 'deload';
  suggestedGrams: number | null;
  lastGrams: number | null;
  lastReps: number | null;
}

/**
 * Computes Double Progression advice from the most recent completed session
 * containing a given exercise (excluding warm-up sets).
 */
export function getProgressionAdvice(
  exerciseId: string,
  prescription: ExercisePrescription,
  mode: LoadMode,
  sessions: WorkoutSession[],
): ProgressionAdvice | null {
  const pastSessions = sessions
    .filter((s) => s.status === 'completed')
    .sort((a, b) => b.startedAt.localeCompare(a.startedAt));

  for (const session of pastSessions) {
    const workSets = session.sets.filter(
      (set) => set.exerciseId === exerciseId && set.status === 'completed' && !set.isWarmup,
    );
    if (workSets.length === 0) continue;

    const repsList = workSets.map((s) => s.reps).filter((r): r is number => r !== null);
    const rirList = workSets.map((s) => s.rir).filter((r): r is number => r !== null);
    const fatigueList = workSets.map((s) => s.fatigue).filter((f): f is number => f !== null);
    const lastLoad = [...workSets].reverse().find((s) => s.load && 'grams' in s.load)?.load;
    const lastGrams = lastLoad && 'grams' in lastLoad ? lastLoad.grams : null;
    const avgReps = repsList.length ? Math.round(repsList.reduce((a, b) => a + b, 0) / repsList.length) : null;
    const minReps = repsList.length ? Math.min(...repsList) : null;
    const minRir = rirList.length ? Math.min(...rirList) : null;
    const maxFatigue = fatigueList.length ? Math.max(...fatigueList) : null;

    if (maxFatigue !== null && maxFatigue >= 5 && (minReps === null || minReps < prescription.reps[0])) {
      const reduced = lastGrams !== null ? Math.max(1000, Math.round((lastGrams * 0.9) / 500) * 500) : null;
      return { action: 'deload', suggestedGrams: reduced, lastGrams, lastReps: avgReps };
    }

    const hitTopReps = workSets.length >= prescription.sets && minReps !== null && minReps >= prescription.reps[1];
    const hasReserve = minRir === null || minRir >= Math.max(1, prescription.rir[0]);

    if (hitTopReps && hasReserve) {
      if (mode === 'bodyweight' || mode === 'band' || lastGrams === null) {
        return { action: 'addReps', suggestedGrams: lastGrams, lastGrams, lastReps: avgReps };
      }
      const stepGrams = mode === 'perHand' ? 1000 : 2500;
      return {
        action: 'increaseLoad',
        suggestedGrams: lastGrams + stepGrams,
        lastGrams,
        lastReps: avgReps,
      };
    }

    if (minReps !== null && minReps >= prescription.reps[0]) {
      return { action: 'addReps', suggestedGrams: lastGrams, lastGrams, lastReps: avgReps };
    }

    return { action: 'hold', suggestedGrams: lastGrams, lastGrams, lastReps: avgReps };
  }

  return null;
}

/**
 * Calculates per-side plate breakdown for a standard 20 kg barbell.
 */
export function calculateBarbellPlates(totalGrams: number, barGrams = 20_000): number[] | null {
  if (totalGrams <= barGrams || totalGrams % 500 !== 0) return null;
  let perSide = (totalGrams - barGrams) / 2;
  const plates = [20_000, 15_000, 10_000, 5000, 2500, 1250];
  const result: number[] = [];
  for (const plate of plates) {
    while (perSide >= plate) {
      result.push(plate / 1000);
      perSide -= plate;
    }
  }
  return perSide === 0 ? result : null;
}
