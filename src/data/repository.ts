import type { AppState } from '../domain/types';

const databaseName = 'adaptive-workout';
const storeName = 'workspace';
const stateKey = 'current';
const schemaVersion = 1;

export class ConflictError extends Error {
  constructor() {
    super('This workout workspace was changed in another tab.');
    this.name = 'ConflictError';
  }
}

export function emptyState(): AppState {
  return {
    revision: 0,
    locale: 'zh',
    theme: 'system',
    profile: null,
    plans: [],
    activePlanId: null,
    sessions: [],
    painPaused: false,
    safetyEventId: null,
    resetId: null,
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function decodeState(value: unknown): AppState {
  if (value === undefined) return emptyState();

  if (!isRecord(value) || value.version !== schemaVersion || !isRecord(value.state)) {
    throw new Error('The saved workout workspace has an unsupported data format.');
  }

  const state = value.state;
  if (
    typeof state.revision !== 'number' || !Number.isSafeInteger(state.revision) || state.revision < 0 ||
    (state.locale !== 'zh' && state.locale !== 'en') ||
    (state.theme !== 'system' && state.theme !== 'light' && state.theme !== 'dark') ||
    (state.profile !== null && !isRecord(state.profile)) ||
    !Array.isArray(state.plans) || !state.plans.every(isRecord) ||
    !Array.isArray(state.sessions) || !state.sessions.every(isRecord) ||
    (state.activePlanId !== null &&
      (typeof state.activePlanId !== 'string' || !state.plans.some((plan) => plan.id === state.activePlanId))) ||
    typeof state.painPaused !== 'boolean' ||
    (state.safetyEventId !== undefined && state.safetyEventId !== null && typeof state.safetyEventId !== 'string') ||
    (state.resetId !== undefined && state.resetId !== null && typeof state.resetId !== 'string')
  ) {
    throw new Error('The saved workout workspace is invalid.');
  }

  return { ...state, safetyEventId: state.safetyEventId ?? null, resetId: state.resetId ?? null } as unknown as AppState;
}

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('Local workout storage is unavailable.'));
      return;
    }

    const request = indexedDB.open(databaseName, schemaVersion);
    let blocked = false;
    request.onupgradeneeded = () => {
      request.result.createObjectStore(storeName);
    };
    request.onerror = () => reject(request.error);
    request.onblocked = () => {
      blocked = true;
      reject(new Error('Local workout storage is blocked by another tab.'));
    };
    request.onsuccess = () => {
      const database = request.result;
      if (blocked) {
        database.close();
        return;
      }
      database.onversionchange = () => database.close();
      resolve(database);
    };
  });
}

export async function readState(): Promise<AppState> {
  const database = await openDatabase();
  try {
    const value = await new Promise<unknown>((resolve, reject) => {
      const transaction = database.transaction(storeName, 'readonly');
      const request = transaction.objectStore(storeName).get(stateKey);
      transaction.oncomplete = () => resolve(request.result);
      transaction.onabort = () => reject(transaction.error ?? new Error('Could not read your workout workspace.'));
    });
    return decodeState(value);
  } finally {
    database.close();
  }
}

export async function saveState(expectedRevision: number, next: AppState): Promise<AppState> {
  if (!Number.isSafeInteger(expectedRevision) || expectedRevision < 0 || expectedRevision === Number.MAX_SAFE_INTEGER) {
    throw new Error('Invalid workout workspace revision.');
  }

  const snapshot = structuredClone({ ...next, revision: expectedRevision + 1 });
  const record = { version: schemaVersion, state: snapshot };
  decodeState(record);
  const database = await openDatabase();
  try {
    await new Promise<void>((resolve, reject) => {
      const transaction = database.transaction(storeName, 'readwrite');
      const store = transaction.objectStore(storeName);
      const existing = store.get(stateKey);
      let writeError: unknown;

      transaction.oncomplete = () => resolve();
      transaction.onabort = () => reject(writeError ?? transaction.error ?? new Error('Could not save your workout workspace.'));
      existing.onsuccess = () => {
        try {
          // Comparing and writing in one transaction prevents a stale tab from restoring cleared data.
          if (decodeState(existing.result).revision !== expectedRevision) {
            throw new ConflictError();
          }
          store.put(record, stateKey);
        } catch (error) {
          writeError = error;
          transaction.abort();
        }
      };
    });
    return snapshot;
  } finally {
    database.close();
  }
}
