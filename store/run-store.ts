"use client";

import { create } from "zustand";
import type { ExecutionLogEntry, HistoryEntry, RunState, RunStatus } from "@/lib/types";

const HISTORY_KEY = "ai-decision-flow:history:v1";

function loadHistory(): HistoryEntry[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(HISTORY_KEY);
    return raw ? (JSON.parse(raw) as HistoryEntry[]) : [];
  } catch {
    return [];
  }
}

function saveHistory(history: HistoryEntry[]) {
  window.localStorage.setItem(HISTORY_KEY, JSON.stringify(history.slice(0, 50)));
}

interface RunStoreState {
  run: RunState | null;
  history: HistoryEntry[];
  setRun: (run: RunState | null) => void;
  appendLog: (entry: ExecutionLogEntry) => void;
  commitToHistory: (entry: HistoryEntry) => void;
  clearHistory: () => void;
}

export const useRunStore = create<RunStoreState>((set, get) => ({
  run: null,
  history: loadHistory(),

  setRun: (run) => set({ run }),

  appendLog: (entry) =>
    set((state) => ({
      run: state.run ? { ...state.run, logs: [...state.run.logs, entry] } : state.run,
    })),

  commitToHistory: (entry) => {
    const history = [entry, ...get().history];
    saveHistory(history);
    set({ history });
  },

  clearHistory: () => {
    saveHistory([]);
    set({ history: [] });
  },
}));

export type { RunStatus };
