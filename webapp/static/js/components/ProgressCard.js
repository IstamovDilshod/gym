import { html, Fragment, useEffect, useState } from "../html.js";
import { api } from "../api.js";
import { useAsync } from "../hooks.js";
import { Card, Notice } from "./Card.js";
import { LineChart } from "./LineChart.js";
import { fmtNum, fullDate } from "../format.js";

const METRICS = [
  ["best", "metric_best"],
  ["orm", "metric_orm"],
  ["volume", "metric_volume"],
];

/** "Progress tracking": mashq va ko'rsatkich tanlanadi, grafik chiziladi. */
export function ProgressCard({ ctx }) {
  const { t, unit, version } = ctx;
  const list = useAsync(() => api.progressExercises(), [version]);
  const [exerciseId, setExerciseId] = useState(null);
  const [metric, setMetric] = useState("orm");

  const exercises = list.data ? list.data.exercises : [];
  useEffect(() => {
    if (exercises.length && !exercises.some((e) => e.id === exerciseId)) setExerciseId(exercises[0].id);
  }, [exercises.length]);

  const prog = useAsync(() => (exerciseId ? api.progress(exerciseId) : Promise.resolve(null)), [exerciseId, version]);
  const points = prog.data ? prog.data.points.map((p) => ({ date: p.date, value: p[metric] })) : [];
  const peak = points.reduce((best, p) => (!best || p.value > best.value ? p : best), null);

  const picker = exercises.length
    ? html`<select
        value=${exerciseId || ""}
        onChange=${(e) => setExerciseId(Number(e.target.value))}
        className="bg-g2 max-w-[160px] rounded-full px-3 py-1 text-[11px] outline-none"
      >
        ${exercises.map((e) => html`<option key=${e.id} value=${e.id} className="text-black">${e.name}</option>`)}
      </select>`
    : null;

  return html`
    <${Card} title=${t("progress_title")} action=${picker}>
      ${list.loading && !list.data
        ? html`<${Notice}>${t("loading")}<//>`
        : !exercises.length
        ? html`<${Notice}>${t("no_progress")}<//>`
        : html`<${Fragment}>
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div className="flex gap-1">
                ${METRICS.map(([key, label]) => html`<button
                  key=${key}
                  onClick=${() => setMetric(key)}
                  className=${`rounded-full px-3 py-1 text-[11px] ${metric === key ? "bg-brand font-semibold text-white" : "bg-g2"}`}
                >${t(label)}</button>`)}
              </div>
              ${peak && html`<div className="text-right text-[11px]">
                <span className="t-dim">${t("record")}: </span>
                <b>${fmtNum(peak.value)} ${unit}</b>
                <span className="t-dim"> · ${fullDate(peak.date)}</span>
              </div>`}
            </div>
            ${points.length
              ? html`<${LineChart} points=${points} unit=${unit} />`
              : html`<${Notice}>${prog.loading ? t("loading") : t("no_progress")}<//>`}
          <//>`}
    <//>
  `;
}