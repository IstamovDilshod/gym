import { html } from "../html.js";

/** Shisha panel. Sarlavha va o'ng tomondagi (action) element ixtiyoriy. */
export function Card({ title, action, className = "", children }) {
  return html`
    <section className=${`glass rounded-[22px] p-4 ${className}`}>
      ${(title || action) &&
      html`<div className="mb-3 flex items-center justify-between gap-2">
        <h3 className="text-[13px] font-semibold">${title}</h3>
        ${action}
      </div>`}
      ${children}
    </section>
  `;
}

/** Yuklanmoqda / xatolik / bo'sh holat uchun bir xil ko'rinish. */
export function Notice({ children, tone = "dim" }) {
  return html`<div className=${`py-6 text-center text-[12px] ${tone === "error" ? "text-red-400" : "t-dim"}`}>${children}</div>`;
}