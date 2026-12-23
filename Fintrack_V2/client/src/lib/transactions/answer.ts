import { inRange, type Range } from '../dashboard/period.ts';
import type { LedgerTxn } from './days.ts';
import { searchTxns } from './search.ts';

export interface Answer {
  kind: 'spent' | 'earned';
  total: number;
  count: number;
  avg: number;
  topCategory: string | null;
  months: { key: string; total: number }[];
}

const sum = (xs: LedgerTxn[]) => xs.reduce((s, t) => s + t.amount, 0);

/** Totals for the matches inside `range`; the 6-month series covers the matches at any date. */
export function answer(all: LedgerTxn[], range: Range, query: string, now: Date, only?: 'expense' | 'income'): Answer {
  const matches = searchTxns(only ? all.filter((t) => t.type === only) : all, query);
  const inR = inRange(matches, range, now);
  const spend = inR.filter((t) => t.type === 'expense');
  const income = inR.filter((t) => t.type === 'income');
  const kind = only === 'income' || (income.length > 0 && spend.length === 0) ? 'earned' : 'spent';
  const used = kind === 'earned' ? income : spend;
  const total = sum(used);

  const byCat = new Map<string, number>();
  for (const t of spend) byCat.set(t.category, (byCat.get(t.category) ?? 0) + t.amount);
  const topCategory = [...byCat.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))[0]?.[0] ?? null;

  const type = kind === 'earned' ? 'income' : 'expense';
  const months = Array.from({ length: 6 }, (_, i) => {
    const d = new Date(now.getFullYear(), now.getMonth() - (5 - i), 1);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    return { key, total: sum(matches.filter((t) => t.type === type && t.date.slice(0, 7) === key)) };
  });

  return { kind, total, count: used.length, avg: used.length ? total / used.length : 0, topCategory, months };
}

/** Top 10% of spending days that are also at least 3x the median spending day. */
export function heavyDays(days: { key: string; spend: number }[]): Set<string> {
  const spends = days.filter((d) => d.spend > 0).map((d) => d.spend).sort((a, b) => a - b);
  if (spends.length === 0) return new Set();
  const p90 = spends[Math.ceil(0.9 * spends.length) - 1];
  const mid = spends.length >> 1;
  const median = spends.length % 2 ? spends[mid] : (spends[mid - 1] + spends[mid]) / 2;
  return new Set(days.filter((d) => d.spend > 0 && d.spend >= p90 && d.spend >= 3 * median).map((d) => d.key));
}
