/** t = epoch ms, v = value */
export interface Pt {
  t: number;
  v: number;
}

/**
 * Stacked "mountain range" of net worth: ridge k is the series as it stood
 * at an earlier point, held flat afterwards; the last ridge is "now" and ends
 * at the live value. Values are normalised to 0..1 across all ridges.
 */
export function buildRidges(history: Pt[], live: Pt | null, count = 6): number[][] {
  const series = [...history].sort((a, b) => a.t - b.t);
  if (live) series.push(live);
  if (series.length < 2) return [[0.5, 0.5]];

  const n = Math.min(count, series.length);
  const raw: number[][] = [];
  for (let k = 0; k < n; k++) {
    const cut = series.length - n + k;
    raw.push(series.map((_, i) => series[Math.min(i, cut)].v));
  }

  const all = raw.flat();
  const min = Math.min(...all);
  const max = Math.max(...all);
  return raw.map((r) => r.map((v) => (max === min ? 0.5 : (v - min) / (max - min))));
}

/** Change across the snapshot history; live values are left out because snapshots exclude MF and stocks. */
export function snapshotDeltaPct(history: { netWorth: number }[]): number | null {
  if (history.length < 2) return null;
  const first = history[0].netWorth;
  const last = history[history.length - 1].netWorth;
  return first ? ((last - first) / Math.abs(first)) * 100 : null;
}
