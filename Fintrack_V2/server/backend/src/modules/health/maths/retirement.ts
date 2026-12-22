import type { TaxRules } from '../rules/tax/types';

// Same formula as client/src/lib/calculators/retirement.ts (fv, monthlyFor), with rates as fractions.
const fv = (monthly: number, rate: number, months: number, lump = 0) => {
  if (rate === 0) return monthly * months + lump;
  const r = rate / 12;
  const g = Math.pow(1 + r, months);
  return (monthly * (g - 1)) / r + lump * g;
};

export function retirementPlan(
  i: { age: number | null; retireAge: number | null; annualExpense: number; currentCorpus: number; monthlySaving: number },
  r: TaxRules['retirement'],
): { yearsLeft: number; targetCorpus: number; projectedCorpus: number; paceRatio: number; monthlyGap: number } | null {
  if (i.age == null || !(i.annualExpense > 0)) return null;
  const yearsLeft = Math.max(0, (i.retireAge ?? r.defaultAge) - i.age);
  const months = yearsLeft * 12;
  const targetCorpus = i.annualExpense * Math.pow(1 + r.inflation, yearsLeft) * r.corpusMultiple;
  const corpus = Math.max(0, i.currentCorpus || 0);
  const saving = Math.max(0, i.monthlySaving || 0);
  const projectedCorpus = fv(saving, r.returnRate, months, corpus);
  const need = targetCorpus - fv(0, r.returnRate, months, corpus);
  const perUnit = fv(1, r.returnRate, months) || 1;
  const monthlyGap = need <= 0 || months === 0 ? 0 : Math.max(0, need / perUnit - saving);
  return { yearsLeft, targetCorpus, projectedCorpus, paceRatio: projectedCorpus / targetCorpus, monthlyGap };
}
