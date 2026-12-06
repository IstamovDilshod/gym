import { html } from "../html.js";
import { api } from "../api.js";
import { useAsync } from "../hooks.js";
import { Card, Notice } from "../components/Card.js";
import { Bars } from "../components/MiniCharts.js";
import { fmtInt, GROUP_EMOJI, shortDate } from "../format.js";

export function Analytics({ ctx }) {
  const { t, unit, version } = ctx;
  const { data, error, loading } = useAsync(() => api.analytics(), [version]);

  if (error) return html`<${Notice} tone="error">${t("error")}<//>`;
  if (!data) return html`<${Notice}>${loading ? t("loading") : ""}<//>`;

  const { groups, weekly, month } = data;
  const maxShare = Math.max(...groups.map((g) => g.share), 1);

  return html`
    <div className="flex flex-col gap-4">
      <div className="grid grid-cols-3 gap-3">
        ${[
          [t("month_workouts"), month.workouts],
          [t("avg_sets"), month.avg_sets],
          [`${t("avg_time")}, ${t("min")}`, month.avg_minutes],
        ].map(([label, value]) => html`<div key=${label} className="glass rounded-[22px] p-4">
          <div className="text-[22px] font-bold">${value}</div><div className="t-dim text-[11px]">${label}</div>
        </div>`)}
      </div>

      <${Card} title=${t("muscle_load")} action=${html`<span className="t-dim text-[11px]">${t("last_30")}</span>`}>
        ${groups.length && groups.some((g) => g.sets > 0)
          ? html`<ul className="flex flex-col gap-3">
              ${groups.map((g) => html`<li key=${g.group}>
                <div className="mb-1 flex justify-between text-[12px]">
                  <span>${GROUP_EMOJI[g.group]} ${t("g_" + g.group)}</span>
                  <span className="t-dim">${t("sets_n", { n: g.sets })} · ${fmtInt(g.volume)} ${unit} · ${g.share}%</span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-white/15">
                  <div className="h-full rounded-full bg-brand" style=${{ width: `${(g.share / maxShare) * 100}%` }} />
                </div>
              </li>`)}
            </ul>`
          : html`<${Notice}>${t("analytics_empty")}<//>`}
      <//>

      <${Card} title=${t("weekly_volume")}>
        <${Bars} values=${weekly.map((w) => w.volume)} today=${weekly.length - 1} height=${110} />
        <div className="t-dim mt-2 flex justify-between text-[10px]">
          ${weekly.map((w) => html`<span key=${w.week_start}>${shortDate(w.week_start)}</span>`)}
        </div>
      <//>
    </div>
  `;
}