import type { TaxRules } from './types';

// SHIPS UNREVIEWED. Every value below is a best-known figure that still needs its official
// source attached and a CA sign-off (see docs/superpowers/specs/tax-rules-review-checklist.md).
// Only the new-regime slabs, rebate, standard deduction and surcharge were seen on incometax.gov.in
// (AY 2026-27 pages); nothing else has been confirmed from an official publication yet.
export const IN_FY2026_27: TaxRules = {
  region: 'IN',
  fy: '2026-27',
  validFrom: '2026-04-01',
  validTo: '2027-03-31',
  reviewed: false,
  regimes: {
    new: {
      slabs: [
        { upTo: 400000, rate: 0 },
        { upTo: 800000, rate: 0.05 },
        { upTo: 1200000, rate: 0.1 },
        { upTo: 1600000, rate: 0.15 },
        { upTo: 2000000, rate: 0.2 },
        { upTo: 2400000, rate: 0.25 },
        { upTo: null, rate: 0.3 },
      ],
      standardDeduction: 75000,
      rebate: { incomeUpTo: 1200000, maxRebate: 60000, marginalRelief: true }, // marginal relief applies in the new regime only; UNVERIFIED
      surcharge: [
        { above: 5000000, rate: 0.1 },
        { above: 10000000, rate: 0.15 },
        { above: 20000000, rate: 0.25 },
      ],
      cess: 0.04,
    },
    old: {
      slabs: [
        { upTo: 250000, rate: 0 },
        { upTo: 500000, rate: 0.05 },
        { upTo: 1000000, rate: 0.2 },
        { upTo: null, rate: 0.3 },
      ],
      standardDeduction: 50000,
      rebate: { incomeUpTo: 500000, maxRebate: 12500 },
      surcharge: [
        { above: 5000000, rate: 0.1 },
        { above: 10000000, rate: 0.15 },
        { above: 20000000, rate: 0.25 },
        { above: 50000000, rate: 0.37 },
      ],
      cess: 0.04,
    },
  },
  deductions: [
    { section: '80C', label: 'PF, PPF, ELSS, life insurance, tuition', limit: 150000, regimes: ['old'] },
    { section: '80D', label: 'Health insurance premium (self and family)', limit: 25000, regimes: ['old'] },
    { section: '80CCD(1B)', label: 'Extra NPS contribution', limit: 50000, regimes: ['old'] },
    { section: '24(b)', label: 'Home loan interest (self-occupied)', limit: 200000, regimes: ['old'] },
  ],
  capitalGains: {
    listedEquity: { longTermAfterDays: 365, shortRate: 0.2, longRate: 0.125, annualExemption: 125000 },
    equityFund: { longTermAfterDays: 365, shortRate: 0.2, longRate: 0.125, annualExemption: 125000 },
    // Debt funds and other assets are taxed at the person's slab; 0.3 is a top-slab simplification.
    debtFund: { longTermAfterDays: 730, shortRate: 0.3, longRate: 0.125, annualExemption: 0 },
    other: { longTermAfterDays: 730, shortRate: 0.3, longRate: 0.125, annualExemption: 0 },
  },
  advanceTax: {
    schedule: [
      { due: '06-15', cumulativePct: 15 },
      { due: '09-15', cumulativePct: 45 },
      { due: '12-15', cumulativePct: 75 },
      { due: '03-15', cumulativePct: 100 },
    ],
    presumptiveSchedule: [{ due: '03-15', cumulativePct: 100 }],
    minimumLiability: 10000,
  },
  depreciation: { computer: 0.4, vehicle: 0.15, furniture: 0.1, software: 0.4 },
  // Product assumptions, not tax law. Team Evatril decides whether users can edit them.
  retirement: { defaultAge: 60, inflation: 0.06, returnRate: 0.1, corpusMultiple: 25 },
  estate: {
    items: [
      { kind: 'will', label: 'Will' },
      { kind: 'bank', label: 'Bank account' },
      { kind: 'mutual-fund', label: 'Mutual fund folio' },
      { kind: 'demat', label: 'Demat account' },
      { kind: 'insurance', label: 'Insurance policy' },
      { kind: 'epf', label: 'EPF / PPF / NPS' },
    ],
    reviewMonths: 24,
    nomineeMinBalance: 0,
  },
};
