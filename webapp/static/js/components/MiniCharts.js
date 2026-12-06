import { html } from "../html.js";
import { smoothPath } from "../chartMath.js";

/** Kichik ustunli grafik (7 kun). values — raqamlar; today — bugungi indeks. */
export function Bars({ values, today = -1, height = 40 }) {
  const max = Math.max(...values, 1);
  return html`<div className="flex items-end gap-[3px]" style=${{ height }}>
    ${values.map((v, i) => html`<span
      key=${i}
      className=${`flex-1 rounded-[3px] ${i === today ? "bg-brand" : "bg-white/30"}`}
      style=${{ height: `${Math.max(v ? 12 : 4, (v / max) * 100)}%` }}
    />`)}
  </div>`;
}

/** Kichik chiziqli grafik (sparkline). */
export function Spark({ values, width = 90, height = 34 }) {
  if (values.length < 2) return html`<div style=${{ height }} />`;
  const max = Math.max(...values, 1);
  const min = Math.min(...values, 0);
  const span = max - min || 1;
  const pts = values.map((v, i) => [(i / (values.length - 1)) * width, height - 3 - ((v - min) / span) * (height - 6)]);
  return html`<svg width=${width} height=${height} viewBox=${`0 0 ${width} ${height}`} aria-hidden="true">
    <path d=${smoothPath(pts)} fill="none" stroke="#ff7424" strokeWidth="2" strokeLinecap="round" />
  </svg>`;
}

/** Halqa (maqsad foizi). value 0..1. */
export function Gauge({ value, size = 64, children }) {
  const r = 26;
  const c = 2 * Math.PI * r;
  const v = Math.max(0, Math.min(1, value));
  return html`<div className="relative grid place-items-center" style=${{ width: size, height: size }}>
    <svg width=${size} height=${size} viewBox="0 0 64 64" className="-rotate-90" aria-hidden="true">
      <circle cx="32" cy="32" r=${r} fill="none" stroke="rgba(255,255,255,.2)" strokeWidth="6" />
      <circle cx="32" cy="32" r=${r} fill="none" stroke="#ff7424" strokeWidth="6" strokeLinecap="round"
        strokeDasharray=${`${c * v} ${c}`} />
    </svg>
    <div className="absolute text-[12px] font-semibold">${children}</div>
  </div>`;
}