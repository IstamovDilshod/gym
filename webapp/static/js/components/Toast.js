import { html } from "../html.js";

export function Toast({ message }) {
  if (!message) return null;
  return html`<div
    role="status"
    className="fixed bottom-6 left-1/2 z-[60] max-w-[90vw] -translate-x-1/2 rounded-full bg-ink/90 px-4 py-2 text-[12px] font-medium text-white shadow-xl"
  >${message}</div>`;
}