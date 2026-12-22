import type { Facts, Pillar, Rules, Status } from '../health.types';
import { fmt, pct } from './format';

const base = { id: 'cashflow', name: 'Income and cash flow', advisor: 'CA' } as const;

export function checkCashflow(f: Facts, r: Rules): Pillar {
  if (f.thin) {
    const more = Math.max(1, r.minCompletedMonths - f.completedMonths);
    return {
      ...base,
      status: 'nodata',
      headline: 'Not enough history to judge yet',
      metrics: [],
      note: `Keep logging for ${more} more month${more > 1 ? 's' : ''} so I can judge this fairly.`,
      dataNeeded: ['Income and expense transactions for two full months'],
    };
  }
  if (f.avgIncome <= 0) {
    return {
      ...base,
      status: 'nodata',
      headline: 'Add your income to see this',
      metrics: [],
      dataNeeded: ['Income transactions'],
    };
  }

  const rate = (f.avgIncome - f.avgExpense) / f.avgIncome;
  let status: Status = rate >= r.savingsRateTarget ? 'good' : rate >= r.savingsRateMin ? 'watch' : 'act';

  const over = f.budgets.filter((b) => (f.currentMonth.byCategory[b.category] ?? 0) > b.monthlyLimit);
  if (over.length > 0 && status === 'good') status = 'watch';

  let leak: { cat: string; growth: number } | null = null;
  for (const [cat, spent] of Object.entries(f.currentMonth.byCategory)) {
    const avg = f.categoryAvg3m[cat] ?? 0;
    if (avg > 0 && spent > avg * (1 + r.leakGrowth)) {
      const growth = spent / avg - 1;
      if (!leak || growth > leak.growth) leak = { cat, growth };
    }
  }

  return {
    ...base,
    status,
    headline: rate >= 0 ? `You keep ${pct(rate)} of what you earn` : 'You are spending more than you earn',
    metrics: [
      { label: 'Savings rate', value: pct(rate) },
      { label: 'Budgets over limit', value: String(over.length) },
      { label: 'Average monthly spend', value: fmt(f.avgExpense) },
    ],
    note: leak ? `${leak.cat} is up ${pct(leak.growth)} on your 3-month average.` : undefined,
    next:
      status === 'good'
        ? { label: 'Put the extra into a goal', kind: 'open', target: '/goals' }
        : { label: 'Review your budgets', kind: 'open', target: '/budget' },
  };
}
