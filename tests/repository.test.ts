import { IDBFactory } from 'fake-indexeddb';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ConflictError, emptyState, readState, saveState } from '../src/data/repository';

beforeEach(() => {
  vi.stubGlobal('indexedDB', new IDBFactory());
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('local data persistence', () => {
  it('reads fresh defaults with no durable personal state', async () => {
    expect(await readState()).toEqual(emptyState());
  });

  it('persists a snapshot and gives it the next revision', async () => {
    const saved = await saveState(0, { ...emptyState(), locale: 'en', theme: 'dark' });
    expect(saved).toMatchObject({ revision: 1, locale: 'en', theme: 'dark' });
    expect(await readState()).toEqual(saved);
  });

  it('rejects a concurrent write made from an older revision', async () => {
    const results = await Promise.allSettled([
      saveState(0, { ...emptyState(), theme: 'dark' }),
      saveState(0, { ...emptyState(), locale: 'en' }),
    ]);
    const succeeded = results.filter((result) => result.status === 'fulfilled');
    const rejected = results.find((result) => result.status === 'rejected');
    expect(succeeded).toHaveLength(1);
    expect(rejected?.reason).toBeInstanceOf(ConflictError);
    expect(await readState()).toEqual(succeeded[0].value);
  });

  it('keeps prior writers stale after clearing the local state', async () => {
    const saved = await saveState(0, { ...emptyState(), painPaused: true });
    await saveState(saved.revision, emptyState());
    await expect(saveState(saved.revision, saved)).rejects.toBeInstanceOf(ConflictError);
    expect(await readState()).toEqual({ ...emptyState(), revision: 2 });
  });

  it('reports unavailable storage', async () => {
    vi.stubGlobal('indexedDB', undefined);
    await expect(readState()).rejects.toThrow();
  });

  it('rejects an invalid replacement snapshot without overwriting prior data', async () => {
    const saved = await saveState(0, { ...emptyState(), theme: 'dark' });
    await expect(saveState(1, { ...saved, activePlanId: 'missing' })).rejects.toThrow();
    expect(await readState()).toEqual(saved);
  });
});
