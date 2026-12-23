import type { HistoryPoint } from '../../hooks/useWealthHistory.ts';
import { formatMoney } from '../format.ts';

/** `until` is the last month covered when a snapshot was missed and the bar spans several months. */
export interface MonthBar { key: string; month: Date; until: Date | null; from: number; to: number; share: number | null }

/** Snapshots are taken at 00:00 server time on the 1st; two days later is that month in every time zone. */
const monthOf = (iso: string) => {
  const d = new Date(new Date(iso).getTime() + 2 * 864e5);
  return { y: d.getUTCFullYear(), m: d.getUTCMonth() };
};

/** One bar per month, from the snapshot that opens it to the next one. The last bar ends at today's value. */
export function monthBars(history: HistoryPoint[], live: Omit<HistoryPoint, 'timestamp'>, today = new Date()): MonthBar[] {
  return history.map((h, i) => {
    const end = history[i + 1] ?? live;
    const { y, m } = monthOf(h.timestamp);
    const next = history[i + 1] && monthOf(history[i + 1].timestamp);
    const last = next ? new Date(next.y, next.m - 1, 1) : new Date(today.getFullYear(), today.getMonth(), 1);
    const month = new Date(y, m, 1);
    return {
      key: `${y}-${String(m + 1).padStart(2, '0')}`,
      month,
      until: last > month ? last : null,
      from: h.netWorth,
      to: end.netWorth,
      share: end.totalAssets > 0 ? Math.min(1, Math.max(0, end.netWorth / end.totalAssets)) : null,
    };
  });
}

/** A range that holds every bar, with 3 to 7 round-number ticks inside it. */
export function barScale(bars: MonthBar[]): { lo: number; hi: number; ticks: number[] } {
  const vs = bars.flatMap((b) => [b.from, b.to]);
  let lo = Math.min(...vs), hi = Math.max(...vs);
  const pad = (hi - lo) * 0.12 || Math.max(1, Math.abs(hi) * 0.1);
  lo -= pad; hi += pad;
  const ticksFor = (step: number) => {
    const out: number[] = [];
    for (let k = Math.ceil(lo / step); k * step <= hi; k++) out.push(k * step || 0); // never -0
    return out;
  };
  const base = 10 ** Math.floor(Math.log10(hi - lo));
  const step = [5, 2, 1, 0.5, 0.2].map((f) => f * base).find((s) => ticksFor(s).length >= 3)!;
  return { lo, hi, ticks: ticksFor(step) };
}

/** Short money labels with just enough decimals to tell neighbouring ticks apart. */
export function tickLabels(ticks: number[], masked = false): string[] {
  const at = (digits: number) => ticks.map((t) => formatMoney(t, { compact: true, digits, masked }));
  return [1, 2, 3].map(at).find((l) => new Set(l).size === l.length) ?? at(masked ? 1 : 4);
}
