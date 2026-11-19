"use client";

import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

export type PomodoroMode = "focus" | "shortBreak" | "longBreak";

type Settings = {
  focusMinutes: number;
  shortBreakMinutes: number;
  longBreakMinutes: number;
  autoSwitch: boolean;
  autoStartNext: boolean;
  soundEnabled: boolean;
  pauseOnBlurDuringFocus: boolean;
};

export type SessionRecord = {
  id: string;
  completedAt: number;
  durationMinutes: number;
};

type Stats = {
  totalCompleted: number;
  todayCompleted: number;
  todayKey: string;
  streak: number;
  lastCompletedDate: string | null;
  history: SessionRecord[];
};

type PomodoroState = {
  mode: PomodoroMode;
  isRunning: boolean;
  remainingMs: number;
  targetEndTs?: number;
  settings: Settings;
  stats: Stats;
  focusCycleCount: number;
  completionCount: number;
  setMode: (mode: PomodoroMode) => void;
  start: () => void;
  pause: () => void;
  resetCurrent: () => void;
  tick: () => void;
  updateSettings: (partial: Partial<Settings>) => void;
  completeNow: () => void;
  resetStats: () => void;
};

const DEFAULT_SETTINGS: Settings = {
  focusMinutes: 25,
  shortBreakMinutes: 5,
  longBreakMinutes: 15,
  autoSwitch: true,
  autoStartNext: false,
  soundEnabled: true,
  pauseOnBlurDuringFocus: false,
};

