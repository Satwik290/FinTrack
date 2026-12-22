export type Status = 'good' | 'watch' | 'act' | 'nodata';
export type PillarId =
  | 'cashflow'
  | 'liquidity'
  | 'debt'
  | 'investing'
  | 'insurance'
  | 'tax-retirement-estate';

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
}
export interface HealthReport {
  score: number | null;
  covered: number;
  total: 6;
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
}

/** Rows as Prisma returns them. Asset, Liability and Insurance money is in cents. */
export interface RawData {
  transactions: { amount: number; type: string; category: string; date: string }[];
  budgets: { category: string; limit: number; period: string }[];
  goals: { name: string; targetAmount: number; currentAmount: number; targetDate: Date | null }[];
  assets: { name: string; type: string; currentValueInCents: number }[];
  liabilities: {
    loanName: string;
    category: string;
    remainingBalanceInCents: number;
    emiInCents: number | null;
    interestRate: number;
  }[];
  stocks: { companyName: string; quantity: number; currentPrice: number }[];
  funds: {
    schemeName: string;
    units: number;
    currentNAV: number;
    isSIP: boolean;
    sipAmount: number | null;
  }[];
  insurance: {
    type: string;
    sumInsured: bigint;
    premiumAmount: bigint;
    frequency: string;
    nextDueDate: Date;
    isActive: boolean;
  }[];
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
  liabilities: { name: string; category: string; balance: number; emi: number; rate: number }[];
  holdings: { name: string; type: 'stock' | 'fund' | 'manual'; value: number }[];
  sipCount: number;
  sipMonthly: number;
  insurance: { type: string; sumInsured: number; premium: number; nextDueDate: Date }[];
}
