import { html, useEffect, useRef, useState } from "../html.js";
import { api } from "../api.js";
import { Stepper } from "./Stepper.js";
import { epley, fmtNum, mmss, stored } from "../format.js";

const REST_OPTIONS = [60, 90, 120, 180];
const REP_CHIPS = [5, 8, 10, 12, 15];

/** Dam olish taymeri: set saqlangach ishga tushadi. left — qolgan soniya (0 = o'chiq). */
function RestBar({ t, left, total, onAdd, onSkip, choice, onChoice }) {
  if (!left) {
    return html`<div className="flex items-center justify-between gap-2">
      <span className="t-dim text-[11px]">${t("rest_label")}:</span>
      <div className="flex gap-1">
        ${REST_OPTIONS.map((s) => html`<button key=${s} onClick=${() => onChoice(s)}
          className=${`rounded-full px-2.5 py-1 text-[11px] ${choice === s ? "bg-white/25 font-semibold" : "bg-g2"}`}>${mmss(s)}</button>`)}
      </div>
    </div>`;
  }
  return html`<div className="bg-g2 rounded-2xl p-3">
    <div className="mb-2 flex items-center justify-between">
      <span className="t-dim text-[11px]">${t("rest_label")}</span>
      <b className="text-[18px] tabular-nums">${mmss(left)}</b>
      <div className="flex gap-1">
        <button onClick=${onAdd} className="rounded-full bg-white/15 px-2.5 py-1 text-[11px]">${t("rest_add")}</button>
        <button onClick=${onSkip} className="rounded-full bg-white/15 px-2.5 py-1 text-[11px]">${t("rest_skip")}</button>
      </div>
    </div>
    <div className="h-1.5 overflow-hidden rounded-full bg-white/15">
      <div className="h-full rounded-full bg-brand transition-all" style=${{ width: `${(left / total) * 100}%` }} />
    </div>
  </div>`;
}

/**
 * Bitta mashq uchun set kiritish.
 * Boshlang'ich qiymatlar tayyor: shu mashg'ulotdagi oxirgi set -> o'tgan mashg'ulotning birinchi seti -> standart.
 */
