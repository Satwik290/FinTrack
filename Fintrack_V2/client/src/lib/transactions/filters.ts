import { inRange, type Range } from '../dashboard/period.ts';
import type { LedgerTxn } from './days.ts';

export type Kind = 'all' | 'expense' | 'income';

export const RANGE_LABEL: Record<Range, string> = {
  '1M': 'Last 30 days',
  '3M': 'Last 3 months',
  '1Y': 'Last 12 months',
  ALL: 'All time',
};

export function applyFilters<T extends LedgerTxn>(txns: T[], f: { range: Range; kind: Kind; category: string | null; now: Date }): T[] {
  return inRange(txns, f.range, f.now).filter((t) => (f.kind === 'all' || t.type === f.kind) && (!f.category || t.category === f.category));
}

/** Categories, most payments first, ties by name. */
export function categoriesByUse(txns: LedgerTxn[]): string[] {
  const n = new Map<string, number>();
  for (const t of txns) n.set(t.category, (n.get(t.category) ?? 0) + 1);
  return [...n.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).map(([c]) => c);
}
