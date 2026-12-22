// Mirrors server/backend/src/modules/health/health.types.ts (response of GET /health).
export type Status = 'good' | 'watch' | 'act' | 'nodata';
export type PillarId = 'cashflow' | 'liquidity' | 'debt' | 'investing' | 'insurance' | 'tax-retirement-estate' | 'habits';

export interface Metric { label: string; value: string }
export interface NextAction { label: string; kind: 'open' | 'ask'; target: string }
export interface Pillar {
  id: PillarId;
  name: string;
  advisor: 'CA' | 'CFA';
  status: Status;
  headline: string;
  metrics: Metric[];
  next?: NextAction;
  note?: string;
  dataNeeded?: string[];
  sections?: Section[];
}
export interface Section {
  id: 'tax' | 'retirement' | 'estate';
  title: string;
  status: Status;
  headline: string;
  metrics: Metric[];
  note?: string;
  next?: NextAction;
  dataNeeded?: string[];
}
export interface HealthReport {
  score: number | null;
  covered: number;
  total: number;
  region: string;
  pillars: Pillar[];
}

export interface Profile {
  birthYear: number | null;
  riskProfile: 'conservative' | 'balanced' | 'growth' | null;
  incomeType: 'salaried' | 'self_employed' | 'business' | null;
  dependents: number | null;
  retirementAge?: number | null;
  region: string;
  currency: string;
  confirmedNoLoans: boolean;
  confirmedNoInsurance: boolean;
}
export interface CreditScore { id: string; score: number; bureau: string; recordedAt: string }
export interface DocumentNote { id: string; kind: string; location: string }

export interface TaxProfile {
  regime: 'old' | 'new' | null;
  grossAnnualIncome: number | null;
  deductionsDeclared: Record<string, number> | null;
  presumptive: boolean;
  presumptiveRate: number | null;
  financialYear: string;
}
export interface RetirementAccount { id: string; type: 'EPF' | 'PPF' | 'NPS' | 'OTHER'; balance: number; monthlyContribution: number | null }
export interface EstateItem { id: string; kind: string; label: string; hasNominee: boolean; nomineeName: string | null; lastReviewed: string | null }
