import type { Facts, Pillar, Rules, Status } from '../health.types';
import { fmt, pct } from './format';
import { bucketTotal, isSorted } from '../derive/buckets';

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

  const sortedSplit = isSorted(f.buckets);
  const needsShare = sortedSplit ? f.buckets.need / f.avgIncome : 0;
  if (needsShare > r.needsShareWatch && status === 'good') status = 'watch';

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

  const notes: string[] = [];
  if (leak) notes.push(`${leak.cat} is up ${pct(leak.growth)} on your 3-month average.`);
  if (f.subscriptions.length > 0) {
    const yearly = f.subscriptions.reduce((s, x) => s + x.monthly * 12, 0);
    notes.push(`Your subscriptions cost about ${fmt(yearly)} a year (${f.subscriptions.map((s) => s.merchant).join(', ')}).`);
  }
  if (f.lifestyleGap != null && f.lifestyleGap >= r.lifestyleGapPoints) {
    notes.push(`Your spending has grown faster than your income, by about ${Math.round(f.lifestyleGap)} points over the year.`);
  }
  const total = bucketTotal(f.buckets);
  if (total > 0 && f.buckets.unsorted / total > 0.3) {
    notes.push(`${pct(f.buckets.unsorted / total)} of your spending is not sorted into needs or wants yet.`);
  }

  const metrics = [
    { label: 'Savings rate', value: pct(rate) },
    { label: 'Budgets over limit', value: String(over.length) },
    { label: 'Average monthly spend', value: fmt(f.avgExpense) },
  ];
  if (sortedSplit) {
    const share = (n: number) => String(Math.round((n / f.avgIncome) * 100));
    metrics.push({ label: 'Needs / wants / savings', value: `${share(f.buckets.need)} / ${share(f.buckets.want)} / ${share(f.buckets.saving)}` });
  }
  if (f.passiveIncomeAvg > 0) metrics.push({ label: 'Passive income', value: pct(f.passiveIncomeAvg / f.avgIncome) });

  return {
    ...base,
    status,
    headline: rate >= 0 ? `You keep ${pct(rate)} of what you earn` : 'You are spending more than you earn',
    metrics,
    note: notes.length ? notes.join(' ') : undefined,
    next:
      status === 'good'
        ? { label: 'Put the extra into a goal', kind: 'open', target: '/goals' }
        : { label: 'Review your budgets', kind: 'open', target: '/budget' },
  };
}
