import { html, useState } from "../html.js";
import { api } from "../api.js";
import { Icon } from "../icons.js";
import { ExercisePicker } from "./ExercisePicker.js";
import { SetEntry } from "./SetEntry.js";
import { fmtInt, fmtNum } from "../format.js";

/**
 * Mashg'ulot oynasi. Bosqichlar:
 *  - active yo'q            -> "Boshlash"
 *  - active bor, exercise yo'q -> setlar ro'yxati + "Mashq qo'shish" (tanlash)
 *  - exercise tanlangan     -> set kiritish
 *  - summary                -> tugatgandan keyingi natija
 */
export function WorkoutModal({ ctx }) {
  const { t, unit, active, setActive, closeWorkout, bump, toast } = ctx;
  const [exercise, setExercise] = useState(null);
  const [picking, setPicking] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const [summary, setSummary] = useState(null);
  const [busy, setBusy] = useState(false);

  const start = async () => {
    setBusy(true);
    try {
      const res = await api.startWorkout();
      setActive(res.active);
      setPicking(true);
    } catch {
      toast(t("error"));
    } finally {
      setBusy(false);
    }
  };

  const finish = async () => {
    setBusy(true);
    try {
      const res = await api.finishWorkout();
      setActive(null);
      setConfirm(false);
      setExercise(null);
      bump();
      if (res.empty) {
        toast(t("wm_empty"));
        closeWorkout();
      } else {
        setSummary(res.summary);
      }
    } catch {
      toast(t("error"));
    } finally {
      setBusy(false);
    }
  };

  const sets = active ? active.sets : [];
  const grouped = [];
  for (const s of sets) {
    const last = grouped[grouped.length - 1];
    if (last && last.exercise_id === s.exercise_id) last.items.push(s);
    else grouped.push({ exercise_id: s.exercise_id, name: s.exercise, items: [s] });
  }

  let body;
  if (summary) {
    body = html`
      <div className="flex flex-col items-center gap-4 py-4 text-center">
        <div className="text-[18px] font-bold">${t("wm_done")}</div>
        <div className="grid w-full grid-cols-2 gap-2">
          ${[
            [t("wm_exercises"), summary.exercises],
            [t("wm_sets"), summary.sets],
            [`${t("wm_volume")}, ${unit}`, fmtInt(summary.volume)],
            [`${t("wm_duration")}, ${t("min")}`, summary.minutes],
          ].map(([label, value]) => html`<div key=${label} className="bg-g2 rounded-2xl p-3">
            <div className="text-[20px] font-bold">${value}</div><div className="t-dim text-[10px]">${label}</div>
          </div>`)}
        </div>
        <button onClick=${closeWorkout} className="w-full rounded-2xl bg-brand py-3 text-[14px] font-semibold text-white">${t("ok")}</button>
      </div>`;
  } else if (!active) {
    body = html`
      <div className="flex flex-col items-center gap-4 py-6 text-center">
        <div className="grid h-14 w-14 place-items-center rounded-2xl bg-brand text-white"><${Icon} name="dumbbell" size=${26} /></div>
        <p className="t-dim text-[13px]">${t("wm_ready")}</p>
        <button onClick=${start} disabled=${busy} className="w-full rounded-2xl bg-brand py-3 text-[14px] font-semibold text-white disabled:opacity-60">${t("wm_start")}</button>
      </div>`;
  } else if (exercise) {
    body = html`<${SetEntry}
      ctx=${ctx}
      exercise=${exercise}
      sets=${sets}
      onSaved=${(s) => setActive((a) => ({ ...a, sets: [...a.sets, s] }))}
      onBack=${() => setExercise(null)}
    />`;
  } else if (picking) {
    body = html`
      <div className="flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <h4 className="text-[13px] font-semibold">${t("wm_pick")}</h4>
          ${sets.length > 0 && html`<button onClick=${() => setPicking(false)} className="t-dim text-[12px]">${t("wm_back")}</button>`}
        </div>
        <${ExercisePicker} ctx=${ctx} onPick=${(e) => { setExercise(e); setPicking(false); }} />
      </div>`;
  } else if (confirm) {
    body = html`
      <div className="flex flex-col gap-4 py-4 text-center">
        <p className="text-[14px] font-semibold">${t("wm_confirm")}</p>
        <div className="flex gap-2">
          <button onClick=${() => setConfirm(false)} className="bg-g2 flex-1 rounded-2xl py-3 text-[13px]">${t("wm_cancel")}</button>
          <button onClick=${finish} disabled=${busy} className="flex-1 rounded-2xl bg-brand py-3 text-[13px] font-semibold text-white disabled:opacity-60">${t("wm_finish")}</button>
        </div>
      </div>`;
  } else {
    body = html`
      <div className="flex flex-col gap-3">
        ${grouped.length === 0 && html`<p className="t-dim py-4 text-center text-[12px]">${t("wm_no_sets")}</p>`}
        ${grouped.map((g, i) => html`<div key=${i} className="bg-g2 rounded-2xl p-3">
          <div className="mb-1 text-[13px] font-semibold">${g.name}</div>
          <div className="t-dim text-[11px]">${g.items.map((s) => `${fmtNum(s.weight)}×${s.reps}`).join(" · ")}</div>
        </div>`)}
        <button onClick=${() => setPicking(true)} className="rounded-2xl border border-dashed border-white/30 py-3 text-[13px] text-brand">${t("wm_add")}</button>
        <button onClick=${() => setConfirm(true)} className="rounded-2xl bg-brand py-3 text-[14px] font-semibold text-white">${t("wm_finish")}</button>
      </div>`;
  }

  return html`
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-0 sm:items-center sm:p-4" onClick=${closeWorkout}>
      <div
        className="glass max-h-[92vh] w-full max-w-md overflow-y-auto rounded-t-[26px] p-5 sm:rounded-[26px]"
        style=${{ background: "var(--panel)" }}
        onClick=${(e) => e.stopPropagation()}
      >
        <div className="mb-3 flex items-center justify-between">
          <h3 className="text-[15px] font-bold">${t("wm_title")}</h3>
          <button onClick=${closeWorkout} aria-label=${t("close")} className="t-dim"><${Icon} name="x" size=${18} /></button>
        </div>
        ${body}
      </div>
    </div>
  `;
}