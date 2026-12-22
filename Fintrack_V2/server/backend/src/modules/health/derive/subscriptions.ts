import type { RawData, Rules } from '../health.types';
import { bucketOf } from '../rules/category-buckets';

type Tx = RawData['transactions'][number];
const key = (y: number, m: number) => `${y}-${String(m + 1).padStart(2, '0')}`;
const median = (a: number[]) => {
  const s = [...a].sort((x, y) => x - y);
  return s.length % 2 ? s[(s.length - 1) / 2] : (s[s.length / 2 - 1] + s[s.length / 2]) / 2;
};

/** Same merchant, near-equal amount, in `subscriptionMinMonths`+ consecutive months ending last or this month. */
export function detectSubscriptions(txns: Tx[], now: Date, rules: Rules) {
  const groups = new Map<string, Map<string, number>>();
  for (const t of txns) {
    const name = (t.merchant ?? '').trim().toLowerCase();
    // Groceries, rent and EMIs repeat monthly but are not subscriptions you can cancel.
    if (t.type !== 'expense' || !name || ['need', 'saving'].includes(bucketOf(t.category))) continue;
    const g = groups.get(name) ?? new Map<string, number>();
    const mk = t.date.slice(0, 7);
    g.set(mk, (g.get(mk) ?? 0) + t.amount);
    groups.set(name, g);
  }
  const back = ([y, m]: [number, number]): [number, number] => (m === 0 ? [y - 1, 11] : [y, m - 1]);
  const cur: [number, number] = [now.getFullYear(), now.getMonth()];
  const out: { merchant: string; monthly: number; months: number }[] = [];
  for (const [merchant, byMonth] of groups) {
    const med = median([...byMonth.values()]);
    const ok = new Set([...byMonth].filter(([, v]) => Math.abs(v - med) <= med * rules.subscriptionTolerance).map(([k]) => k));
    let at: [number, number] | null = ok.has(key(...cur)) ? cur : ok.has(key(...back(cur))) ? back(cur) : null;
    let run = 0;
    while (at && ok.has(key(...at))) {
      run++;
      at = back(at);
    }
    if (run >= rules.subscriptionMinMonths) out.push({ merchant, monthly: med, months: run });
  }
  return out;
}
