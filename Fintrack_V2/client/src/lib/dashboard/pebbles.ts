import type { Txn } from './period.ts';

export interface Share {
  category: string;
  amount: number;
  share: number;
}

export interface Pebble extends Share {
  x: number;
  y: number;
  r: number;
}

/** Expense share by category: top 5, then 'Other' for the rest. */
export function spendShares(txns: Txn[]): Share[] {
  const by = new Map<string, number>();
  for (const t of txns) if (t.type === 'expense') by.set(t.category, (by.get(t.category) ?? 0) + t.amount);
  const total = [...by.values()].reduce((s, v) => s + v, 0);
  if (total <= 0) return [];
  // A real 'Other' category joins the rollup so there is only ever one 'Other'.
  const sorted = [...by.entries()].filter(([c]) => c !== 'Other').sort((a, b) => b[1] - a[1]);
  const top = sorted.slice(0, 5).map(([category, amount]) => ({ category, amount, share: amount / total }));
  const rest = sorted.slice(5).reduce((s, [, v]) => s + v, 0) + (by.get('Other') ?? 0);
  if (rest > 0) top.push({ category: 'Other', amount: rest, share: rest / total });
  return top;
}

function tryPack(shares: Share[], w: number, h: number, k: number): Pebble[] | null {
  const placed: Pebble[] = [];
  const cx = w / 2;
  const cy = h / 2;
  for (const s of shares) {
    const r = k * Math.sqrt(s.share);
    let best: { x: number; y: number; d: number } | null = null;
    // ponytail: grid scan O(w*h*n) — fine for ≤ 6 pebbles in a small box.
    for (let x = r; x <= w - r; x += 2) {
      for (let y = r; y <= h - r; y += 2) {
        if (placed.some((p) => Math.hypot(p.x - x, p.y - y) < p.r + r)) continue;
        const d = Math.hypot(x - cx, y - cy);
        if (!best || d < best.d) best = { x, y, d };
      }
    }
    if (!best) return null;
    placed.push({ ...s, x: best.x, y: best.y, r });
  }
  return placed;
}

/** Circles sized by √share, packed largest-first toward the centre, never overlapping. */
export function packPebbles(shares: Share[], w: number, h: number): Pebble[] {
  if (!shares.length) return [];
  const sorted = [...shares].sort((a, b) => b.share - a.share);
  const maxShare = sorted[0].share;
  let k = Math.min((0.36 * Math.min(w, h)) / Math.sqrt(maxShare), Math.sqrt((0.45 * w * h) / Math.PI));
  for (let i = 0; i < 20; i++, k *= 0.9) {
    const packed = tryPack(sorted, w, h, k);
    if (packed) return packed;
  }
  return [];
}
