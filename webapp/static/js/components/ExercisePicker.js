import { html, useMemo, useState } from "../html.js";
import { api } from "../api.js";
import { GROUPS, GROUP_EMOJI } from "../format.js";

/** Mashq tanlash: guruh filtri, qidiruv va yangi mashq yaratish. */
export function ExercisePicker({ ctx, onPick }) {
  const { t, exercises, setExercises, toast } = ctx;
  const [group, setGroup] = useState("all");
  const [q, setQ] = useState("");
  const [creating, setCreating] = useState(false);
  const [name, setName] = useState("");
  const [newGroup, setNewGroup] = useState("chest");
  const [busy, setBusy] = useState(false);

  const shown = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return exercises.filter((e) =>
      (group === "all" || (group === "mine" ? e.custom : e.group === group)) &&
      (!needle || e.name.toLowerCase().includes(needle)));
  }, [exercises, group, q]);

  const create = async () => {
    if (!name.trim() || busy) return;
    setBusy(true);
    try {
      const { exercise } = await api.createExercise({ name: name.trim(), group: newGroup });
      setExercises((list) => [...list, exercise]);
      setCreating(false);
      setName("");
      onPick(exercise);
    } catch {
      toast(t("error"));
    } finally {
      setBusy(false);
    }
  };

  const chip = (key, label) => html`<button
    key=${key}
    onClick=${() => setGroup(key)}
    className=${`shrink-0 rounded-full px-3 py-1 text-[11px] ${group === key ? "bg-brand font-semibold text-white" : "bg-g2"}`}
  >${label}</button>`;

  if (creating) {
    return html`
      <div className="flex flex-col gap-3">
        <h4 className="text-[13px] font-semibold">${t("wm_new")}</h4>
        <input
          value=${name}
          maxLength=${60}
          onInput=${(e) => setName(e.target.value)}
          placeholder=${t("wm_name")}
          className="bg-g2 rounded-2xl px-4 py-3 text-[14px] outline-none"
        />
        <div className="t-dim text-[11px]">${t("wm_group")}</div>
        <div className="flex flex-wrap gap-1.5">
          ${GROUPS.map((g) => html`<button
            key=${g}
            onClick=${() => setNewGroup(g)}
            className=${`rounded-full px-3 py-1 text-[11px] ${newGroup === g ? "bg-brand font-semibold text-white" : "bg-g2"}`}
          >${GROUP_EMOJI[g]} ${t("g_" + g)}</button>`)}
        </div>
        <div className="flex gap-2">
          <button onClick=${() => setCreating(false)} className="bg-g2 flex-1 rounded-2xl py-3 text-[13px]">${t("wm_cancel")}</button>
          <button onClick=${create} disabled=${busy || !name.trim()}
            className="flex-1 rounded-2xl bg-brand py-3 text-[13px] font-semibold text-white disabled:opacity-50">${t("wm_create")}</button>
        </div>
      </div>
    `;
  }

  return html`
    <div className="flex flex-col gap-3">
      <input
        value=${q}
        onInput=${(e) => setQ(e.target.value)}
        placeholder=${t("wm_search")}
        className="bg-g2 rounded-2xl px-4 py-2.5 text-[13px] outline-none"
      />
      <div className="no-scrollbar -mx-1 flex gap-1.5 overflow-x-auto px-1">
        ${chip("all", t("wm_all"))}
        ${chip("mine", t("wm_mine"))}
        ${GROUPS.map((g) => chip(g, t("g_" + g)))}
      </div>
      <ul className="flex max-h-[42vh] flex-col gap-1.5 overflow-y-auto">
        ${shown.map((e) => html`<li key=${e.id}>
          <button onClick=${() => onPick(e)} className="bg-g2 flex w-full items-center gap-3 rounded-2xl px-3 py-2.5 text-left active:scale-[.99]">
            <span className="text-[18px]">${GROUP_EMOJI[e.group] || "🏋️"}</span>
            <span className="flex-1 text-[13px]">${e.name}</span>
            <span className="t-dim text-[10px]">${t("g_" + e.group)}</span>
          </button>
        </li>`)}
      </ul>
      <button onClick=${() => setCreating(true)} className="rounded-2xl border border-dashed border-white/30 py-2.5 text-[12px] text-brand">+ ${t("wm_new")}</button>
    </div>
  `;
}