export function SetEntry({ ctx, exercise, sets, onSaved, onBack }) {
  const { t, unit, toast } = ctx;
  const mine = sets.filter((s) => s.exercise_id === exercise.id);
  const latest = mine[mine.length - 1];

  const [weight, setWeight] = useState(latest ? String(latest.weight) : unit === "lb" ? "45" : "20");
  const [reps, setReps] = useState(latest ? String(latest.reps) : "10");
  const [last, setLast] = useState(null);
  const [busy, setBusy] = useState(false);
  const touched = useRef(Boolean(latest));
  const counting = useRef(false); // "Har takrorda bosing" rejimi boshlanganmi

  const [choice, setChoice] = useState(Number(stored.get("rest", 90)) || 90);
  const [total, setTotal] = useState(choice);
  const [left, setLeft] = useState(0);

  // O'tgan mashg'ulot natijasi (foydalanuvchi hali tegmagan bo'lsa, maydonlarga qo'yiladi)
  useEffect(() => {
    let alive = true;
    api.last(exercise.id).then((res) => {
      if (!alive) return;
      setLast(res.last);
      const first = res.last && res.last.sets[0];
      if (first && !touched.current) {
        setWeight(String(first.weight));
        setReps(String(first.reps));
      }
    }).catch(() => {});
    return () => { alive = false; };
  }, [exercise.id]);

  // Dam olish sanog'i
  useEffect(() => {
    if (!left) return undefined;
    const id = setTimeout(() => {
      setLeft((n) => n - 1);
      if (left === 1) {
        toast(t("rest_go"));
        try { window.Telegram?.WebApp?.HapticFeedback?.notificationOccurred("success"); } catch { /* e'tiborsiz */ }
      }
    }, 1000);
    return () => clearTimeout(id);
  }, [left]);

  const edit = (setter) => (value) => { touched.current = true; setter(value); };

  // Har bosishda +1: birinchi bosish 1 dan boshlaydi (oldingi qiymat o'chadi)
  const tapRep = () => {
    touched.current = true;
    const next = counting.current ? (parseInt(reps, 10) || 0) + 1 : 1;
    counting.current = true;
    setReps(String(Math.min(100, next)));
    try { window.Telegram?.WebApp?.HapticFeedback?.impactOccurred("light"); } catch { /* e'tiborsiz */ }
  };
  const pickReps = (n) => { touched.current = true; counting.current = false; setReps(String(n)); };

  const save = async () => {
    const w = parseFloat(String(weight).replace(",", "."));
    const r = parseInt(reps, 10);
    if (!(w >= 0 && w <= 1000) || !(r >= 1 && r <= 100) || busy) {
      toast(t("wm_bad"));
      return;
    }
    setBusy(true);
    try {
      const res = await api.addSet({ exercise_id: exercise.id, weight: w, reps: r });
      onSaved(res.set);
      counting.current = false;
      setTotal(choice);
      setLeft(choice); // taymer avtomatik boshlanadi
    } catch {
      toast(t("error"));
    } finally {
      setBusy(false);
    }
  };

  const undo = async () => {
    try {
      const res = await api.undoSet();
      if (res.removed) ctx.removeSet(res.removed.id);
    } catch {
      toast(t("error"));
    }
  };

  const pickRest = (s) => { stored.set("rest", s); setChoice(s); };

  return html`
    <div className="flex flex-col gap-3">
      <div className="flex items-center gap-2">
        <button onClick=${onBack} className="t-dim text-[12px]">← ${t("wm_back")}</button>
        <h4 className="flex-1 truncate text-right text-[14px] font-semibold">${exercise.name}</h4>
      </div>
      ${last && html`<div className="t-dim text-[11px]">
        ${t("wm_last")}: ${last.sets.map((s) => `${fmtNum(s.weight)}×${s.reps}`).join(" · ")}
      </div>`}
      <div className="grid grid-cols-2 gap-2">
        <${Stepper} label=${`${t("wm_weight")}, ${unit}`} value=${weight} onChange=${edit(setWeight)} step=${unit === "lb" ? 5 : 2.5} />
        <${Stepper} label=${t("wm_reps")} value=${reps} onChange=${edit(setReps)} step=${1} max=${100} inputMode="numeric" />
      </div>
      <div className="flex items-center gap-2">
        <button onClick=${tapRep} aria-label=${t("tap_rep")}
          className="bg-g2 flex-1 rounded-2xl py-3 text-[13px] font-semibold active:scale-[.98] active:bg-white/25">
          👆 ${t("tap_rep")}
        </button>
      </div>
      <div className="flex justify-center gap-1.5">
        ${REP_CHIPS.map((n) => html`<button key=${n} onClick=${() => pickReps(n)}
          className=${`h-8 w-10 rounded-full text-[12px] ${String(n) === String(reps) ? "bg-white/25 font-semibold" : "bg-g2"}`}>${n}</button>`)}
      </div>
      <button onClick=${save} disabled=${busy}
        className="rounded-2xl bg-brand py-3 text-[14px] font-semibold text-white active:scale-[.99] disabled:opacity-60">${t("wm_save")}</button>
      <${RestBar} t=${t} left=${left} total=${total} choice=${choice} onChoice=${pickRest}
        onAdd=${() => { setLeft((n) => n + 30); setTotal((n) => n + 30); }} onSkip=${() => setLeft(0)} />
      <div className="flex items-center justify-between">
        <span className="t-dim text-[11px]">${t("wm_sets")}: ${mine.length}</span>
        ${sets.length > 0 && html`<button onClick=${undo} className="t-dim text-[11px] underline">${t("wm_undo")}</button>`}
      </div>
      <ol className="flex flex-col gap-1">
        ${mine.map((s, i) => html`<li key=${s.id} className="bg-g2 flex items-center justify-between rounded-xl px-3 py-1.5 text-[12px]">
          <span className="t-dim">#${i + 1}</span>
          <span className="t-dim text-[10px]">${t("set_orm", { n: fmtNum(epley(s.weight, s.reps)) })}</span>
          <b>${fmtNum(s.weight)} ${unit} × ${s.reps}</b>
        </li>`)}
        ${!mine.length && html`<li className="t-dim py-1 text-center text-[11px]">${t("wm_no_sets")}</li>`}
      </ol>
    </div>
  `;
}