import { html } from "../html.js";
import { Card } from "../components/Card.js";
import { Stepper } from "../components/Stepper.js";
import { LANGS, LANG_LABELS } from "../i18n.js";

function Segment({ options, value, onChange }) {
  return html`<div className="flex flex-wrap gap-1.5">
    ${options.map(([key, label]) => html`<button
      key=${key}
      onClick=${() => onChange(key)}
      className=${`rounded-full px-4 py-1.5 text-[12px] ${value === key ? "bg-brand font-semibold text-white" : "bg-g2"}`}
    >${label}</button>`)}
  </div>`;
}

export function Settings({ ctx }) {
  const { t, lang, unit, theme, setTheme, goal, setGoal, saveSettings } = ctx;
  const row = (label, hint, control) => html`<div className="flex flex-col gap-2 border-b border-white/10 py-3 last:border-0">
    <div><div className="text-[13px] font-semibold">${label}</div>${hint && html`<div className="t-dim text-[11px]">${hint}</div>`}</div>
    ${control}
  </div>`;

  return html`
    <${Card} title=${t("settings_title")}>
      ${row(t("language"), null, html`<${Segment} options=${LANGS.map((l) => [l, LANG_LABELS[l]])} value=${lang} onChange=${(l) => saveSettings({ language: l })} />`)}
      ${row(t("units"), null, html`<${Segment} options=${[["kg", "kg"], ["lb", "lb"]]} value=${unit} onChange=${(u) => saveSettings({ unit: u })} />`)}
      ${row(t("theme"), null, html`<${Segment} options=${[["light", t("theme_light")], ["dark", t("theme_dark")]]} value=${theme} onChange=${setTheme} />`)}
      ${row(t("weekly_goal"), t("goal_hint"), html`<div className="max-w-[200px]"><${Stepper} label=${t("goal_unit")} value=${String(goal)} onChange=${(v) => setGoal(Math.max(1, Math.min(14, parseInt(v, 10) || 1)))} min=${1} max=${14} inputMode="numeric" /></div>`)}
    <//>
  `;
}