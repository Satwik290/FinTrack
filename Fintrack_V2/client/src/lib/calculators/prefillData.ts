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

export const round2 = (n: number | undefined) => (n === undefined ? undefined : Math.round(n * 100) / 100);

/** Server goals to PrefillData goals; goals without a deadline can't drive a calculator, so they are skipped. */
export function toPrefillGoals(goals: { title: string; target: number; current: number; deadline: string | null }[]) {
  return goals.flatMap((g) => (g.deadline ? [{ title: g.title, target: g.target, current: g.current, deadline: g.deadline }] : []));
}

/** "YYYY-MM-DD" from a date input to the full ISO datetime the goals API requires; undefined if invalid. */
export function dateToIso(date: string): string | undefined {
  const d = new Date(date);
  return date && !Number.isNaN(d.getTime()) ? d.toISOString() : undefined;
}
