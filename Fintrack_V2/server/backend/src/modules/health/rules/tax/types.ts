export interface Slab { upTo: number | null; rate: number }
export interface RegimeRules {
  slabs: Slab[];
  standardDeduction: number;
  rebate: { incomeUpTo: number; maxRebate: number; marginalRelief?: boolean } | null;
  surcharge: { above: number; rate: number }[];
  cess: number;
}
export type GainClass = 'listedEquity' | 'equityFund' | 'debtFund' | 'other';
export interface TaxRules {
  region: string;
  fy: string;
  validFrom: string; // YYYY-MM-DD
  validTo: string;
  reviewed: boolean;
  regimes: { old: RegimeRules; new: RegimeRules };
  deductions: { section: string; label: string; limit: number; regimes: ('old' | 'new')[] }[];
  capitalGains: Record<GainClass, { longTermAfterDays: number; shortRate: number; longRate: number; annualExemption: number }>;
  advanceTax: {
    schedule: { due: string; cumulativePct: number }[]; // due is MM-DD
    presumptiveSchedule: { due: string; cumulativePct: number }[];
    minimumLiability: number;
  };
  depreciation: Record<string, number>;
  retirement: { defaultAge: number; inflation: number; returnRate: number; corpusMultiple: number };
  estate: { items: { kind: string; label: string }[]; reviewMonths: number; nomineeMinBalance: number };
}
export type RulesResult = { rules: TaxRules } | { reason: 'region' | 'expired' | 'unreviewed' };
