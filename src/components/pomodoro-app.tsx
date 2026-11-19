"use client";

import { AnimatePresence, motion } from "framer-motion";
import Image from "next/image";
import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";

import { readCookie, writeCookie } from "@/lib/cookies";
import { APP_VERSION, AUTHOR_EMAIL, AUTHOR_NAME, AUTHOR_URL } from "@/lib/site";
import { useIsClient } from "@/lib/use-is-client";
import { formatClock, PomodoroMode, usePomodoroStore } from "@/store/pomodoro-store";
import type { Dictionary, Locale } from "@/i18n/dictionaries";
import { locales } from "@/i18n/dictionaries";
import { LanguageSuggester } from "./language-suggester";

type ThemeMode = "dark" | "light" | "system";
type NotificationPermissionState = "default" | "denied" | "granted";
type AppTab = "timer" | "stats" | "settings";
type TodoItem = { id: string; text: string; done: boolean };
type HistoryFilter = "all" | "today" | "week" | "month";
type ResetConfirmState = "idle" | "confirm";

const THEME_COOKIE_NAME = "focus-theme";
const THEME_STORAGE_KEY = "focus-theme-local";
const TODO_STORAGE_KEY = "focus-todos-v1";

/* Single-colour icon names for mode pills */
const modeIconMap: Record<PomodoroMode, React.ReactNode> = {
  focus: <TargetIcon />,
  shortBreak: <CoffeeIcon />,
  longBreak: <SofaIcon />,
};

const themeListeners = new Set<() => void>();

function subscribeTheme(listener: () => void) {
  themeListeners.add(listener);
  return () => {
    themeListeners.delete(listener);
  };
}

function getThemeSnapshot(): ThemeMode {
  const v =
    (readCookie(THEME_COOKIE_NAME) as ThemeMode | null) ??
    (localStorage.getItem(THEME_STORAGE_KEY) as ThemeMode | null);
  return v === "light" || v === "dark" || v === "system" ? v : "system";
}

function updateStoredTheme(theme: ThemeMode) {
  localStorage.setItem(THEME_STORAGE_KEY, theme);
  writeCookie(THEME_COOKIE_NAME, theme, 365);
  themeListeners.forEach((listener) => listener());
}

function subscribeSystemColorScheme(listener: () => void) {
  const mql = window.matchMedia("(prefers-color-scheme: light)");
  mql.addEventListener("change", listener);
  return () => mql.removeEventListener("change", listener);
}

function getSystemIsLight(): boolean {
  return window.matchMedia("(prefers-color-scheme: light)").matches;
}

const notifListeners = new Set<() => void>();

function subscribeNotifPermission(listener: () => void) {
  notifListeners.add(listener);
  let permStatus: PermissionStatus | null = null;
  if ("permissions" in navigator && navigator.permissions.query) {
    navigator.permissions
      .query({ name: "notifications" })
      .then((status) => {
        permStatus = status;
        status.onchange = listener;
      })
      .catch(() => {});
  }
  return () => {
    notifListeners.delete(listener);
    if (permStatus) permStatus.onchange = null;
  };
}

function getNotifPermissionSnapshot(): NotificationPermissionState {
  if (!("Notification" in window)) return "denied";
  return window.Notification.permission;
}

const EMPTY_TODOS: TodoItem[] = [];
let cachedTodosRaw: string | null = null;
let cachedTodosParsed: TodoItem[] = EMPTY_TODOS;
const todoListeners = new Set<() => void>();

