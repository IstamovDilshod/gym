import { html, useState } from "../html.js";
import { Icon } from "../icons.js";
import { dayKey, monthGrid, monthTitle, weekdayShort } from "../format.js";

/** Oy kalendari. marked — mashg'ulot bo'lgan kunlar (Set of "YYYY-MM-DD"). */
export function Calendar({ lang, marked = new Set() }) {
  const today = new Date();
  const [cursor, setCursor] = useState({ y: today.getFullYear(), m: today.getMonth() });
  const { first, days } = monthGrid(cursor.y, cursor.m);

  const move = (delta) => {
    const d = new Date(cursor.y, cursor.m + delta, 1);
    setCursor({ y: d.getFullYear(), m: d.getMonth() });
  };
  const cells = [...Array(first).fill(null), ...Array.from({ length: days }, (_, i) => i + 1)];
  const todayKey = dayKey(today);

  return html`
    <div>
      <div className="mb-2 flex items-center justify-between">
        <button onClick=${() => move(-1)} aria-label="prev" className="t-dim p-1"><${Icon} name="chevL" size=${16} /></button>
        <span className="text-[12px] font-semibold capitalize">${monthTitle(cursor.y, cursor.m, lang)}</span>
        <button onClick=${() => move(1)} aria-label="next" className="t-dim p-1"><${Icon} name="chevR" size=${16} /></button>
      </div>
      <div className="grid grid-cols-7 gap-y-1 text-center text-[10px]">
        ${weekdayShort(lang).map((w, i) => html`<span key=${"w" + i} className="t-dim uppercase">${w.slice(0, 2)}</span>`)}
        ${cells.map((day, i) => {
          if (!day) return html`<span key=${"e" + i} />`;
          const key = dayKey(new Date(cursor.y, cursor.m, day));
          const isToday = key === todayKey;
          const hit = marked.has(key);
          return html`<span
            key=${key}
            className=${`mx-auto grid h-6 w-6 place-items-center rounded-full text-[11px] ${
              isToday ? "bg-brand font-semibold text-white" : hit ? "bg-white/20 font-semibold ring-1 ring-brand" : ""
            }`}
          >${day}</span>`;
        })}
      </div>
    </div>
  `;
}