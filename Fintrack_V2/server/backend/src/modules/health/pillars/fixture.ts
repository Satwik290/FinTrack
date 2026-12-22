import type { Facts, Pillar } from '../health.types';

/** Test helper: a healthy-looking baseline that each spec overrides. */
export const baseFacts = (over: Partial<Facts> = {}): Facts => ({
  now: new Date(2026, 11, 22),
  region: 'IN',
  completedMonths: 3,
  thin: false,
  avgIncome: 100000,
  avgExpense: 70000,
  currentMonth: { key: '2026-12', income: 0, expense: 0, byCategory: {} },
  categoryAvg3m: {},
  budgets: [],
  goals: [],
  liquid: 0,
  liabilities: [],
  holdings: [],
  sipCount: 0,
  sipMonthly: 0,
  insurance: [],
  profile: null,
  age: null,
  creditScore: null,
  cardUtilisation: null,
  documentKinds: [],
  snapshotAgeDays: null,
  needsExpense: 0,
  buckets: { need: 0, want: 0, saving: 0, unsorted: 0 },
  passiveIncomeAvg: 0,
  subscriptions: [],
  lifestyleGap: null,
  taxProfile: null,
  retirementAccounts: [],
  estateItems: [],
  retirementAge: null,
  annualExpense: 0,
  monthlySaving: 0,
  txns: [],
  ...over,
});

/** No metric or text may ever show NaN or Infinity. */
export const noBadNumbers = (p: Pillar): boolean =>
  !/NaN|Infinity/.test(JSON.stringify(p));
