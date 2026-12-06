import { html } from "../html.js";
import { Icon } from "../icons.js";

/** − [son] + : og'irlik va takrorlash kiritish uchun. value — matn (bo'sh bo'lishi mumkin). */
export function Stepper({ label, value, onChange, step = 1, min = 0, max = 1000, inputMode = "decimal" }) {
  const bump = (dir) => {
    const current = parseFloat(String(value).replace(",", ".")) || 0;
    const next = Math.min(max, Math.max(min, Math.round((current + dir * step) * 100) / 100));
    onChange(String(next));
  };
  return html`
    <label className="block">
      <span className="t-dim mb-1 block text-[11px]">${label}</span>
      <div className="bg-g2 flex items-center gap-1 rounded-2xl p-1">
        <button type="button" onClick=${() => bump(-1)} aria-label="−"
          className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-white/10 active:scale-95">
          <${Icon} name="minus" />
        </button>
        <input
          type="text"
          inputMode=${inputMode}
          value=${value}
          onInput=${(e) => onChange(e.target.value)}
          className="min-w-0 flex-1 bg-transparent px-1 py-2 text-center text-[18px] font-semibold outline-none"
        />
        <button type="button" onClick=${() => bump(1)} aria-label="+"
          className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-white/10 active:scale-95">
          <${Icon} name="plus" />
        </button>
      </div>
    </label>
  `;
}