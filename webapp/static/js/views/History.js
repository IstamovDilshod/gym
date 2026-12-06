import { html, useState } from "../html.js";
import { api } from "../api.js";
import { useAsync } from "../hooks.js";
import { Card, Notice } from "../components/Card.js";
import { fmtInt, fmtNum, fullDate, weekdayName } from "../format.js";

function Detail({ ctx, id }) {
  const { t, unit } = ctx;
  const { data, error } = useAsync(() => api.historyDetail(id), [id]);
  if (error) return html`<${Notice} tone="error">${t("error")}<//>`;
  if (!data) return html`<${Notice}>${t("loading")}<//>`;

  const grouped = [];
  for (const s of data.sets) {
    const last = grouped[grouped.length - 1];
    if (last && last.name === s.exercise) last.items.push(s);
    else grouped.push({ name: s.exercise, items: [s] });
  }
  return html`<div className="mt-3 flex flex-col gap-2">
    ${grouped.map((g, i) => html`<div key=${i} className="bg-g2 rounded-2xl px-3 py-2">
      <div className="text-[12px] font-semibold">${g.name}</div>
      <div className="t-dim text-[11px]">${g.items.map((s) => `${fmtNum(s.weight)} ${unit} × ${s.reps}`).join(" · ")}</div>
    </div>`)}
  </div>`;
}

export function History({ ctx }) {
  const { t, unit, lang, version, openWorkout } = ctx;
  const { data, error } = useAsync(() => api.history(), [version]);
  const [open, setOpen] = useState(null);

  if (error) return html`<${Notice} tone="error">${t("error")}<//>`;
  if (!data) return html`<${Notice}>${t("loading")}<//>`;

  return html`
    <${Card} title=${t("history_title")} action=${html`<span className="t-dim text-[11px]">${t("history_lead")}</span>`}>
      ${data.workouts.length
        ? html`<ul className="flex flex-col gap-2">
            ${data.workouts.map((w) => html`<li key=${w.id} className="bg-g2 rounded-2xl p-3">
              <button className="flex w-full items-center justify-between gap-2 text-left" onClick=${() => setOpen(open === w.id ? null : w.id)}>
                <div>
                  <div className="text-[13px] font-semibold capitalize">${weekdayName(w.date, lang)}, ${fullDate(w.date)}</div>
                  <div className="t-dim text-[11px]">${t("ex_n", { n: w.exercises })} · ${t("sets_n", { n: w.sets })} · ${w.minutes} ${t("min")}</div>
                </div>
                <div className="text-right text-[13px] font-bold">${fmtInt(w.volume)} <span className="t-dim text-[10px] font-normal">${unit}</span></div>
              </button>
              ${open === w.id && html`<${Detail} ctx=${ctx} id=${w.id} />`}
            </li>`)}
          </ul>`
        : html`<div className="flex flex-col items-center gap-3">
            <${Notice}>${t("history_empty")}<//>
            <button onClick=${openWorkout} className="rounded-full bg-brand px-4 py-2 text-[12px] font-semibold text-white">${t("start_workout")}</button>
          </div>`}
    <//>
  `;
}