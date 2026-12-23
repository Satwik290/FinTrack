import type { Liability } from '../../hooks/usewealth.ts';
import { addMonths, loanView } from './payoff.ts';

export interface PayoffLine {
  points: { year: number; balance: number }[];
  clears: { id: string; name: string; on: Date }[];
  left: { id: string; name: string; why: 'no-emi' | 'never' }[];
}

/** What is owed at each yearly step from today until every loan with a working EMI is clear. */
export function payoffLine(loans: Liability[], today: Date): PayoffLine {
  const out: PayoffLine = { points: [], clears: [], left: [] };
  const live: { balance: number; r: number; emi: number }[] = [];
  let months = 0;
  for (const l of loans) {
    const v = loanView(l, today);
    if (v.balance <= 0) continue;
    if (!v.emi || !v.base) { out.left.push({ id: l.id, name: l.loanName, why: v.emi ? 'never' : 'no-emi' }); continue; }
    live.push({ balance: v.balance, r: l.interestRate / 1200, emi: v.emi });
    months = Math.max(months, v.base.months);
    out.clears.push({ id: l.id, name: l.loanName, on: v.freeOn! });
  }
  if (!live.length) return out;
  out.clears.sort((a, b) => +a.on - +b.on);
  const total = () => live.reduce((s, l) => s + l.balance, 0);
  out.points.push({ year: today.getFullYear(), balance: total() });
  for (let m = 1; m <= Math.ceil(months / 12) * 12; m++) {
    for (const l of live) l.balance = Math.max(0, l.balance * (1 + l.r) - l.emi);
    if (m % 12 === 0) out.points.push({ year: addMonths(today, m).getFullYear(), balance: m >= months ? 0 : total() });
  }
  return out;
}
