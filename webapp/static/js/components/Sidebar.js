import { html } from "../html.js";
import { Icon } from "../icons.js";

export const NAV = [
  ["dashboard", "grid", "nav_dashboard"],
  ["analytics", "chart", "nav_analytics"],
  ["history", "calendar", "nav_history"],
  ["timer", "alarm", "nav_timer"],
  ["records", "trophy", "nav_records"],
  ["settings", "gear", "nav_settings"],
];

/** Chap ustun (desktop): faqat ikonlar. */
export function Sidebar({ view, setView, t }) {
  return html`
    <nav className="glass hidden flex-col items-center gap-2 rounded-[22px] py-4 desk:flex">
      <div className="mb-3 grid h-9 w-9 place-items-center rounded-xl bg-brand text-white"><${Icon} name="dumbbell" size=${18} /></div>
      ${NAV.map(([key, icon, label]) => html`<button
        key=${key}
        title=${t(label)}
        aria-label=${t(label)}
        onClick=${() => setView(key)}
        className=${`grid h-10 w-10 place-items-center rounded-xl transition ${view === key ? "bg-white/25 text-brand" : "c-nav hover:bg-white/10"}`}
      ><${Icon} name=${icon} size=${19} /></button>`)}
    </nav>
  `;
}

/** Pastki panel (telefon). */
export function BottomNav({ view, setView, t }) {
  return html`
    <nav className="glass fixed inset-x-3 bottom-3 z-40 flex justify-around rounded-[22px] py-2 desk:hidden">
      ${NAV.map(([key, icon, label]) => html`<button
        key=${key}
        aria-label=${t(label)}
        onClick=${() => setView(key)}
        className=${`grid h-10 w-10 place-items-center rounded-xl ${view === key ? "bg-white/25 text-brand" : "c-nav"}`}
      ><${Icon} name=${icon} size=${19} /></button>`)}
    </nav>
  `;
}