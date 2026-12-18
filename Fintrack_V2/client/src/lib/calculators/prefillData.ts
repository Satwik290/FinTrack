export interface TxLike { type: 'income' | 'expense'; amount: number; date: string }

/** Average expense per calendar month over the 3 full months before `now`'s month; months without expenses are skipped. */
export function averageMonthlyExpense(txs: TxLike[], now: Date): number | undefined {
  const idx = (y: number, m: number) => y * 12 + m;
  const cur = idx(now.getFullYear(), now.getMonth());
  const byMonth = new Map<number, number>();
  for (const t of txs) {
    if (t.type !== 'expense') continue;
    const d = new Date(t.date);
    const k = idx(d.getFullYear(), d.getMonth());
    if (Number.isNaN(k) || k >= cur || k < cur - 3) continue;
    byMonth.set(k, (byMonth.get(k) ?? 0) + t.amount);
  }
  if (!byMonth.size) return undefined;
  return [...byMonth.values()].reduce((a, b) => a + b, 0) / byMonth.size;
}
