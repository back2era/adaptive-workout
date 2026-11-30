"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { ConflictError, emptyState, readState, saveState } from "@/data/repository";
import type { AppState } from "@/domain/types";

type AppError = "storage" | "conflict";

interface AppContextValue {
  state: AppState;
  ready: boolean;
  error: AppError | null;
  pending: boolean;
  pendingSafetyId: string | null;
  readSafetyHold: () => string | null;
  holdSafety: () => string;
  clearSafetyHold: (id: string | null) => void;
  refresh: () => Promise<void>;
  mutate: (update: (current: AppState) => AppState) => Promise<boolean>;
  t: (zh: string, en: string) => string;
}

const AppContext = createContext<AppContextValue | null>(null);
const safetyKey = "adaptive-workout-pending-safety";

export function AppProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState(emptyState);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<AppError | null>(null);
  const [pending, setPending] = useState(false);
  const [pendingSafetyId, setPendingSafetyId] = useState<string | null>(null);
  const safetyRef = useRef<string | null>(null);
  const current = useRef(state);
  const busy = useRef(false);
  const channel = useRef<BroadcastChannel | null>(null);
  const stale = useRef(false);

  const setSafety = useCallback((id: string | null) => {
    safetyRef.current = id;
    setPendingSafetyId(id);
  }, []);

  const readSafetyHold = useCallback(() => {
    try {
      return localStorage.getItem(safetyKey) ?? safetyRef.current;
    } catch {
      return safetyRef.current;
    }
  }, []);

  const holdSafety = useCallback(() => {
    const id = crypto.randomUUID();
    setSafety(id);
    try { localStorage.setItem(safetyKey, id); } catch { /* Keep the hold in this tab when browser storage is unavailable. */ }
    return id;
  }, [setSafety]);

  const clearSafetyHold = useCallback((id: string | null) => {
    if (id === null || readSafetyHold() !== id) return;
    setSafety(null);
    try {
      if (localStorage.getItem(safetyKey) === id) localStorage.removeItem(safetyKey);
    } catch { /* The in-memory hold is already cleared. */ }
  }, [readSafetyHold, setSafety]);

  const commit = useCallback((value: AppState) => {
    if (value.revision >= current.current.revision) {
      current.current = value;
      setState(value);
    }
  }, []);

  const refresh = useCallback(async () => {
    try {
      commit(await readState());
      stale.current = false;
      setError(null);
    } catch {
      setError("storage");
    } finally {
      setReady(true);
    }
  }, [commit]);

  useEffect(() => {
    setSafety(readSafetyHold());
    function syncSafety(event: StorageEvent) {
      if (event.key === safetyKey || event.key === null) setSafety(event.key === null ? null : event.newValue);
    }
    window.addEventListener("storage", syncSafety);
    void refresh();
    if (typeof BroadcastChannel !== "undefined") {
      const connection = new BroadcastChannel("adaptive-workout-state");
      channel.current = connection;
      connection.onmessage = () => {
        stale.current = true;
        setError("conflict");
      };
      return () => {
        connection.close();
        channel.current = null;
        window.removeEventListener("storage", syncSafety);
      };
    }
    return () => window.removeEventListener("storage", syncSafety);
  }, [readSafetyHold, refresh, setSafety]);

  useEffect(() => {
    document.documentElement.lang = state.locale === "zh" ? "zh-CN" : "en";
    document.documentElement.dataset.theme = state.theme;
  }, [state.locale, state.theme]);

  const mutate = useCallback(async (update: (value: AppState) => AppState) => {
    if (busy.current || stale.current) return false;
    busy.current = true;
    setPending(true);
    try {
      const snapshot = current.current;
      const updated = update(snapshot);
      if (updated !== snapshot) {
        commit(await saveState(snapshot.revision, updated));
        channel.current?.postMessage("updated");
      }
      setError(null);
      return true;
    } catch (failure) {
      stale.current = failure instanceof ConflictError;
      setError(stale.current ? "conflict" : "storage");
      return false;
    } finally {
      busy.current = false;
      setPending(false);
    }
  }, [commit]);

  const t = (zh: string, en: string) => state.locale === "zh" ? zh : en;

  return <AppContext.Provider value={{ state, ready, error, pending, pendingSafetyId, readSafetyHold, holdSafety, clearSafetyHold, refresh, mutate, t }}>{children}</AppContext.Provider>;
}

export function useApp() {
  const context = useContext(AppContext);
  if (!context) throw new Error("AppProvider is required");
  return context;
}
