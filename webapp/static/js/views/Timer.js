import { html, useEffect, useRef, useState } from "../html.js";
import { Card } from "../components/Card.js";
import { Icon } from "../icons.js";
import { mmss, splitTime } from "../format.js";

const PRESETS = [30, 60, 90, 120, 180];

/** Dam olish taymeri (orqaga sanash) va sekundomer (aylanalar bilan). Faqat brauzerda ishlaydi, serverga bog'liq emas. */
export function Timer({ ctx }) {
  const { t, toast } = ctx;
  const [mode, setMode] = useState("rest"); // rest | stopwatch
  const [target, setTarget] = useState(90);
  const [elapsed, setElapsed] = useState(0);
  const [running, setRunning] = useState(false);
  const [laps, setLaps] = useState([]);
  const startedAt = useRef(0);
  const base = useRef(0);

  useEffect(() => {
    if (!running) return undefined;
    startedAt.current = performance.now();
    const id = setInterval(() => setElapsed(base.current + (performance.now() - startedAt.current) / 1000), 100);
    return () => clearInterval(id);
  }, [running]);

  useEffect(() => {
    if (mode === "rest" && running && elapsed >= target) {
      setRunning(false);
      base.current = 0;
      setElapsed(0);
      toast(t("timer_done"));
      try { window.Telegram?.WebApp?.HapticFeedback?.notificationOccurred("success"); } catch { /* e'tiborsiz */ }
    }
  }, [elapsed]);

  const reset = () => { setRunning(false); base.current = 0; setElapsed(0); setLaps([]); };
  const toggle = () => {
    if (running) base.current = elapsed;
    setRunning(!running);
  };
  const lap = () => {
    if (!running && elapsed === 0) { toast(t("timer_first")); return; }
    setLaps((l) => [elapsed, ...l].slice(0, 8));
  };
  const switchMode = (m) => { reset(); setMode(m); };

  const shown = mode === "rest" ? Math.max(0, target - elapsed) : elapsed;
  const ratio = mode === "rest" ? Math.min(1, elapsed / target) : (elapsed % 60) / 60;
  const r = 70, c = 2 * Math.PI * r;

  return html`
    <${Card} title=${t("timer_title")}>
      <div className="mb-4 flex justify-center gap-1.5">
        ${[["rest", "⏳"], ["stopwatch", "⏱"]].map(([m, icon]) => html`<button
          key=${m} onClick=${() => switchMode(m)}
          className=${`rounded-full px-4 py-1.5 text-[12px] ${mode === m ? "bg-brand font-semibold text-white" : "bg-g2"}`}
        >${icon} ${m === "rest" ? "Rest" : "Stopwatch"}</button>`)}
      </div>
      <div className="flex flex-col items-center gap-4">
        <div className="relative grid place-items-center" style=${{ width: 180, height: 180 }}>
          <svg width="180" height="180" viewBox="0 0 180 180" className="-rotate-90" aria-hidden="true">
            <circle cx="90" cy="90" r=${r} fill="none" stroke="rgba(255,255,255,.18)" strokeWidth="8" />
            <circle cx="90" cy="90" r=${r} fill="none" stroke="#ff7424" strokeWidth="8" strokeLinecap="round" strokeDasharray=${`${c * ratio} ${c}`} />
          </svg>
          <div className="absolute text-[30px] font-bold tabular-nums">${mode === "rest" ? mmss(shown) : splitTime(shown)}</div>
        </div>
        ${mode === "rest" && html`<div className="flex flex-wrap justify-center gap-1.5">
          ${PRESETS.map((s) => html`<button key=${s} onClick=${() => { reset(); setTarget(s); }}
            className=${`rounded-full px-3 py-1 text-[11px] ${target === s ? "bg-white/25 font-semibold" : "bg-g2"}`}>${mmss(s)}</button>`)}
        </div>`}
        <div className="flex items-center gap-3">
          <button onClick=${reset} aria-label=${t("timer_reset")} className="bg-g2 grid h-11 w-11 place-items-center rounded-full"><${Icon} name="reset" /></button>
          <button onClick=${toggle} className="flex items-center gap-2 rounded-full bg-brand px-6 py-3 text-[13px] font-semibold text-white active:scale-95">
            <${Icon} name=${running ? "pause" : "play"} size=${15} />${running ? t("timer_pause") : t("timer_start")}
          </button>
          ${mode === "stopwatch" && html`<button onClick=${lap} aria-label=${t("timer_lap")} className="bg-g2 grid h-11 w-11 place-items-center rounded-full"><${Icon} name="flag" /></button>`}
        </div>
      </div>
      ${mode === "stopwatch" && html`<div className="mt-5">
        <div className="t-dim mb-2 text-[11px]">${t("laps_title")}</div>
        ${laps.length
          ? html`<ol className="flex flex-col gap-1">${laps.map((l, i) => html`<li key=${i} className="bg-g2 flex justify-between rounded-xl px-3 py-1.5 text-[12px]">
              <span className="t-dim">${t("timer_lap_n", { n: laps.length - i })}</span><b className="tabular-nums">${splitTime(l)}</b></li>`)}</ol>`
          : html`<div className="t-dim text-center text-[11px]">${t("laps_empty")}</div>`}
      </div>`}
    <//>
  `;
}