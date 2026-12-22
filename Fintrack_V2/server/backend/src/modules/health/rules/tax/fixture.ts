import type { TaxRules } from './types';

// Round, obviously fake numbers. For tests only; never a real tax value.
const regime = (std: number) => ({
  slabs: [
    { upTo: 100000, rate: 0 },
    { upTo: 200000, rate: 0.1 },
    { upTo: null, rate: 0.2 },
  ],
  standardDeduction: std,
  rebate: { incomeUpTo: 150000, maxRebate: 5000 },
  surcharge: [] as { above: number; rate: number }[],
  cess: 0,
});

export const FIXTURE_RULES: TaxRules = {
  region: 'IN',
  fy: '2026-27',
  validFrom: '2026-04-01',
  validTo: '2027-03-31',
  reviewed: true,
  regimes: { old: regime(10000), new: regime(20000) },
  deductions: [
    { section: 'A', label: 'Fake saving A', limit: 50000, regimes: ['old'] },
    { section: 'B', label: 'Fake saving B', limit: 20000, regimes: ['old'] },
  ],
  capitalGains: {
    listedEquity: { longTermAfterDays: 365, shortRate: 0.2, longRate: 0.1, annualExemption: 10000 },
    equityFund: { longTermAfterDays: 365, shortRate: 0.2, longRate: 0.1, annualExemption: 10000 },
    debtFund: { longTermAfterDays: 730, shortRate: 0.3, longRate: 0.2, annualExemption: 0 },
    other: { longTermAfterDays: 730, shortRate: 0.3, longRate: 0.2, annualExemption: 0 },
  },
  advanceTax: {
    schedule: [
      { due: '06-15', cumulativePct: 20 },
      { due: '09-15', cumulativePct: 50 },
      { due: '12-15', cumulativePct: 80 },
      { due: '03-15', cumulativePct: 100 },
    ],
    presumptiveSchedule: [{ due: '03-15', cumulativePct: 100 }],
    minimumLiability: 10000,
  },
  depreciation: { computer: 0.4, vehicle: 0.15, furniture: 0.1 },
  retirement: { defaultAge: 60, inflation: 0.06, returnRate: 0.1, corpusMultiple: 25 },
  estate: {
    items: [
      { kind: 'will', label: 'Will' },
      { kind: 'bank', label: 'Bank account' },
    ],
    reviewMonths: 24,
    nomineeMinBalance: 0,
  },
};