function subscribeTodos(listener: () => void) {
  todoListeners.add(listener);
  const onStorage = (e: StorageEvent) => {
    if (e.key === TODO_STORAGE_KEY) listener();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    todoListeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

function getTodosSnapshot(): TodoItem[] {
  const raw = localStorage.getItem(TODO_STORAGE_KEY);
  if (raw === cachedTodosRaw) return cachedTodosParsed;
  cachedTodosRaw = raw;
  if (!raw) {
    cachedTodosParsed = EMPTY_TODOS;
    return cachedTodosParsed;
  }
  try {
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) {
      cachedTodosParsed = EMPTY_TODOS;
      return cachedTodosParsed;
    }
    cachedTodosParsed = parsed.filter(
      (i): i is TodoItem =>
        typeof i === "object" &&
        i !== null &&
        typeof (i as TodoItem).id === "string" &&
        typeof (i as TodoItem).text === "string" &&
        typeof (i as TodoItem).done === "boolean",
    );
  } catch {
    cachedTodosParsed = EMPTY_TODOS;
  }
  return cachedTodosParsed;
}

function writeTodos(updater: (current: TodoItem[]) => TodoItem[]) {
  const next = updater(getTodosSnapshot());
  const raw = JSON.stringify(next);
  cachedTodosRaw = raw;
  cachedTodosParsed = next;
  localStorage.setItem(TODO_STORAGE_KEY, raw);
  todoListeners.forEach((listener) => listener());
}

function applyMode(mode: PomodoroMode) {
  document.documentElement.setAttribute("data-mode", mode);
}

function beep() {
  try {
    const Ctx =
      window.AudioContext ||
      (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctx) return;
    const ctx = new Ctx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(880, ctx.currentTime);
    gain.gain.setValueAtTime(0.0001, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.1, ctx.currentTime + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.35);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.onended = () => {
      void ctx.close().catch(() => {});
    };
    osc.start();
    osc.stop(ctx.currentTime + 0.35);
  } catch {
    // Ignore audio context errors when autoplay policy restricts playback
  }
}

export function PomodoroApp({ dict, locale }: { dict: Dictionary; locale: Locale }) {
  const mounted = useIsClient();
  const [langDropdownOpen, setLangDropdownOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<AppTab>("timer");
  const [historyFilter, setHistoryFilter] = useState<HistoryFilter>("today");
  const theme = useSyncExternalStore(subscribeTheme, getThemeSnapshot, () => "system" as ThemeMode);
  const systemIsLight = useSyncExternalStore(subscribeSystemColorScheme, getSystemIsLight, () => false);
  const resolvedTheme: "dark" | "light" =
    theme === "system" ? (systemIsLight ? "light" : "dark") : theme;
  const [tasksOpen, setTasksOpen] = useState(false);
  const notifPermission = useSyncExternalStore(
    subscribeNotifPermission,
    getNotifPermissionSnapshot,
    () => "default" as NotificationPermissionState,
  );
  const todos = useSyncExternalStore(subscribeTodos, getTodosSnapshot, () => EMPTY_TODOS);
  const [newTodo, setNewTodo] = useState("");
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [resetConfirm, setResetConfirm] = useState<ResetConfirmState>("idle");
  const langSwitcherRef = useRef<HTMLDivElement | null>(null);

  const mode = usePomodoroStore((s) => s.mode);
  const isRunning = usePomodoroStore((s) => s.isRunning);
  const remainingMs = usePomodoroStore((s) => s.remainingMs);
  const settings = usePomodoroStore((s) => s.settings);
  const stats = usePomodoroStore((s) => s.stats);
  const completionCount = usePomodoroStore((s) => s.completionCount);
  const setMode = usePomodoroStore((s) => s.setMode);
  const start = usePomodoroStore((s) => s.start);
  const pause = usePomodoroStore((s) => s.pause);
  const resetCurrent = usePomodoroStore((s) => s.resetCurrent);
  const tick = usePomodoroStore((s) => s.tick);
  const updateSettings = usePomodoroStore((s) => s.updateSettings);
  const completeNow = usePomodoroStore((s) => s.completeNow);
  const resetStats = usePomodoroStore((s) => s.resetStats);
  const prevCount = useRef(completionCount);
  const pausedByBlurRef = useRef(false);

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", resolvedTheme);
  }, [resolvedTheme]);
  useEffect(() => { applyMode(mode); }, [mode]);

  useEffect(() => {
    if (!langDropdownOpen && !tasksOpen) return;

    const handlePointerDown = (e: PointerEvent) => {
      if (
        langDropdownOpen &&
        langSwitcherRef.current &&
        !langSwitcherRef.current.contains(e.target as Node)
      ) {
        setLangDropdownOpen(false);
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setLangDropdownOpen(false);
        setTasksOpen(false);
      }
    };

    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [langDropdownOpen, tasksOpen]);

  useEffect(() => {
    const handleFsChange = () => setIsFullscreen(!!document.fullscreenElement);
    document.addEventListener("fullscreenchange", handleFsChange);
    return () => document.removeEventListener("fullscreenchange", handleFsChange);
  }, []);

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(() => { });
    } else {
      if (document.exitFullscreen) {
        document.exitFullscreen().catch(() => { });
      }
    }
  };

  useEffect(() => {
    if (typeof window === "undefined" || !("serviceWorker" in navigator)) return;
    void navigator.serviceWorker.register("/sw.js", { scope: "/", updateViaCache: "none" });
  }, []);

  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);

  useEffect(() => {
    if (!isRunning) return;
    const id = setInterval(() => tick(), 250);
    return () => clearInterval(id);
  }, [isRunning, tick]);

  useEffect(() => {
    const maybePauseFocusSession = () => {
      const state = usePomodoroStore.getState();
      if (!state.settings.pauseOnBlurDuringFocus) return;
      if (!state.isRunning || state.mode !== "focus") return;
      pausedByBlurRef.current = true;
      state.pause();
    };

    const maybeResumeFocusSession = () => {
      if (!pausedByBlurRef.current) return;

      const state = usePomodoroStore.getState();
      if (!state.settings.pauseOnBlurDuringFocus) {
        pausedByBlurRef.current = false;
        return;
      }

      if (state.isRunning || state.mode !== "focus") {
        pausedByBlurRef.current = false;
        return;
      }

      pausedByBlurRef.current = false;
      state.start();
    };

    const onVisibilityChange = () => {
      if (document.hidden) {
        maybePauseFocusSession();
      } else {
        maybeResumeFocusSession();
      }
    };

    const onWindowBlur = () => {
      maybePauseFocusSession();
    };

    const onWindowFocus = () => {
      maybeResumeFocusSession();
    };

    document.addEventListener("visibilitychange", onVisibilityChange);
    window.addEventListener("blur", onWindowBlur);
    window.addEventListener("focus", onWindowFocus);

    return () => {
      document.removeEventListener("visibilitychange", onVisibilityChange);
      window.removeEventListener("blur", onWindowBlur);
      window.removeEventListener("focus", onWindowFocus);
    };
  }, []);

  useEffect(() => {
    if (completionCount > prevCount.current && settings.soundEnabled) beep();
    if (completionCount > prevCount.current && notifPermission === "granted" && "Notification" in window) {
      const isFocus = mode === "focus";
      const emoji = isFocus ? "🎯" : mode === "shortBreak" ? "☕" : "🌿";
      const title = `${emoji} ${dict.brandTag} – ${dict.modes[mode]} ${dict.notifBody.completed}`;
      const body = isFocus ? dict.notifBody.breakTime : dict.notifBody.focusTime;
      void new window.Notification(title, {
        body,
        icon: "/icon-192.png",
        badge: "/favicon.png",
        tag: "meliksah-focus-session",
        renotify: true,
      } as NotificationOptions);
    }
    prevCount.current = completionCount;
  }, [completionCount, mode, notifPermission, settings.soundEnabled, dict]);

  const activeDurationMs = useMemo(() => {
    if (mode === "focus") return settings.focusMinutes * 60_000;
    if (mode === "shortBreak") return settings.shortBreakMinutes * 60_000;
    return settings.longBreakMinutes * 60_000;
  }, [mode, settings]);

  const displayRemainingMs = mounted ? remainingMs : 25 * 60_000;
  const displayMode: PomodoroMode = mounted ? mode : "focus";
  const displayTodayCompleted = mounted ? stats.todayCompleted : 0;
  const progress = mounted
    ? Math.max(0, Math.min(1, 1 - remainingMs / Math.max(activeDurationMs, 1)))
    : 0;
  const radius = 170;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - progress);

  const addTodo = () => {
    const text = newTodo.trim();
    if (!text) return;
    writeTodos((c) => [{ id: crypto.randomUUID(), text, done: false }, ...c]);
    setNewTodo("");
  };

  const pendingCount = mounted ? todos.filter((t) => !t.done).length : 0;

  const { filteredHistory, totalFilteredMinutes } = useMemo(() => {
    const history = stats.history || [];
    const now = new Date();
    
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    
    const dow = now.getDay();
    const diff = now.getDate() - dow + (dow === 0 ? -6 : 1);
    const weekStart = new Date(now.getFullYear(), now.getMonth(), diff).getTime();
    
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1).getTime();

    const filtered = history.filter(h => {
      if (historyFilter === "all") return true;
      if (historyFilter === "today") return h.completedAt >= todayStart;
      if (historyFilter === "week") return h.completedAt >= weekStart;
      if (historyFilter === "month") return h.completedAt >= monthStart;
      return true;
    }).sort((a, b) => b.completedAt - a.completedAt);

    const totalMinutes = filtered.reduce((acc, h) => acc + h.durationMinutes, 0);

    return { filteredHistory: filtered, totalFilteredMinutes: totalMinutes };
  }, [stats.history, historyFilter]);

  return (
    <div className="ff-shell">
      {/* ── Topbar ── */}
      <header className="ff-topbar">
        <div className="ff-brand">
          <Image
            src="/logo.png"
            alt="Melikşah"
            width={2161}
            height={539}
            priority
            className="ff-brand-logo"
            draggable={false}
          />
          <span className="ff-brand-title">{dict.brandTag}</span>
        </div>

        <div className="ff-topbar-right">
          {/* Language Switcher */}
          <div ref={langSwitcherRef} className="ff-lang-switcher">
            <button
              type="button"
              className="ff-icon-btn ff-lang-btn"
              onClick={() => setLangDropdownOpen((open) => !open)}
              aria-label="Change Language"
              aria-expanded={langDropdownOpen}
              aria-haspopup="menu"
              title={dict.languageName}
            >
              {locale}
            </button>
            {langDropdownOpen && (
              <div className="ff-lang-dropdown" role="menu">
                {locales.map((l) => (
                  <button
                    key={l}
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setLangDropdownOpen(false);
                      writeCookie("NEXT_LOCALE", l, 365);
                      window.location.href = l === "en" ? "/" : `/${l}`;
                    }}
                    className={`ff-lang-option ${l === locale ? "ff-lang-option--active" : ""}`}
                  >
                    {l}
                  </button>
                ))}
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={toggleFullscreen}
            className="ff-icon-btn ff-fs-btn"
            aria-label={isFullscreen ? dict.aria.exitFullscreen : dict.aria.enterFullscreen}
          >
            {isFullscreen ? <MinimizeIcon /> : <MaximizeIcon />}
          </button>

          <button
            type="button"
            onClick={() => {
              if (theme === "system") updateStoredTheme("dark");
              else if (theme === "dark") updateStoredTheme("light");
              else updateStoredTheme("system");
            }}
            className="ff-icon-btn"
            aria-label={dict.aria.toggleTheme}
            title={theme === "system" ? "System Theme" : theme === "dark" ? "Dark Mode" : "Light Mode"}
          >
            {theme === "system" ? <SunMoonCycleIcon /> : resolvedTheme === "dark" ? <MoonIcon /> : <SunIcon />}
          </button>

          {/* Tasks side panel trigger */}
          <button
            type="button"
            onClick={() => setTasksOpen((p) => !p)}
            className={`ff-icon-btn ff-tasks-btn ${tasksOpen ? "ff-tasks-btn--open" : ""}`}
            aria-label={dict.aria.toggleTasks}
            aria-expanded={tasksOpen}
          >
            <ListIcon />
            {pendingCount > 0 && (
              <span className="ff-tasks-badge">{pendingCount}</span>
            )}
          </button>
        </div>
      </header>

      {/* ── Main content ── */}
      <main className="ff-main">
        <AnimatePresence mode="wait">

          {/* ── TIMER TAB ── */}
          {activeTab === "timer" && (
            <motion.div
              key="timer"
              className="ff-timer-view"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
            >
              {/* Mode pills */}
              <div className="ff-mode-pills">
                {(["focus", "shortBreak", "longBreak"] as PomodoroMode[]).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setMode(m)}
                    className={`ff-mode-pill ${displayMode === m ? "ff-mode-pill--active" : ""}`}
                  >
                    <span className="ff-mode-pill-icon">{modeIconMap[m]}</span>
                    {dict.modes[m]}
                  </button>
                ))}
              </div>

              {/* Ring */}
              <div className="ff-ring-wrapper">
                <svg
                  className="ff-ring-svg"
                  viewBox="0 0 380 380"
                  aria-hidden="true"
                >
                  <circle cx="190" cy="190" r={radius} stroke="var(--ring-track)" strokeWidth="12" fill="none" />
                  <circle
                    cx="190"
                    cy="190"
                    r={radius}
                    stroke="var(--ring-color)"
                    strokeWidth="12"
                    strokeLinecap="round"
                    fill="none"
                    strokeDasharray={circumference}
                    strokeDashoffset={dashOffset}
                    className="ff-ring-arc"
                    style={{ filter: "drop-shadow(0 0 14px var(--ring-color))" }}
                  />
                </svg>

                <div className="ff-ring-inner">
                  <p className="ff-ring-label">
                    <span className="ff-ring-label-icon">{modeIconMap[displayMode]}</span>
                    {dict.modes[displayMode]}
                  </p>
                  <p className="ff-ring-time">{formatClock(displayRemainingMs)}</p>
                  <p className="ff-ring-pct">{Math.round(progress * 100)}%</p>
                </div>
              </div>

              {/* Controls */}
              <div className="ff-controls">
                <button type="button" aria-label={dict.aria.reset} onClick={resetCurrent} className="ff-ctrl ff-ctrl--sec">
                  <ResetIcon />
                </button>
                <button
                  type="button"
                  aria-label={isRunning ? dict.aria.pause : dict.aria.start}
                  onClick={isRunning ? pause : start}
                  className="ff-ctrl ff-ctrl--primary"
                >
                  {isRunning ? <PauseIcon /> : <PlayIcon />}
                </button>
                <button type="button" aria-label={dict.aria.skip} onClick={completeNow} className="ff-ctrl ff-ctrl--sec">
                  <SkipIcon />
                </button>
              </div>

              {/* Session dots */}
              <div className="ff-sessions">
                {Array.from({ length: 4 }).map((_, i) => (
                  <span
                    key={i}
                    className={`ff-session-dot ${i < (displayTodayCompleted % 4) ? "ff-session-dot--on" : ""}`}
                  />
                ))}
                <span className="ff-session-label">{dict.ring.session} {Math.floor(displayTodayCompleted / 4) + 1}</span>
              </div>
            </motion.div>
          )}

          {/* ── STATS TAB ── */}
          {activeTab === "stats" && (
            <motion.div
              key="stats"
              className="ff-page ff-page--stats"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.2 }}
            >
              <h2 className="ff-page-title">{dict.stats.title}</h2>
              <div className="ff-stat-grid">
                <div className="ff-stat-card ff-stat-card--accent">
                  <p className="ff-stat-label">{dict.stats.today}</p>
                  <p className="ff-stat-value">{stats.todayCompleted}</p>
                  <p className="ff-stat-unit">{dict.stats.sessions}</p>
                </div>
                <div className="ff-stat-card">
                  <p className="ff-stat-label">{dict.stats.total}</p>
                  <p className="ff-stat-value">{stats.totalCompleted}</p>
                  <p className="ff-stat-unit">{dict.stats.allTime}</p>
                </div>
                <div className="ff-stat-card ff-stat-card--fire">
                  <p className="ff-stat-label">{dict.stats.streak}</p>
                  <p className="ff-stat-value">{stats.streak}</p>
                  <p className="ff-stat-unit">{dict.stats.days}</p>
                </div>
              </div>
              <div className="ff-focus-total">
                <span className="ff-focus-total-icon"><ClockIcon /></span>
                <div>
                  <p className="ff-focus-total-label">{dict.stats.totalFocusTime}</p>
                  <p className="ff-focus-total-val">
                    {Math.floor(totalFilteredMinutes / 60)}{dict.stats.hours}{" "}
                    {totalFilteredMinutes % 60}{dict.stats.minutes}
                  </p>
                </div>
              </div>

              <div className="ff-history-sec">
                <div className="ff-history-header">
                  <h3>{dict.stats.historyTitle}</h3>
                  <div className="ff-history-filters">
                    {(["today", "week", "month", "all"] as HistoryFilter[]).map((f) => (
                      <button
                        key={f}
                        type="button"
                        onClick={() => setHistoryFilter(f)}
                        className={`ff-history-filter-btn ${historyFilter === f ? "ff-history-filter-btn--active" : ""}`}
                      >
                        {f === "today" ? dict.stats.filterToday : f === "week" ? dict.stats.filterWeek : f === "month" ? dict.stats.filterMonth : dict.stats.filterAll}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="ff-history-list">
                  {filteredHistory.length === 0 ? (
                    <p className="ff-history-empty">{dict.stats.noHistory}</p>
                  ) : (
                    filteredHistory.map((h) => {
                      const d = new Date(h.completedAt);
                      const day = d.getDate().toString().padStart(2, "0");
                      const month = (d.getMonth() + 1).toString().padStart(2, "0");
                      const year = d.getFullYear();
                      const time = d.toLocaleTimeString(locale, { hour: "2-digit", minute: "2-digit" });
                      return (
                        <div key={h.id} className="ff-history-item">
                          <span className="ff-history-date">{day}.{month}.{year} {time}</span>
                          <span className="ff-history-dur">{h.durationMinutes} {dict.stats.minutes}</span>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>

              {/* ── Reset Stats ── */}
              <div className="ff-reset-stats-section">
                {resetConfirm === "idle" ? (
                  <button
                    type="button"
                    className="ff-reset-stats-btn"
                    onClick={() => setResetConfirm("confirm")}
                  >
                    <TrashIcon />
                    {dict.stats.resetStats}
                  </button>
                ) : (
                  <div className="ff-reset-confirm">
                    <p className="ff-reset-confirm-msg">{dict.stats.resetStatsConfirm}</p>
                    <div className="ff-reset-confirm-actions">
                      <button
                        type="button"
                        className="ff-reset-confirm-cancel"
                        onClick={() => setResetConfirm("idle")}
                      >
                        {dict.stats.resetStatsCancelBtn}
                      </button>
                      <button
                        type="button"
                        className="ff-reset-confirm-ok"
                        onClick={() => { resetStats(); setResetConfirm("idle"); }}
                      >
                        {dict.stats.resetStatsConfirmBtn}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </motion.div>
          )}

          {/* ── SETTINGS TAB ── */}
          {activeTab === "settings" && (
            <motion.div
              key="settings"
              className="ff-page ff-settings-page"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.2 }}
            >
              <h2 className="ff-page-title">{dict.settings.title}</h2>

              <div className="ff-section">
                <p className="ff-section-title">{dict.settings.durations}</p>
                <div className="ff-dur-grid">
                  <DurationControl
                    icon={<TargetIcon />}
                    label={dict.modes.focus}
                    value={settings.focusMinutes}
                    unit={dict.stats.minutes}
                    variant="focus"
                    onChange={(v) => updateSettings({ focusMinutes: v })}
                  />
                  <DurationControl
                    icon={<CoffeeIcon />}
                    label={dict.modes.shortBreak}
                    value={settings.shortBreakMinutes}
                    unit={dict.stats.minutes}
                    variant="shortBreak"
                    onChange={(v) => updateSettings({ shortBreakMinutes: v })}
                  />
                  <DurationControl
                    icon={<SofaIcon />}
                    label={dict.modes.longBreak}
                    value={settings.longBreakMinutes}
                    unit={dict.stats.minutes}
                    variant="longBreak"
                    onChange={(v) => updateSettings({ longBreakMinutes: v })}
                  />
                </div>
              </div>

              <div className="ff-section">
                <p className="ff-section-title">{dict.settings.behaviour}</p>
                <div className="ff-toggles">
                  <Toggle
                    icon={<RepeatIcon />}
                    label={dict.settings.autoSwitch}
                    desc={dict.settings.autoSwitchDesc}
                    checked={settings.autoSwitch}
                    onChange={(v) => updateSettings({ autoSwitch: v })}
                  />
                  <Toggle
                    icon={<BoltIcon />}
                    label={dict.settings.autoStart}
                    desc={dict.settings.autoStartDesc}
                    checked={settings.autoStartNext}
                    onChange={(v) => updateSettings({ autoStartNext: v })}
                  />
                  <Toggle
                    icon={<VolumeIcon />}
                    label={dict.settings.soundAlerts}
                    desc={dict.settings.soundAlertsDesc}
                    checked={settings.soundEnabled}
                    onChange={(v) => updateSettings({ soundEnabled: v })}
                  />
                  <Toggle
                    icon={<FocusShieldIcon />}
                    label={dict.settings.pauseOnBlurDuringFocus}
                    desc={dict.settings.pauseOnBlurDuringFocusDesc}
                    checked={settings.pauseOnBlurDuringFocus ?? false}
                    onChange={(v) => updateSettings({ pauseOnBlurDuringFocus: v })}
                  />
                </div>
              </div>

              <div className="ff-section">
                <p className="ff-section-title">{dict.settings.notifications}</p>
                <button
                  type="button"
                  onClick={async () => {
                    if (!("Notification" in window)) {
                      notifListeners.forEach((l) => l());
                      return;
                    }
                    await window.Notification.requestPermission();
                    notifListeners.forEach((l) => l());
                  }}
                  className={`ff-notif-btn ${
                    notifPermission === "granted"
                      ? "ff-notif-btn--on"
                      : notifPermission === "denied"
                        ? "ff-notif-btn--denied"
                        : ""
                  }`}
                >
                  <div className="ff-notif-left">
                    <span className="ff-toggle-icon">
                      <BellIcon />
                    </span>
                    <span className="ff-notif-text">
                      {notifPermission === "granted"
                        ? dict.settings.notifEnabled
                        : notifPermission === "denied"
                          ? dict.settings.notifBlocked
                          : dict.settings.notifEnableBtn}
                    </span>
                  </div>
                  <span
                    className={`ff-notif-dot ${
                      notifPermission === "granted"
                        ? "ff-notif-dot--on"
                        : notifPermission === "denied"
                          ? "ff-notif-dot--denied"
                          : ""
                    }`}
                  />
                </button>
              </div>

              <div className="ff-app-info">
                <div className="ff-app-info-head">
                  <Image
                    src="/logo.png"
                    alt="Melikşah"
                    width={2161}
                    height={539}
                    className="ff-app-info-logo"
                    draggable={false}
                  />
                </div>
                <p className="ff-app-info-tag">{dict.brandTag}</p>
                <p className="ff-app-info-version">{dict.appInfo.version} {APP_VERSION}</p>
                <p className="ff-app-info-text">{dict.appInfo.creator}: {AUTHOR_NAME}</p>
                <div className="ff-app-info-actions">
                  <a
                    href={AUTHOR_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="ff-app-info-pill"
                  >
                    <GlobeMiniIcon />
                    {dict.appInfo.website}
                  </a>
                  <a
                    href={`mailto:${AUTHOR_EMAIL}`}
                    className="ff-app-info-pill"
                  >
                    <MailMiniIcon />
                    {dict.appInfo.contact}
                  </a>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* ── Bottom nav ── */}
      <nav className="ff-bottomnav">
        {([
          { tab: "timer" as AppTab, icon: <TimerIcon />, label: dict.nav.timer },
          { tab: "stats" as AppTab, icon: <ChartIcon />, label: dict.nav.stats },
          { tab: "settings" as AppTab, icon: <GearIcon />, label: dict.nav.settings },
        ]).map(({ tab, icon, label }) => (
          <button
            key={tab}
            type="button"
            onClick={() => setActiveTab(tab)}
            className={`ff-nav-btn ${activeTab === tab ? "ff-nav-btn--active" : ""}`}
          >
            <span className="ff-nav-icon">{icon}</span>
            <span className="ff-nav-label">{label}</span>
            {activeTab === tab && <span className="ff-nav-indicator" />}
          </button>
        ))}
      </nav>

      {/* ── Tasks Side Drawer (fixed, right edge) ── */}
      <AnimatePresence>
        {tasksOpen && (
          <>
            {/* Backdrop – closes panel on click, does NOT shift layout */}
            <motion.div
              className="ff-drawer-backdrop"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              onClick={() => setTasksOpen(false)}
            />

            <motion.aside
              className="ff-drawer"
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ type: "spring", stiffness: 320, damping: 32 }}
              aria-label={dict.tasks.todayTitle}
            >
              {/* Drawer header */}
              <div className="ff-drawer-header">
                <div className="ff-drawer-title-row">
                  <span className="ff-drawer-title">{dict.tasks.todayTitle}</span>
                  <span className="ff-tasks-count">{todos.filter((t) => t.done).length}/{todos.length}</span>
                </div>
                <button
                  type="button"
                  className="ff-drawer-close"
                  onClick={() => setTasksOpen(false)}
                  aria-label={dict.aria.closeTasks}
                >
                  <XIcon />
                </button>
              </div>

              {/* Progress bar */}
              {todos.length > 0 && (
                <div className="ff-tasks-bar">
                  <div
                    className="ff-tasks-bar-fill"
                    style={{ width: `${(todos.filter((t) => t.done).length / todos.length) * 100}%` }}
                  />
                </div>
              )}

              {/* Input */}
              <div className="ff-tasks-input-row">
                <input
                  type="text"
                  value={newTodo}
                  onChange={(e) => setNewTodo(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && addTodo()}
                  placeholder={dict.tasks.inputPlaceholder}
                  className="ff-tasks-input"
                />
                <button type="button" onClick={addTodo} className="ff-tasks-add">
                  <PlusIcon />
                </button>
              </div>

              {/* List */}
              <ul className="ff-tasks-list">
                {todos.length === 0 ? (
                  <li className="ff-tasks-empty">{dict.tasks.emptyList}</li>
                ) : (
                  todos.map((item) => (
                    <li key={item.id} className={`ff-task-item ${item.done ? "ff-task-item--done" : ""}`}>
                      <button type="button" onClick={() =>
                        writeTodos((c) => c.map((t) => t.id === item.id ? { ...t, done: !t.done } : t))
                      } className="ff-task-check">
                        {item.done ? <CheckedIcon /> : <UncheckedIcon />}
                      </button>
                      <span className="ff-task-text">{item.text}</span>
                      <button type="button" onClick={() =>
                        writeTodos((c) => c.filter((t) => t.id !== item.id))
                      } className="ff-task-del">
                        <XIcon />
                      </button>
                    </li>
                  ))
                )}
              </ul>
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      <LanguageSuggester currentLocale={locale} />
    </div>
  );
}

/* ── Sub-components ── */

function Toggle({
  icon, label, desc, checked, onChange,
}: { icon?: React.ReactNode; label: string; desc?: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <button
      type="button"
      className={`ff-toggle-row ${checked ? "ff-toggle-row--on" : ""}`}
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
    >
      <span className="ff-toggle-left">
        {icon && <span className="ff-toggle-icon">{icon}</span>}
        <span className="ff-toggle-copy">
          <span className="ff-toggle-label">{label}</span>
          {desc && <span className="ff-toggle-desc">{desc}</span>}
        </span>
      </span>
      <span className={`ff-toggle-switch ${checked ? "ff-toggle-switch--on" : ""}`} aria-hidden="true">
        <span className="ff-toggle-thumb" />
      </span>
    </button>
  );
}

function DurationControl({
  icon, label, value, unit, variant, onChange,
}: {
  icon: React.ReactNode;
  label: string;
  value: number;
  unit: string;
  variant: PomodoroMode;
  onChange: (v: number) => void;
}) {
  const [localValue, setLocalValue] = useState<string>(value.toString());
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    setLocalValue(value.toString());
  }, [value]);

  const handleBlur = () => {
    let num = parseInt(localValue, 10);
    if (isNaN(num) || num < 1) num = 1;
    if (num > 120) num = 120;
    setLocalValue(num.toString());
    onChange(num);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      e.currentTarget.blur();
    }
  };

  return (
    <div className={`ff-dur ff-dur--${variant}`}>
      <div className="ff-dur-head">
        <span className="ff-dur-icon">{icon}</span>
        <span className="ff-dur-label">{label}</span>
      </div>
      <div className="ff-dur-row">
        <button
          type="button"
          className="ff-dur-step"
          disabled={value <= 1}
          onClick={() => onChange(Math.max(1, value - 1))}
          aria-label={`${label} −`}
        >
          <MinusMiniIcon />
        </button>
        <div
          className="ff-dur-val"
          onClick={() => inputRef.current?.focus()}
        >
          <input
            ref={inputRef}
            type="number"
            className="ff-dur-input"
            style={{ width: `${Math.max(1, localValue.length)}ch` }}
            value={localValue}
            onChange={(e) => setLocalValue(e.target.value)}
            onBlur={handleBlur}
            onKeyDown={handleKeyDown}
            min="1"
            max="120"
            aria-label={label}
          />
          <small>{unit}</small>
        </div>
        <button
          type="button"
          className="ff-dur-step"
          disabled={value >= 120}
          onClick={() => onChange(Math.min(120, value + 1))}
          aria-label={`${label} +`}
        >
          <PlusMiniIcon />
        </button>
      </div>
    </div>
  );
}

/* ── Icons (monochrome – currentColor only) ── */
function PlayIcon() {
  return <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor"><polygon points="5 3 19 12 5 21 5 3"></polygon></svg>;
}
function PauseIcon() {
  return <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="4" width="4" height="16"></rect><rect x="14" y="4" width="4" height="16"></rect></svg>;
}
function ResetIcon() {
  return <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" /><path d="M3 3v5h5" /></svg>;
}
function SkipIcon() {
  return <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor"><polygon points="5 4 15 12 5 20 5 4" /><rect x="17" y="4" width="4" height="16" /></svg>;
}
function SunIcon() {
  return <svg width="18" height="18" viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="5" stroke="currentColor" strokeWidth="2" /><path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>;
}
function MoonIcon() {
  return <svg width="18" height="18" viewBox="0 0 24 24" fill="none"><path d="M21 12.79A9 9 0 1111.21 3a7 7 0 009.79 9.79z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>;
}
function SunMoonCycleIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
      {/* Sun (top-left) */}
      <circle cx="7" cy="7" r="2.6" />
      <line x1="7" y1="2" x2="7" y2="3.4" />
      <line x1="7" y1="10.6" x2="7" y2="12" />
      <line x1="2" y1="7" x2="3.4" y2="7" />
      <line x1="10.6" y1="7" x2="12" y2="7" />
      <line x1="3.81" y1="3.81" x2="4.81" y2="4.81" />
      <line x1="9.19" y1="9.19" x2="10.19" y2="10.19" />
      <line x1="10.19" y1="3.81" x2="9.19" y2="4.81" />
      <line x1="4.81" y1="9.19" x2="3.81" y2="10.19" />
      {/* Arrow from sun toward moon (top-right arc) */}
      <path d="M13.5 3.5 A9.5 9.5 0 0 1 20.5 10.5" />
      <polyline points="19.2,8.5 20.5,10.5 18.5,11.5" />
      {/* Moon (bottom-right) */}
      <path d="M20 17a4.5 4.5 0 0 1-5.5-5.5 3.5 3.5 0 1 0 5.5 5.5z" fill="currentColor" stroke="none" />
      <path d="M20 17a4.5 4.5 0 0 1-5.5-5.5 3.5 3.5 0 1 0 5.5 5.5z" fill="none" stroke="currentColor" />
      {/* Arrow from moon toward sun (bottom-left arc) */}
      <path d="M10.5 20.5 A9.5 9.5 0 0 1 3.5 13.5" />
      <polyline points="5.5,14.8 3.5,13.5 4.5,11.5" />
    </svg>
  );
}
function MaximizeIcon() {
  return <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M8 3H5a2 2 0 0 0-2 2v3m18 0V5a2 2 0 0 0-2-2h-3m0 18h3a2 2 0 0 0 2-2v-3M3 16v3a2 2 0 0 0 2 2h3" /></svg>;
}
function MinimizeIcon() {
  return <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M8 3v3a2 2 0 0 1-2 2H3m18 0h-3a2 2 0 0 1-2-2V3m0 18v-3a2 2 0 0 1 2-2h3M3 16h3a2 2 0 0 1 2 2v3" /></svg>;
}
function ListIcon() {
  return <svg width="18" height="18" viewBox="0 0 24 24" fill="none"><path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>;
}
function PlusIcon() {
  return <svg width="18" height="18" viewBox="0 0 24 24" fill="none"><path d="M12 5v14M5 12h14" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" /></svg>;
}
function XIcon() {
  return <svg width="14" height="14" viewBox="0 0 24 24" fill="none"><path d="M18 6L6 18M6 6l12 12" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>;
}
function CheckedIcon() {
  return <svg width="18" height="18" viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="10" fill="currentColor" opacity="0.9" /><path d="M8 12l3 3 5-5" stroke="var(--bg)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>;
}
function UncheckedIcon() {
  return <svg width="18" height="18" viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="2" fill="none" /></svg>;
}
function TimerIcon() {
  return <svg width="22" height="22" viewBox="0 0 24 24" fill="none"><circle cx="12" cy="13" r="8" stroke="currentColor" strokeWidth="2" /><path d="M12 9v4l2.5 2.5M9 3h6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>;
}
function ChartIcon() {
  return <svg width="22" height="22" viewBox="0 0 24 24" fill="none"><path d="M18 20V10M12 20V4M6 20v-6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>;
}
function GearIcon() {
  return <svg width="22" height="22" viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="3" stroke="currentColor" strokeWidth="2" /><path d="M12 2v3M12 19v3M4.22 4.22l2.12 2.12M17.66 17.66l2.12 2.12M2 12h3M19 12h3M4.22 19.78l2.12-2.12M17.66 6.34l2.12-2.12" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>;
}
function BellIcon() {
  return <svg width="16" height="16" viewBox="0 0 24 24" fill="none"><path d="M18 8A6 6 0 006 8c0 7-3 9-3 9h18s-3-2-3-9M13.73 21a2 2 0 01-3.46 0" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>;
}
function ClockIcon() {
  return <svg width="28" height="28" viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="2" /><path d="M12 7v5l3 3" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>;
}
function TargetIcon() {
  return <svg width="14" height="14" viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="2" /><circle cx="12" cy="12" r="5" stroke="currentColor" strokeWidth="2" /><circle cx="12" cy="12" r="1.5" fill="currentColor" /></svg>;
}
function CoffeeIcon() {
  return <svg width="14" height="14" viewBox="0 0 24 24" fill="none"><path d="M18 8h1a4 4 0 010 8h-1" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /><path d="M2 8h16v9a4 4 0 01-4 4H6a4 4 0 01-4-4V8z" stroke="currentColor" strokeWidth="2" /><path d="M6 1v3M10 1v3M14 1v3" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>;
}
function SofaIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      {/* Sofa base */}
      <path d="M3 11V8a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v3" />
      {/* Left armrest */}
      <path d="M3 11a2 2 0 0 0-2 2v3h6v-3a2 2 0 0 0-2-2z" />
      {/* Right armrest */}
      <path d="M21 11a2 2 0 0 1 2 2v3h-6v-3a2 2 0 0 1 2-2z" />
      {/* Seat */}
      <path d="M7 16h10" />
      {/* Legs */}
      <line x1="5" y1="19" x2="5" y2="16" />
      <line x1="19" y1="19" x2="19" y2="16" />
    </svg>
  );
}
function TrashIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="3 6 5 6 21 6" />
      <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
      <path d="M10 11v6M14 11v6" />
      <path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2" />
    </svg>
  );
}
function RepeatIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="17 1 21 5 17 9" />
      <path d="M3 11V9a4 4 0 0 1 4-4h14" />
      <polyline points="7 23 3 19 7 15" />
      <path d="M21 13v2a4 4 0 0 1-4 4H3" />
    </svg>
  );
}
function BoltIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />
    </svg>
  );
}
function VolumeIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
      <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
      <path d="M19.07 4.93a10 10 0 0 1 0 14.14" />
    </svg>
  );
}
function FocusShieldIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="3" y="4" width="18" height="16" rx="2" />
      <line x1="3" y1="9" x2="21" y2="9" />
      <line x1="10" y1="13" x2="10" y2="16" />
      <line x1="14" y1="13" x2="14" y2="16" />
    </svg>
  );
}
function GlobeMiniIcon() {
  return (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="10" />
      <line x1="2" y1="12" x2="22" y2="12" />
      <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
    </svg>
  );
}
function MailMiniIcon() {
  return (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="2" y="4" width="20" height="16" rx="2" />
      <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
    </svg>
  );
}
function MinusMiniIcon() {
  return (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round">
      <line x1="5" y1="12" x2="19" y2="12" />
    </svg>
  );
}
function PlusMiniIcon() {
  return (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round">
      <line x1="12" y1="5" x2="12" y2="19" />
      <line x1="5" y1="12" x2="19" y2="12" />
    </svg>
  );
}
