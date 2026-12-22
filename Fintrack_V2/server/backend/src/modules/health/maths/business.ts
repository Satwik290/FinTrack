import type { TaxRules } from '../rules/tax/types';
import { regimeTax } from './regime';

/** Annualises the months present. null with fewer than 3 distinct months of rows. */
export function estimateBusinessTax(
  txns: { type: string; amount: number; date: string }[],
  _today: Date,
  rules: TaxRules,
  regime: 'old' | 'new',
  presumptiveRatePct: number | null,
): { annualProfit: number; tax: number; basis: 'actual' | 'presumptive' } | null {
  const months = new Set(txns.map((t) => t.date.slice(0, 7)));
  if (months.size < 3) return null;
  let income = 0;
  let expense = 0;
  for (const t of txns) {
    if (t.type === 'income') income += t.amount;
    else if (t.type === 'expense') expense += t.amount;
  }
  const f = 12 / months.size;
  const annualIncome = income * f;
  const presumptive = presumptiveRatePct != null;
  const annualProfit = presumptive
    ? (annualIncome * presumptiveRatePct) / 100
    : Math.max(0, annualIncome - expense * f);
  return { annualProfit, tax: regimeTax(rules.regimes[regime], annualProfit).total, basis: presumptive ? 'presumptive' : 'actual' };
}
