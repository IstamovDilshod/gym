import { html, useMemo } from "../html.js";
import { Icon } from "../icons.js";
import { Card } from "./Card.js";
import { Calendar } from "./Calendar.js";
import { fmtInt, fullDate } from "../format.js";

/** O'ng ustun: profil, umumiy son-sanoqlar, kalendar, so'nggi mashg'ulotlar. */
export function RightPanel({ ctx, overview, history }) {
  const { t, lang, unit, name, setView } = ctx;
  const totals = overview ? overview.totals : { workouts: 0, sets: 0, volume: 0 };
  const recent = overview ? overview.recent : [];
  const marked = useMemo(() => {
    const set = new Set();
    for (const w of history || []) {
      const d = new Date(w.date);
      set.add(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`);
    }
    return set;
  }, [history]);

  return html`
    <aside className="flex min-w-0 flex-col gap-4">
      <${Card}>
        <div className="flex items-center gap-3">
          <div className="grid h-12 w-12 place-items-center rounded-full bg-brand text-[18px] font-bold text-white">
            ${(name || t("athlete")).slice(0, 1).toUpperCase()}
          </div>
          <div className="min-w-0">
            <div className="truncate text-[14px] font-semibold">${name || t("athlete")}</div>
            ${overview && overview.streak > 0 &&
            html`<div className="flex items-center gap-1 text-[11px] text-brand"><${Icon} name="flame" size=${13} />${t("streak", { n: overview.streak })}</div>`}
          </div>
        </div>
        <div className="mt-4 grid grid-cols-3 gap-2 text-center">
          ${[
            [t("total_workouts"), fmtInt(totals.workouts)],
            [t("wm_sets"), fmtInt(totals.sets)],
            [`${t("total_volume")}, ${unit}`, fmtInt(totals.volume)],
          ].map(([label, value]) => html`<div key=${label} className="bg-g2 rounded-2xl px-1 py-2">
            <div className="text-[14px] font-bold">${value}</div>
            <div className="t-dim text-[9px] leading-tight">${label}</div>
          </div>`)}
        </div>
      <//>
      <${Card}><${Calendar} lang=${lang} marked=${marked} /><//>
      <${Card}
        title=${t("recent_workouts")}
        action=${html`<button onClick=${() => setView("history")} className="text-[11px] text-brand">${t("view_all")}</button>`}
      >
        ${recent.length
          ? html`<ul className="flex flex-col gap-2">
              ${recent.map((w) => html`<li key=${w.id} className="bg-g2 flex items-center justify-between rounded-2xl px-3 py-2">
                <div>
                  <div className="text-[12px] font-semibold">${fullDate(w.date)}</div>
                  <div className="t-dim text-[10px]">${t("ex_n", { n: w.exercises })} · ${t("sets_n", { n: w.sets })}</div>
                </div>
                <div className="text-[12px] font-semibold">${fmtInt(w.volume)} <span className="t-dim text-[10px]">${unit}</span></div>
              </li>`)}
            </ul>`
          : html`<div className="t-dim py-3 text-center text-[11px]">${t("no_recent")}</div>`}
      <//>
    </aside>
  `;
}