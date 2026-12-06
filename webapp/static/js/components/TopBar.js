import { html, useState } from "../html.js";
import { Icon } from "../icons.js";
import { helloKey } from "../format.js";

/** Salom, qidiruv, tema, bildirishnoma va "Mashg'ulot" tugmasi. */
export function TopBar({ ctx }) {
  const { t, theme, setTheme, query, setQuery, openWorkout, active, toast, name } = ctx;
  const hour = new Date().getHours();
  return html`
    <header className="flex flex-wrap items-center gap-3">
      <div className="min-w-0 flex-1">
        <h1 className="truncate text-[20px] font-bold">${t(helloKey(hour))}${name ? `, ${name}` : ""}</h1>
        <p className="t-dim text-[12px]">${t("subtitle")}</p>
      </div>
      <label className="bg-search hidden min-w-[200px] items-center gap-2 rounded-full px-4 py-2 sm:flex">
        <${Icon} name="search" size=${15} className="t-dim" />
        <input
          value=${query}
          onInput=${(e) => setQuery(e.target.value)}
          placeholder=${t("search")}
          className="w-full bg-transparent text-[12px] outline-none placeholder:text-current placeholder:opacity-50"
        />
      </label>
      <button
        onClick=${() => setTheme(theme === "dark" ? "light" : "dark")}
        aria-label=${t("theme")}
        className="glass grid h-9 w-9 place-items-center rounded-full"
      ><${Icon} name=${theme === "dark" ? "sun" : "moon"} size=${16} /></button>
      <button
        onClick=${() => toast(t("no_notifications"))}
        aria-label="notifications"
        className="glass grid h-9 w-9 place-items-center rounded-full"
      ><${Icon} name="bell" size=${16} /></button>
      <button
        onClick=${openWorkout}
        className="flex items-center gap-1.5 rounded-full bg-brand px-4 py-2 text-[12px] font-semibold text-white shadow-lg active:scale-95"
      ><${Icon} name=${active ? "play" : "plus"} size=${14} />${active ? t("continue_workout") : t("new_workout")}</button>
    </header>
  `;
}