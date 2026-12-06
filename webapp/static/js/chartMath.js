// Grafik uchun sof hisoblar (React'ga bog'liq emas, node'da sinab ko'rish mumkin).

/** Nuqtalar orqali silliq egri chiziq (Catmull-Rom -> Bezier). */
export function smoothPath(points) {
  if (!points.length) return "";
  const f = (n) => n.toFixed(1);
  let d = `M${f(points[0][0])} ${f(points[0][1])}`;
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[i - 1] || points[i];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = points[i + 2] || p2;
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += ` C${f(c1[0])} ${f(c1[1])}, ${f(c2[0])} ${f(c2[1])}, ${f(p2[0])} ${f(p2[1])}`;
  }
  return d;
}

/** Y o'qi uchun chiroyli oraliq: [min, max, qadam]. */
export function niceRange(values) {
  let lo = Math.min(...values);
  let hi = Math.max(...values);
  if (!Number.isFinite(lo) || !Number.isFinite(hi)) return [0, 1, 0.5];
  if (lo === hi) { lo = Math.max(0, lo - 1); hi = hi + 1; }
  const rough = (hi - lo) / 3;
  const pow = 10 ** Math.floor(Math.log10(rough));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * pow).find((s) => s >= rough) || rough;
  return [Math.floor(lo / step) * step, Math.ceil(hi / step) * step, step];
}

/** Eng katta qiymatli nuqta indeksi. */
export const peakIndex = (values) => values.reduce((best, v, i) => (v > values[best] ? i : best), 0);