function getTodayKey(timestamp = Date.now()): string {
  const date = new Date(timestamp);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function clampMinutes(value: number, fallback: number): number {
  if (!Number.isFinite(value)) {
    return fallback;
  }

  return Math.max(1, Math.min(120, Math.round(value)));
}

function modeDurationMs(mode: PomodoroMode, settings: Settings): number {
  if (mode === "focus") {
    return settings.focusMinutes * 60_000;
  }

  if (mode === "shortBreak") {
    return settings.shortBreakMinutes * 60_000;
  }

  return settings.longBreakMinutes * 60_000;
}

function ensureToday(stats: Stats, timestamp = Date.now()): Stats {
  const todayKey = getTodayKey(timestamp);
  const history = stats.history || [];
  if (stats.todayKey === todayKey) {
    return { ...stats, history };
  }

  return {
    ...stats,
    todayKey,
    todayCompleted: 0,
    history,
  };
}

function isYesterday(lastDate: string, currentDate: string): boolean {
  const last = new Date(`${lastDate}T00:00:00Z`);
  const current = new Date(`${currentDate}T00:00:00Z`);
  const diff = current.getTime() - last.getTime();
  return diff === 24 * 60 * 60 * 1000;
}

function incrementFocusStats(stats: Stats, timestamp = Date.now(), durationMinutes: number): Stats {
  const normalized = ensureToday(stats, timestamp);
  const todayKey = getTodayKey(timestamp);

  let nextStreak = normalized.streak;
  if (!normalized.lastCompletedDate) {
    nextStreak = 1;
  } else if (normalized.lastCompletedDate === todayKey) {
    nextStreak = normalized.streak;
  } else if (isYesterday(normalized.lastCompletedDate, todayKey)) {
    nextStreak = normalized.streak + 1;
  } else {
    nextStreak = 1;
  }

  const newSession: SessionRecord = {
    id: typeof crypto !== "undefined" ? crypto.randomUUID() : Math.random().toString(),
    completedAt: timestamp,
    durationMinutes,
  };

  return {
    ...normalized,
    totalCompleted: normalized.totalCompleted + 1,
    todayCompleted: normalized.todayCompleted + 1,
    lastCompletedDate: todayKey,
    streak: nextStreak,
    history: [...normalized.history, newSession],
  };
}

function completeTransition(
  state: PomodoroState,
  now: number,
  shouldRecordCompletion: boolean,
): Partial<PomodoroState> {
  const nextCompletionCount = shouldRecordCompletion ? state.completionCount + 1 : state.completionCount;
  let nextStats = ensureToday(state.stats, now);
  let nextFocusCycleCount = state.focusCycleCount;

  if (state.mode === "focus" && shouldRecordCompletion) {
    nextStats = incrementFocusStats(nextStats, now, state.settings.focusMinutes);
    nextFocusCycleCount += 1;
  }

  if (!state.settings.autoSwitch) {
    return {
      isRunning: false,
      targetEndTs: undefined,
      remainingMs: 0,
      stats: nextStats,
      focusCycleCount: nextFocusCycleCount,
      completionCount: nextCompletionCount,
    };
  }

  const nextMode: PomodoroMode =
    state.mode === "focus"
      ? nextFocusCycleCount % 4 === 0
        ? "longBreak"
        : "shortBreak"
      : "focus";
  const nextDuration = modeDurationMs(nextMode, state.settings);
  const runImmediately = state.settings.autoStartNext;

  return {
    mode: nextMode,
    remainingMs: nextDuration,
    isRunning: runImmediately,
    targetEndTs: runImmediately ? now + nextDuration : undefined,
    stats: nextStats,
    focusCycleCount: nextFocusCycleCount,
    completionCount: nextCompletionCount,
  };
}

export const usePomodoroStore = create<PomodoroState>()(
  persist(
    (set, get) => ({
      mode: "focus",
      isRunning: false,
      remainingMs: DEFAULT_SETTINGS.focusMinutes * 60_000,
      targetEndTs: undefined,
      settings: DEFAULT_SETTINGS,
      stats: {
        totalCompleted: 0,
        todayCompleted: 0,
        todayKey: getTodayKey(),
        streak: 0,
        lastCompletedDate: null,
        history: [],
      },
      focusCycleCount: 0,
      completionCount: 0,
      setMode: (mode) => {
        const settings = get().settings;
        const duration = modeDurationMs(mode, settings);
        set({
          mode,
          remainingMs: duration,
          isRunning: false,
          targetEndTs: undefined,
          stats: ensureToday(get().stats),
        });
      },
      start: () => {
        const state = get();
        if (state.isRunning) {
          return;
        }

        const now = Date.now();
        const remainingMs =
          state.remainingMs > 0
            ? state.remainingMs
            : modeDurationMs(state.mode, state.settings);

        set({
          isRunning: true,
          remainingMs,
          targetEndTs: now + remainingMs,
          stats: ensureToday(state.stats, now),
        });
      },
      pause: () => {
        const state = get();
        if (!state.isRunning || !state.targetEndTs) {
          return;
        }

        const now = Date.now();
        set({
          isRunning: false,
          targetEndTs: undefined,
          remainingMs: Math.max(0, state.targetEndTs - now),
          stats: ensureToday(state.stats, now),
        });
      },
      resetCurrent: () => {
        const state = get();
        const now = Date.now();
        set({
          isRunning: false,
          targetEndTs: undefined,
          remainingMs: modeDurationMs(state.mode, state.settings),
          stats: ensureToday(state.stats, now),
        });
      },
      tick: () => {
        set((state) => {
          if (!state.isRunning || !state.targetEndTs) {
            return {};
          }

          const now = Date.now();
          const nextRemaining = state.targetEndTs - now;
          if (nextRemaining > 0) {
            return {
              remainingMs: nextRemaining,
            };
          }

          return completeTransition(state, now, true);
        });
      },
      updateSettings: (partial) => {
        set((state) => {
          const nextSettings: Settings = {
            ...state.settings,
            ...partial,
            focusMinutes: clampMinutes(
              partial.focusMinutes ?? state.settings.focusMinutes,
              state.settings.focusMinutes,
            ),
            shortBreakMinutes: clampMinutes(
              partial.shortBreakMinutes ?? state.settings.shortBreakMinutes,
              state.settings.shortBreakMinutes,
            ),
            longBreakMinutes: clampMinutes(
              partial.longBreakMinutes ?? state.settings.longBreakMinutes,
              state.settings.longBreakMinutes,
            ),
          };

          if (state.isRunning) {
            return {
              settings: nextSettings,
            };
          }

          return {
            settings: nextSettings,
            remainingMs: modeDurationMs(state.mode, nextSettings),
          };
        });
      },
      completeNow: () => {
        set((state) => completeTransition(state, Date.now(), false));
      },
      resetStats: () => {
        const now = Date.now();
        set({
          stats: {
            totalCompleted: 0,
            todayCompleted: 0,
            todayKey: getTodayKey(now),
            streak: 0,
            lastCompletedDate: null,
            history: [],
          },
          focusCycleCount: 0,
          completionCount: 0,
        });
      },
    }),
    {
      name: "focusflow-store-v1",
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({
        mode: state.mode,
        remainingMs: state.remainingMs,
        settings: state.settings,
        stats: state.stats,
        focusCycleCount: state.focusCycleCount,
      }),
      merge: (persistedState, currentState) => {
        const persisted = persistedState as Partial<PomodoroState> | undefined;
        if (!persisted) return currentState;

        return {
          ...currentState,
          ...persisted,
          settings: {
            ...currentState.settings,
            ...(persisted.settings ?? {}),
          },
          stats: {
            ...currentState.stats,
            ...(persisted.stats ?? {}),
            history: persisted.stats?.history ?? currentState.stats.history,
          },
        };
      },
    },
  ),
);

export function formatClock(ms: number): string {
  const totalSeconds = Math.max(0, Math.ceil(ms / 1000));
  const minutes = Math.floor(totalSeconds / 60)
    .toString()
    .padStart(2, "0");
  const seconds = (totalSeconds % 60).toString().padStart(2, "0");
  return `${minutes}:${seconds}`;
}