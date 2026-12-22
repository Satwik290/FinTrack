import type { RegimeRules, TaxRules } from '../rules/tax/types';

const n = (x: unknown) => (typeof x === 'number' && Number.isFinite(x) ? x : 0);

export function regimeTax(r: RegimeRules, taxableIncome: number): { tax: number; cess: number; total: number } {
  const income = Math.max(0, n(taxableIncome));
  let tax = 0;
  let prev = 0;
  for (const s of r.slabs) {
    const top = s.upTo ?? Infinity;
    if (income > prev) tax += (Math.min(income, top) - prev) * s.rate;
    prev = top;
    if (income <= top) break;
  }
  if (r.rebate && income <= r.rebate.incomeUpTo) tax = Math.max(0, tax - r.rebate.maxRebate);
  // Marginal relief: just above the rebate limit, tax never exceeds the income above the limit.
  else if (r.rebate?.marginalRelief && income > r.rebate.incomeUpTo) tax = Math.min(tax, income - r.rebate.incomeUpTo);
  // Highest surcharge band whose threshold the income exceeds; no marginal relief.
  const band = [...r.surcharge].sort((a, b) => b.above - a.above).find((b) => income > b.above);
  if (band) tax += tax * band.rate;
  const cess = tax * r.cess;
  return { tax, cess, total: tax + cess };
}

export function taxableFor(
  regime: 'old' | 'new',
  rules: TaxRules,
  gross: number,
  deductions: Record<string, number> = {},
): number {
  let t = n(gross) - rules.regimes[regime].standardDeduction;
  if (regime === 'old') {
    for (const d of rules.deductions) {
      if (d.regimes.includes('old')) t -= Math.min(Math.max(0, n(deductions[d.section])), d.limit);
    }
  }
  return Math.max(0, t);
}

export function compareRegimes(rules: TaxRules, gross: number, deductions: Record<string, number> = {}) {
  const old = regimeTax(rules.regimes.old, taxableFor('old', rules, gross, deductions)).total;
  const nw = regimeTax(rules.regimes.new, taxableFor('new', rules, gross, deductions)).total;
  return { old, new: nw, best: (old < nw ? 'old' : 'new') as 'old' | 'new', saving: Math.abs(old - nw) };
}

export function deductionHeadroom(rules: TaxRules, declared: Record<string, number> = {}) {
  return rules.deductions
    .filter((d) => d.regimes.includes('old'))
    .map((d) => {
      const used = Math.min(Math.max(0, n(declared[d.section])), d.limit);
      return { section: d.section, label: d.label, limit: d.limit, used, left: Math.max(0, d.limit - used) };
    });
}
