import { html } from "../html.js";
import { niceRange, peakIndex, smoothPath } from "../chartMath.js";
import { fmtNum, shortDate } from "../format.js";

const W = 600, H = 220, PAD = { l: 40, r: 16, t: 20, b: 28 };

/** Silliq chiziqli grafik. points: [{ date: iso, value: number }] */
export function LineChart({ points, unit = "" }) {
  if (!points.length) return null;
  const values = points.map((p) => p.value);
  const [lo, hi, step] = niceRange(values);
  const iw = W - PAD.l - PAD.r;
  const ih = H - PAD.t - PAD.b;
  const x = (i) => PAD.l + (points.length === 1 ? iw / 2 : (i / (points.length - 1)) * iw);
  const y = (v) => PAD.t + ih - ((v - lo) / (hi - lo || 1)) * ih;
  const coords = points.map((p, i) => [x(i), y(p.value)]);
  const peak = peakIndex(values);

  const ticks = [];
  for (let v = lo; v <= hi + step / 2; v += step) ticks.push(v);

  const labelEvery = Math.max(1, Math.ceil(points.length / 6));
  const area = `${smoothPath(coords)} L${coords[coords.length - 1][0].toFixed(1)} ${H - PAD.b} L${coords[0][0].toFixed(1)} ${H - PAD.b} Z`;

  return html`
    <svg viewBox=${`0 0 ${W} ${H}`} className="w-full" role="img" aria-label="chart">
      <defs>
        <linearGradient id="lc-fill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#ff7424" stopOpacity="0.35" />
          <stop offset="100%" stopColor="#ff7424" stopOpacity="0" />
        </linearGradient>
      </defs>
      ${ticks.map((v) => html`<g key=${v}>
        <line x1=${PAD.l} x2=${W - PAD.r} y1=${y(v)} y2=${y(v)} stroke="currentColor" strokeOpacity="0.12" />
        <text x=${PAD.l - 6} y=${y(v) + 3} textAnchor="end" fontSize="10" fill="currentColor" fillOpacity="0.6">${fmtNum(v)}</text>
      </g>`)}
      ${points.length > 1 && html`<path d=${area} fill="url(#lc-fill)" />`}
      <path d=${smoothPath(coords)} fill="none" stroke="#ff7424" strokeWidth="2.5" strokeLinecap="round" />
      ${coords.map(([cx, cy], i) => html`<circle key=${i} cx=${cx} cy=${cy} r=${i === peak ? 5 : 3} fill="#ff7424" />`)}
      ${points.map((p, i) => i % labelEvery === 0 && html`<text key=${"l" + i} x=${x(i)} y=${H - 8} textAnchor="middle" fontSize="10" fill="currentColor" fillOpacity="0.6">${shortDate(p.date)}</text>`)}
      <g>
        <rect x=${Math.min(Math.max(coords[peak][0] - 34, 2), W - 70)} y=${coords[peak][1] - 28} width="68" height="18" rx="9" fill="#ff7424" />
        <text x=${Math.min(Math.max(coords[peak][0], 36), W - 36)} y=${coords[peak][1] - 16} textAnchor="middle" fontSize="10" fontWeight="600" fill="#fff">${fmtNum(values[peak])} ${unit}</text>
      </g>
    </svg>
  `;
}