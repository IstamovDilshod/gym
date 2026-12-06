import { html } from "../html.js";
import { Icon } from "../icons.js";

/** Yuqoridagi statistik kartochka. delta — foiz yoki null. */
export function StatCard({ icon, label, value, unit, delta, deltaLabel, visual }) {
  const up = delta != null && delta >= 0;
  return html`
    <div className="glass flex min-w-0 flex-col justify-between rounded-[22px] p-4">
      <div className="flex items-center justify-between gap-2">
        <span className="t-dim flex items-center gap-1.5 text-[11px]"><${Icon} name=${icon} size=${14} />${label}</span>
        ${visual}
      </div>
      <div className="mt-2 flex items-baseline gap-1">
        <span className="text-[24px] font-bold leading-none">${value}</span>
        ${unit && html`<span className="t-dim text-[11px]">${unit}</span>`}
      </div>
      ${delta != null &&
      html`<div className=${`mt-1 text-[10px] ${up ? "text-emerald-400" : "text-red-400"}`}>
        ${up ? "▲" : "▼"} ${Math.abs(delta)}% <span className="t-dim">${deltaLabel}</span>
      </div>`}
    </div>
  `;
}