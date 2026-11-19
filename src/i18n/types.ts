export const locales = ["en", "tr", "es", "pt", "de"] as const;
export type Locale = (typeof locales)[number];

export function isLocale(value: string): value is Locale {
  return (locales as readonly string[]).includes(value);
}

export type Dictionary = {
  brandTag: string;
  modes: {
    focus: string;
    shortBreak: string;
    longBreak: string;
  };
  aria: {
    enterFullscreen: string;
    exitFullscreen: string;
    toggleTheme: string;
    toggleTasks: string;
    reset: string;
    start: string;
    pause: string;
    skip: string;
    closeTasks: string;
  };
  ring: {
    session: string;
  };
  stats: {
    title: string;
    today: string;
    sessions: string;
    total: string;
    allTime: string;
    streak: string;
    days: string;
    totalFocusTime: string;
    hours: string;
    minutes: string;
    historyTitle: string;
    filterAll: string;
    filterToday: string;
    filterWeek: string;
    filterMonth: string;
    noHistory: string;
    resetStats: string;
    resetStatsConfirm: string;
    resetStatsConfirmBtn: string;
    resetStatsCancelBtn: string;
  };
  settings: {
    title: string;
    durations: string;
    behaviour: string;
    autoSwitch: string;
    autoSwitchDesc: string;
    autoStart: string;
    autoStartDesc: string;
    soundAlerts: string;
    soundAlertsDesc: string;
    pauseOnBlurDuringFocus: string;
    pauseOnBlurDuringFocusDesc: string;
    notifications: string;
    notifEnabled: string;
    notifBlocked: string;
    notifEnableBtn: string;
  };
  nav: {
    timer: string;
    stats: string;
    settings: string;
  };
  tasks: {
    todayTitle: string;
    inputPlaceholder: string;
    emptyList: string;
  };
  notifBody: {
    completed: string;
    breakTime: string;
    focusTime: string;
  };
  languageName: string;
  langPopup: {
    message: string;
    yes: string;
    no: string;
  };
  seo: {
    title: string;
    description: string;
  };
  appInfo: {
    version: string;
    creator: string;
    website: string;
    contact: string;
  };
  cookieConsent: {
    message: string;
    accept: string;
  };
};
