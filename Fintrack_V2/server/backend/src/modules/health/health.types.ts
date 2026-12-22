export type Status = 'good' | 'watch' | 'act' | 'nodata';
export type PillarId =
  | 'cashflow'
  | 'liquidity'
  | 'debt'
  | 'investing'
  | 'insurance'
  | 'tax-retirement-estate'
  | 'habits';

export interface Metric {
  label: string;
  value: string;
}
export interface NextAction {
  label: string;
  kind: 'open' | 'ask';
  target: string;
}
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
  total: number; // pillars in the report (7)
  region: string;
  pillars: Pillar[];
}

/** Region thresholds. Data, not code: add a region by adding a file under rules/. */
export interface Rules {
  region: string;
  emergencyMonthsTarget: number;
  emergencyMonthsMin: number;
  savingsRateTarget: number;
  savingsRateMin: number;
  emiToIncomeLimit: number;
  emiToIncomeWatch: number;
  highInterestRate: number;
  concentrationLimit: number;
  termCoverMultiple: number;
  minCompletedMonths: number;
  shortGoalMonths: number;
  leakGrowth: number;
  dueSoonDays: number;
  scoreRange: { min: number; max: number };
  scoreBands: { good: number; watch: number };
  utilisationWatch: number;
  equityMin: number;
  equityMax: number;
  riskAdjustment: Record<string, number>;
  healthCoverMinimum: number;
  lifestyleGapPoints: number;
  snapshotStaleDays: number;
  subscriptionMinMonths: number;
  subscriptionTolerance: number;
  driftWatch: number;
  needsShareWatch: number;
  budgetSplit: { need: number; want: number; saving: number };
}

/** Rows as Prisma returns them. Asset, Liability and Insurance money is in cents. */
export interface RawData {
  transactions: { amount: number; type: string; category: string; date: string; merchant?: string; stream?: string | null }[];
  budgets: { category: string; limit: number; period: string }[];
  goals: { name: string; targetAmount: number; currentAmount: number; targetDate: Date | null }[];
  assets: { name: string; type: string; currentValueInCents: number; isLiquid?: boolean | null }[];
  liabilities: {
    loanName: string;
    category: string;
    remainingBalanceInCents: number;
    emiInCents: number | null;
    interestRate: number;
    creditLimitInCents?: number | null;
  }[];
  stocks: { exchange?: string; companyName: string; quantity: number; currentPrice: number; avgBuyPrice?: number; createdAt?: Date }[];
  funds: {
    schemeName: string;
    units: number;
    currentNAV: number;
    isSIP: boolean;
    sipAmount: number | null;
    category?: string;
    avgNAV?: number;
    investedAt?: string | null;
    createdAt?: Date;
  }[];
  insurance: {
    type: string;
    sumInsured: bigint;
    premiumAmount: bigint;
    frequency: string;
    nextDueDate: Date;
    isActive: boolean;
  }[];
  profile?: RawProfile | null;
  creditScores?: { score: number; bureau: string; recordedAt: Date }[];
  documentNotes?: { kind: string }[];
  snapshotAt?: Date | null;
  taxProfile?: RawTaxProfile | null;
  retirementAccounts?: { type: string; balance: number; monthlyContribution: number | null }[];
  estateItems?: { kind: string; hasNominee: boolean; lastReviewed: Date | null }[];
}

export interface RawTaxProfile {
  regime: string | null;
  grossAnnualIncome: number | null;
  deductionsDeclared: unknown;
  presumptive: boolean;
  presumptiveRate: number | null;
  financialYear: string;
}

export interface RawProfile {
  birthYear: number | null;
  riskProfile: string | null;
  incomeType: string | null;
  dependents: number | null;
  retirementAge?: number | null;
  region: string;
  confirmedNoLoans: boolean;
  confirmedNoInsurance: boolean;
}

/** Everything the checks need, in major currency units. No cents past this point. */
export interface Facts {
  now: Date;
  region: string;
  completedMonths: number;
  thin: boolean;
  avgIncome: number;
  avgExpense: number;
  currentMonth: {
    key: string;
    income: number;
    expense: number;
    byCategory: Record<string, number>;
  };
  categoryAvg3m: Record<string, number>;
  budgets: { category: string; monthlyLimit: number }[];
  goals: { name: string; targetAmount: number; currentAmount: number; monthsLeft: number | null }[];
  liquid: number;
  liabilities: { name: string; category: string; balance: number; emi: number; rate: number; limit?: number | null }[];
  holdings: {
    name: string;
    type: 'stock' | 'fund' | 'manual';
    value: number;
    assetClass?: 'equity' | 'debt' | 'other';
    acquiredAt?: Date | null;
    cost?: number;
    listed?: boolean; // false for foreign shares and crypto
  }[];
  sipCount: number;
  sipMonthly: number;
  insurance: { type: string; sumInsured: number; premium: number; nextDueDate: Date }[];
  profile: RawProfile | null;
  age: number | null;
  creditScore: { latest: number; bureau: string } | null;
  cardUtilisation: number | null;
  documentKinds: string[];
  snapshotAgeDays: number | null;
  needsExpense: number;
  buckets: { need: number; want: number; saving: number; unsorted: number };
  passiveIncomeAvg: number;
  subscriptions: { merchant: string; monthly: number; months: number }[];
  lifestyleGap: number | null;
  taxProfile: RawTaxProfile | null;
  retirementAccounts: { type: string; balance: number; monthlyContribution: number }[];
  estateItems: { kind: string; hasNominee: boolean; lastReviewed: Date | null }[];
  retirementAge: number | null;
  annualExpense: number;
  monthlySaving: number;
  txns: { type: string; amount: number; date: string; category: string }[];
}
