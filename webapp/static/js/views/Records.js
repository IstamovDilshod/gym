import { html } from "../html.js";
import { api } from "../api.js";
import { useAsync } from "../hooks.js";
import { Card, Notice } from "../components/Card.js";
import { fmtNum, fullDate, GROUP_EMOJI } from "../format.js";

export function Records({ ctx }) {
  const { t, unit, version } = ctx;
  const { data, error } = useAsync(() => api.records(), [version]);
  if (error) return html`<${Notice} tone="error">${t("error")}<//>`;
  if (!data) return html`<${Notice}>${t("loading")}<//>`;

  return html`
    <${Card} title=${t("records_title")} action=${html`<span className="t-dim text-[11px]">${t("records_lead")}</span>`}>
      ${data.records.length
        ? html`<ol className="flex flex-col gap-2">
            ${data.records.map((r, i) => html`<li key=${r.exercise_id} className="bg-g2 flex items-center gap-3 rounded-2xl px-3 py-2.5">
              <span className=${`grid h-7 w-7 shrink-0 place-items-center rounded-full text-[11px] font-bold ${i < 3 ? "bg-brand text-white" : "bg-white/15"}`}>${i + 1}</span>
              <div className="min-w-0 flex-1">
                <div className="truncate text-[13px] font-semibold">${GROUP_EMOJI[r.group] || ""} ${r.name}</div>
                <div className="t-dim text-[10px]">${t("logged_sets", { n: r.sets })} · ${fullDate(r.last_date)}</div>
              </div>
              <div className="text-right">
                <div className="text-[13px] font-bold">${fmtNum(r.best)} ${unit}</div>
                <div className="t-dim text-[10px]">1RM ≈ ${fmtNum(r.orm)}</div>
              </div>
            </li>`)}
          </ol>`
        : html`<${Notice}>${t("records_empty")}<//>`}
    <//>
  `;
}