import type { MonthAgg } from './events.ts';

/** Structural subset of hooks/useTransactions Transaction. */
export interface Txn {
  date: string;
  type: 'income' | 'expense';
  amount: number;
  category: string;
}

export type Range = '1M' | '3M' | '1Y' | 'ALL';

export interface Totals {
  income: number;
  expense: number;
  net: number;
  savingsRate: number;
  prevIncome: number;
  prevExpense: number;
}

const DAY = 86_400_000;
const RANGE_DAYS: Record<Exclude<Range, 'ALL'>, number> = { '1M': 30, '3M': 90, '1Y': 365 };

/** Local calendar date from the YYYY-MM-DD prefix (ignores the time/zone part). */
export function localDate(s: string): Date {
  const [y, m, d] = s.slice(0, 10).split('-').map(Number);
  return new Date(y, m - 1, d);
}

function sum(txns: Txn[], type: Txn['type']): number {
  return txns.filter((t) => t.type === type).reduce((s, t) => s + t.amount, 0);
}

function cutoffFor(range: Exclude<Range, 'ALL'>, now: Date): number {
  return new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime() - RANGE_DAYS[range] * DAY;
}

/** Transactions in the last N days of the range (all of them for ALL). */
export function inRange<T extends Txn>(txns: T[], range: Range, now: Date): T[] {
  if (range === 'ALL') return txns;
  const cutoff = cutoffFor(range, now);
  return txns.filter((t) => localDate(t.date).getTime() > cutoff && localDate(t.date) <= now);
}

export function periodTotals(txns: Txn[], range: Range, now: Date): Totals {
  const cur = inRange(txns, range, now);
  let prev: Txn[] = [];
  if (range !== 'ALL') {
    const cutoff = cutoffFor(range, now);
    const prevCutoff = cutoff - RANGE_DAYS[range] * DAY;
    prev = txns.filter((t) => {
      const d = localDate(t.date).getTime();
      return d > prevCutoff && d <= cutoff;
    });
  }
  const income = sum(cur, 'income');
  const expense = sum(cur, 'expense');
  const net = income - expense;
  return {
    income,
    expense,
    net,
    savingsRate: income > 0 ? (net / income) * 100 : 0,
    prevIncome: sum(prev, 'income'),
    prevExpense: sum(prev, 'expense'),
  };
}

export function budgetUsedPct(limits: number[], expense: number): number | null {
  const total = limits.reduce((s, l) => s + l, 0);
  return total > 0 ? (expense * 100) / total : null;
}

export function monthAggs(txns: Txn[]): MonthAgg[] {
  const map = new Map<string, MonthAgg>();
  for (const t of txns) {
    const key = t.date.slice(0, 7);
    const m = map.get(key) ?? { key, income: 0, byCategory: {} };
    if (t.type === 'income') m.income += t.amount;
    else m.byCategory[t.category] = (m.byCategory[t.category] ?? 0) + t.amount;
    map.set(key, m);
  }
  return [...map.values()].sort((a, b) => a.key.localeCompare(b.key));
}
