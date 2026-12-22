import type { RawData } from '../health.types';
import { bucketOf, isPassiveCategory, type Bucket } from '../rules/category-buckets';

type Tx = RawData['transactions'][number];

/** Monthly average of expenses per bucket over the given month keys ('YYYY-MM'). */
export function splitBuckets(txns: Tx[], monthKeys: string[]): Record<Bucket, number> {
  const out: Record<Bucket, number> = { need: 0, want: 0, saving: 0, unsorted: 0 };
  if (monthKeys.length === 0) return out;
  for (const t of txns) {
    if (t.type === 'income' || !monthKeys.includes(t.date.slice(0, 7))) continue;
    out[bucketOf(t.category)] += t.amount;
  }
  for (const k of Object.keys(out) as Bucket[]) out[k] /= monthKeys.length;
  return out;
}

export const bucketTotal = (b: Record<Bucket, number>): number => b.need + b.want + b.saving + b.unsorted;

/** Enough spending is categorised (at most 30% unsorted) to trust the split. */
export const isSorted = (b: Record<Bucket, number>): boolean => {
  const t = bucketTotal(b);
  return t > 0 && b.unsorted / t <= 0.3;
};

/** Monthly average of passive income: explicit stream wins, else the category decides. */
export function passiveIncomeAverage(txns: Tx[], monthKeys: string[]): number {
  if (monthKeys.length === 0) return 0;
  const total = txns
    .filter((t) => t.type === 'income' && monthKeys.includes(t.date.slice(0, 7)))
    .filter((t) => (t.stream ? t.stream === 'passive' : isPassiveCategory(t.category)))
    .reduce((s, t) => s + t.amount, 0);
  return total / monthKeys.length;
}
