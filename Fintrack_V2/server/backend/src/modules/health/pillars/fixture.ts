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
  ...over,
});

/** No metric or text may ever show NaN or Infinity. */
export const noBadNumbers = (p: Pillar): boolean =>
  !/NaN|Infinity/.test(JSON.stringify(p));
