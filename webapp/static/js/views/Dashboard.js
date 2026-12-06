import { html } from "../html.js";
import { Card, Notice } from "../components/Card.js";
import { StatCard } from "../components/StatCard.js";
import { Bars, Gauge } from "../components/MiniCharts.js";
import { ProgressCard } from "../components/ProgressCard.js";
import { fmtInt, fullDate, pctChange, weekdayName } from "../format.js";

export function Dashboard({ ctx, overview, error }) {
  const { t, unit, goal, lang, query } = ctx;
  if (error) return html`<${Notice} tone="error">${t("error")}<//>`;
  if (!overview) return html`<${Notice}>${t("loading")}<//>`;

  const { week, prev_week: prev, days, last_workout: last } = overview;
  const todayIdx = days.findIndex((d) => d.date === ctx.todayIso);
  const goalPct = goal > 0 ? Math.min(1, week.workouts / goal) : 0;

  const items = last
    ? last.items.filter((i) => !query.trim() || i.name.toLowerCase().includes(query.trim().toLowerCase()))
    : [];

  return html`
    <div className="flex flex-col gap-4">
      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        <${StatCard}
          icon="dumbbell" label=${t("stat_workouts")} value=${week.workouts} unit=${t("per_week")}
          delta=${pctChange(week.workouts, prev.workouts)} deltaLabel=${t("vs_prev")}
          visual=${html`<div className="w-14"><${Bars} values=${days.map((d) => d.workouts)} today=${todayIdx} height=${26} /></div>`}
        />
        <${StatCard}
          icon="chart" label=${t("stat_volume")} value=${fmtInt(week.volume)} unit=${unit}
          delta=${pctChange(week.volume, prev.volume)} deltaLabel=${t("vs_prev")}
          visual=${html`<div className="w-14"><${Bars} values=${days.map((d) => d.volume)} today=${todayIdx} height=${26} /></div>`}
        />
        <${StatCard}
          icon="flag" label=${t("stat_goal")} value=${`${week.workouts}/${goal}`} unit=${t("goal_unit")}
          visual=${html`<${Gauge} value=${goalPct} size=${46}>${Math.round(goalPct * 100)}%<//>`}
        />
        <${StatCard}
          icon="stopwatch" label=${t("stat_time")} value=${week.minutes} unit=${t("min")}
          delta=${pctChange(week.minutes, prev.minutes)} deltaLabel=${t("vs_prev")}
        />
      </div>

      <${ProgressCard} ctx=${ctx} />

      <${Card} title=${t("last_workout")}
        action=${last && html`<span className="t-dim text-[11px] capitalize">${weekdayName(last.date, lang)}, ${fullDate(last.date)}</span>`}>
        ${last
          ? html`<ul className="grid gap-2 sm:grid-cols-2">
              ${items.map((i) => html`<li key=${i.name} className="bg-g2 flex items-center justify-between rounded-2xl px-3 py-2 text-[12px]">
                <span className="truncate">${i.name}</span><b className="shrink-0 pl-2">${t("sets_n", { n: i.sets })}</b>
              </li>`)}
            </ul>`
          : html`<${Notice}>${t("no_workouts_yet")}<//>`}
      <//>
    </div>
  `;
}