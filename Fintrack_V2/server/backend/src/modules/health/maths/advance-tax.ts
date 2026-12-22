import type { TaxRules } from '../rules/tax/types';

export interface AdvanceTaxPlan {
  applicable: boolean;
  overdue: { due: string; amount: number } | null;
  next: { due: string; amount: number } | null;
  schedule: { due: string; cumulativePct: number; cumulativeAmount: number }[];
}

/** Financial year containing `today` starts 1 April. Due MM-DD months Jan-Mar fall in the following calendar year. */
export function advanceTaxPlan(
  rules: TaxRules,
  estimatedTax: number,
  paidSoFar: number,
  today: Date,
  presumptive: boolean,
): AdvanceTaxPlan {
  const tax = Math.max(0, estimatedTax || 0);
  const paid = Math.max(0, paidSoFar || 0);
  const sched = presumptive ? rules.advanceTax.presumptiveSchedule : rules.advanceTax.schedule;
  const fyStart = today.getUTCMonth() >= 3 ? today.getUTCFullYear() : today.getUTCFullYear() - 1;
  const schedule = sched.map((s) => ({ ...s, cumulativeAmount: (tax * s.cumulativePct) / 100 }));
  if (tax < rules.advanceTax.minimumLiability) return { applicable: false, overdue: null, next: null, schedule };
  const day = today.toISOString().slice(0, 10);
  const full = (due: string) => `${Number(due.slice(0, 2)) >= 4 ? fyStart : fyStart + 1}-${due}`;
  let overdue: AdvanceTaxPlan['overdue'] = null;
  let next: AdvanceTaxPlan['next'] = null;
  for (const s of schedule) {
    const amount = Math.max(0, s.cumulativeAmount - paid);
    if (full(s.due) < day) {
      if (amount > 0) overdue = { due: s.due, amount }; // latest missed instalment wins
    } else if (!next) next = { due: s.due, amount };
  }
  return { applicable: true, overdue, next, schedule };
}
