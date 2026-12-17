export interface Geometry { path: string; area: string; ticks: { y: number; v: number }[]; xs: number[]; ys: number[] }

const PAD = 12;
// Round to 2 significant digits so axis labels read as nice numbers.
const nice = (v: number) => {
  if (v === 0) return 0;
  const p = Math.pow(10, Math.floor(Math.log10(Math.abs(v))) - 1);
  return Math.round(v / p) * p;
};

export function chartGeometry(points: { t: number; v: number }[], w: number, h: number): Geometry | null {
  if (points.length < 2) return null;
  const vs = points.map((p) => p.v);
  let lo = Math.min(...vs), hi = Math.max(...vs);
  if (hi === lo) { const d = Math.max(1, Math.abs(hi) * 0.1); lo -= d; hi += d; }
  const t0 = points[0].t, t1 = points[points.length - 1].t;
  const tx = (t: number) => (t1 === t0 ? 0 : ((t - t0) / (t1 - t0)) * w);
  const ty = (v: number) => PAD + (1 - (v - lo) / (hi - lo)) * (h - PAD * 2);
  const xs = points.map((p) => tx(p.t));
  const ys = points.map((p) => ty(p.v));
  let path = `M${xs[0].toFixed(1)} ${ys[0].toFixed(1)}`;
  for (let i = 1; i < xs.length; i++) {
    const mx = (xs[i - 1] + xs[i]) / 2;
    path += ` C${mx.toFixed(1)} ${ys[i - 1].toFixed(1)} ${mx.toFixed(1)} ${ys[i].toFixed(1)} ${xs[i].toFixed(1)} ${ys[i].toFixed(1)}`;
  }
  const area = `${path} L${xs[xs.length - 1].toFixed(1)} ${h} L${xs[0].toFixed(1)} ${h} Z`;
  const vals = [...new Set([lo, (lo + hi) / 2, hi].map(nice))];
  const ticks = vals.map((v) => ({ v, y: Math.min(h, Math.max(0, ty(v))) }));
  return { path, area, ticks, xs, ys };
}
