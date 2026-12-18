import { localDate, type Txn } from '../dashboard/period.ts';

export type LedgerTxn = Txn & { id: string; merchant: string; note?: string };

export interface Day<T extends LedgerTxn = LedgerTxn> {
  key: string; // YYYY-MM-DD
  spend: number;
  income: number;
  txns: T[];
}

/** Local-day buckets, newest day first; input order is kept inside a day. */
export function groupByDay<T extends LedgerTxn>(txns: T[]): Day<T>[] {
  const map = new Map<string, Day<T>>();
  for (const t of txns) {
    const key = t.date.slice(0, 10);
    const d = map.get(key) ?? { key, spend: 0, income: 0, txns: [] };
    if (t.type === 'income') d.income += t.amount;
    else d.spend += t.amount;
    d.txns.push(t);
    map.set(key, d);
  }
  return [...map.values()].sort((a, b) => b.key.localeCompare(a.key));
}

export function dayLabel(key: string, now: Date, locale?: string): { name: string; sub: string } {
  const d = localDate(key);
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const diff = Math.round((today.getTime() - d.getTime()) / 86_400_000);
  const fmt = (o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat(locale, o).format(d);
  if (diff === 0) return { name: 'Today', sub: fmt({ weekday: 'short', day: 'numeric', month: 'short' }) };
  if (diff === 1) return { name: 'Yesterday', sub: fmt({ weekday: 'short', day: 'numeric', month: 'short' }) };
  if (diff >= 2 && diff <= 6) return { name: fmt({ weekday: 'long' }), sub: fmt({ day: 'numeric', month: 'short' }) };
  const year = d.getFullYear() === now.getFullYear() ? {} : { year: 'numeric' as const };
  return { name: fmt({ weekday: 'short', day: 'numeric', month: 'short', ...year }), sub: '' };
}
