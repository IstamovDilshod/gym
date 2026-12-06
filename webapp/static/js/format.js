// Sof yordamchi funksiyalar (React'ga bog'liq emas).

export const pad2 = (n) => String(n).padStart(2, "0");

/** 80.0 -> "80", 62.54 -> "62.5" */
export const fmtNum = (v) => String(Number(Number(v).toFixed(1)));

/** 14280 -> "14,280" */
export const fmtInt = (v) => Math.round(Number(v)).toLocaleString("en-US");

const LOCALES = { uz: "uz-UZ", ru: "ru-RU", en: "en-US" };
export const localeOf = (lang) => LOCALES[lang] || "en-US";

export const shortDate = (iso) => {
  const d = new Date(iso);
  return `${pad2(d.getDate())}.${pad2(d.getMonth() + 1)}`;
};
export const fullDate = (iso) => `${shortDate(iso)}.${new Date(iso).getFullYear()}`;

export const weekdayName = (iso, lang) =>
  new Intl.DateTimeFormat(localeOf(lang), { weekday: "long" }).format(new Date(iso));

export const monthTitle = (year, month, lang) =>
  new Intl.DateTimeFormat(localeOf(lang), { month: "long", year: "numeric" }).format(new Date(year, month, 1));

/** Yakshanbadan boshlab hafta kunlari qisqa nomi (kalendar sarlavhasi uchun). */
export const weekdayShort = (lang) =>
  Array.from({ length: 7 }, (_, i) =>
    new Intl.DateTimeFormat(localeOf(lang), { weekday: "short" }).format(new Date(2023, 0, 1 + i)));

/** Oyning birinchi kuni qaysi hafta kuniga to'g'ri kelishi (0 = yakshanba) va kunlar soni. */
export const monthGrid = (year, month) => ({
  first: new Date(year, month, 1).getDay(),
  days: new Date(year, month + 1, 0).getDate(),
});

/** Mahalliy sana kaliti: "2026-12-02" */
export const dayKey = (d) => `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;

/** O'tgan haftaga nisbatan foiz o'zgarishi; taqqoslash imkoni bo'lmasa null. */
export const pctChange = (current, previous) =>
  previous > 0 ? Math.round(((current - previous) / previous) * 100) : null;

export const helloKey = (hour) => (hour < 12 ? "hello_morning" : hour < 18 ? "hello_afternoon" : "hello_evening");

export const mmss = (sec) => `${pad2(Math.floor(sec / 60))}:${pad2(Math.floor(sec % 60))}`;
export const splitTime = (sec) => `${mmss(sec)}.${Math.floor((sec * 10) % 10)}`;

export const GROUPS = ["chest", "back", "shoulders", "arms", "legs", "abs"];
export const GROUP_EMOJI = { chest: "🏋️", back: "🧗", shoulders: "🤸", arms: "💪", legs: "🦵", abs: "🔥" };

/** localStorage'dan xavfsiz o'qish/yozish (private rejimda xato bermasin). */
export const stored = {
  get(key, fallback = null) {
    try { return localStorage.getItem(key) ?? fallback; } catch { return fallback; }
  },
  set(key, value) {
    try { localStorage.setItem(key, String(value)); } catch { /* e'tiborsiz */ }
  },
};

/** Epley formulasi bo'yicha taxminiy 1RM (server bilan bir xil). */
export const epley = (weight, reps) => (reps <= 1 ? weight : weight * (1 + reps / 30));