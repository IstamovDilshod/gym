import { html, Fragment, useCallback, useEffect, useMemo, useRef, useState } from "./html.js";
import { api, ApiError, tg } from "./api.js";
import { useAsync } from "./hooks.js";
import { makeT } from "./i18n.js";
import { dayKey, stored } from "./format.js";
import { Sidebar, BottomNav } from "./components/Sidebar.js";
import { TopBar } from "./components/TopBar.js";
import { RightPanel } from "./components/RightPanel.js";
import { Toast } from "./components/Toast.js";
import { Notice } from "./components/Card.js";
import { WorkoutModal } from "./components/WorkoutModal.js";
import { Dashboard } from "./views/Dashboard.js";
import { Analytics } from "./views/Analytics.js";
import { History } from "./views/History.js";
import { Timer } from "./views/Timer.js";
import { Records } from "./views/Records.js";
import { Settings } from "./views/Settings.js";

const VIEWS = { dashboard: Dashboard, analytics: Analytics, history: History, timer: Timer, records: Records, settings: Settings };

export function App() {
  const [boot, setBoot] = useState({ status: "loading" });
  const [lang, setLang] = useState("en");
  const [unit, setUnit] = useState("kg");
  const [exercises, setExercises] = useState([]);
  const [active, setActive] = useState(null);
  const [theme, setThemeState] = useState(stored.get("theme", "dark"));
  const [goal, setGoalState] = useState(Number(stored.get("goal", 4)) || 4);
  const [view, setView] = useState("dashboard");
  const [query, setQuery] = useState("");
  const [version, setVersion] = useState(0);
  const [message, setMessage] = useState("");
  const [modal, setModal] = useState(false);
  const toastTimer = useRef(0);

  // Birinchi yuklash
  useEffect(() => {
    if (tg) { try { tg.ready(); tg.expand(); } catch { /* e'tiborsiz */ } }
    api.bootstrap()
      .then((data) => {
        setLang(data.user.language);
        setUnit(data.user.unit);
        setExercises(data.exercises);
        setActive(data.active);
        setBoot({ status: "ready" });
      })
      .catch((error) => setBoot({ status: "error", auth: error instanceof ApiError && error.status === 401 }));
  }, []);

  // Tema va til hujjatga qo'llanadi
  useEffect(() => { document.documentElement.classList.toggle("dark", theme === "dark"); }, [theme]);
  useEffect(() => { document.documentElement.lang = lang; }, [lang]);

  const t = useMemo(() => makeT(lang), [lang]);
  const bump = useCallback(() => setVersion((v) => v + 1), []);
  const toast = useCallback((text) => {
    setMessage(text);
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setMessage(""), 2600);
  }, []);
  const setTheme = (value) => { stored.set("theme", value); setThemeState(value); };
  const setGoal = (value) => { stored.set("goal", value); setGoalState(value); };

  const saveSettings = async (patch) => {
    try {
      const { user } = await api.saveSettings(patch);
      setLang(user.language);
      setUnit(user.unit);
      // Mashq nomlari tilga bog'liq, birliklar esa raqamlarga: hammasini qayta yuklaymiz.
      const data = await api.bootstrap();
      setExercises(data.exercises);
      setActive(data.active);
      bump();
    } catch {
      toast(t("error"));
    }
  };

  const overview = useAsync(() => (boot.status === "ready" ? api.overview() : Promise.resolve(null)), [boot.status, version]);
  const history = useAsync(() => (boot.status === "ready" ? api.history() : Promise.resolve(null)), [boot.status, version]);

  if (boot.status === "loading") return html`<${Notice}>Loading…<//>`;
  if (boot.status === "error") {
    return html`<${Notice} tone="error">${makeT(lang)(boot.auth ? "error_auth" : "error")}<//>`;
  }

  const user = tg && tg.initDataUnsafe && tg.initDataUnsafe.user;
  const ctx = {
    t, lang, unit, theme, setTheme, goal, setGoal, view, setView, query, setQuery, version, bump, toast, saveSettings,
    exercises, setExercises, active, setActive,
    name: user ? user.first_name : "",
    todayIso: dayKey(new Date()),
    openWorkout: () => setModal(true),
    closeWorkout: () => setModal(false),
    removeSet: (id) => setActive((a) => (a ? { ...a, sets: a.sets.filter((s) => s.id !== id) } : a)),
  };

  const View = VIEWS[view];
  return html`<${Fragment}>
    <div className="mx-auto grid max-w-[1280px] gap-4 p-3 pb-24 desk:grid-cols-[52px_minmax(0,1fr)_266px] desk:p-5 desk:pb-5">
      <${Sidebar} view=${view} setView=${setView} t=${t} />
      <main className="flex min-w-0 flex-col gap-4">
        <${TopBar} ctx=${ctx} />
        <${View} ctx=${ctx} overview=${overview.data} error=${overview.error} />
      </main>
      <div className=${view === "dashboard" ? "" : "hidden desk:block"}>
        <${RightPanel} ctx=${ctx} overview=${overview.data} history=${history.data ? history.data.workouts : []} />
      </div>
    </div>
    <${BottomNav} view=${view} setView=${setView} t=${t} />
    ${modal && html`<${WorkoutModal} ctx=${ctx} />`}
    <${Toast} message=${message} />
  <//>`;
}