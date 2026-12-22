import type { RawData } from '../health.types';

type Tx = RawData['transactions'][number];

/** Expense growth % minus income growth %, first third of months versus last third. Null under 6 months. */
export function lifestyleGap(txns: Tx[], monthKeys: string[]): number | null {
  if (monthKeys.length < 6) return null;
  const keys = [...monthKeys].sort();
  const n = Math.floor(keys.length / 3);
  const avg = (ks: string[], type: string) =>
    txns.filter((t) => t.type === type && ks.includes(t.date.slice(0, 7))).reduce((s, t) => s + t.amount, 0) / ks.length;
  const growth = (type: string) => {
    const a = avg(keys.slice(0, n), type);
    const b = avg(keys.slice(-n), type);
    return a > 0 ? ((b - a) / a) * 100 : null;
  };
  const e = growth('expense');
  const i = growth('income');
  return e == null || i == null ? null : e - i;
}
