import type { LedgerTxn } from './days.ts';

/** Plain substring match on merchant, category and note; a query with a digit also matches amounts by prefix. */
export function searchTxns<T extends LedgerTxn>(txns: T[], query: string): T[] {
  const q = query.trim().toLowerCase();
  if (!q) return txns;
  const num = /\d/.test(q) ? q.replace(/[^0-9.]/g, '') : '';
  return txns.filter(
    (t) =>
      t.merchant.toLowerCase().includes(q) ||
      t.category.toLowerCase().includes(q) ||
      (t.note ?? '').toLowerCase().includes(q) ||
      (num !== '' && (String(t.amount).startsWith(num) || t.amount.toFixed(2).startsWith(num))),
  );
}
