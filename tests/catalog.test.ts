import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { catalog, planHasProtectionConflict } from '../src/data/catalog';

describe('the exercise catalog', () => {
  it('includes complete bilingual, uniquely identified entries', () => {
    expect(catalog.exercises.length).toBeGreaterThanOrEqual(24);
    expect(new Set(catalog.exercises.map((exercise) => exercise.id)).size).toBe(catalog.exercises.length);
    for (const exercise of catalog.exercises) {
      expect(exercise.primary).toContain(exercise.volumeMuscle);
      expect(exercise.regions.length).toBeGreaterThan(0);
      for (const text of [exercise.name, exercise.instructions, exercise.cautions]) {
        expect(text.zh.trim()).not.toBe('');
        expect(text.en.trim()).not.toBe('');
      }
    }
  });

  it('points substitutions to existing movements with the same pattern and volume attribution', () => {
    const byId = new Map(catalog.exercises.map((exercise) => [exercise.id, exercise]));
    for (const exercise of catalog.exercises) {
      for (const substituteId of exercise.substitutes) {
        expect(substituteId).not.toBe(exercise.id);
        expect(byId.get(substituteId)).toMatchObject({ pattern: exercise.pattern, volumeMuscle: exercise.volumeMuscle });
      }
    }
  });

  it('requires a proper setup for all resistance pulling movements', () => {
    const pulls = catalog.exercises.filter((exercise) => exercise.pattern === 'pull');
    expect(pulls.length).toBeGreaterThan(0);
    expect(pulls.every((exercise) => exercise.equipment.length > 0)).toBe(true);
  });

  it('requires an anchor for the band row and safeties for the back squat', () => {
    const byId = new Map(catalog.exercises.map((exercise) => [exercise.id, exercise]));
    expect(byId.get('anchored-band-row')?.equipment).toEqual(['band', 'bandAnchor']);
    expect(byId.get('barbell-back-squat')?.equipment).toEqual(['barbell', 'rack', 'safeties']);
  });

  it('checks updated wrist protection against saved exercises and substitutes', () => {
    const oldPlan = { profile: { excludedRegions: ['wrist'] as const }, days: [
      { exercises: [{ exerciseId: 'machine-leg-press', substitutes: [{ exerciseId: 'seated-dumbbell-calf-raise' }] }] },
    ] };
    expect(planHasProtectionConflict(oldPlan)).toBe(true);
    expect(planHasProtectionConflict({ ...oldPlan, profile: { excludedRegions: [] } })).toBe(false);
    for (const id of ['cable-chest-fly', 'cable-face-pull', 'dumbbell-rear-delt-fly']) {
      expect(catalog.exercises.find(exercise => exercise.id === id)?.regions).toContain('wrist');
    }
  });

  it('includes local two-frame demonstration photos for every catalog exercise', () => {
    for (const exercise of catalog.exercises) {
      expect(existsSync(join(process.cwd(), 'public', 'exercises', exercise.id, '0.jpg')), `${exercise.id}/0.jpg`).toBe(true);
      expect(existsSync(join(process.cwd(), 'public', 'exercises', exercise.id, '1.jpg')), `${exercise.id}/1.jpg`).toBe(true);
    }
  });
});
