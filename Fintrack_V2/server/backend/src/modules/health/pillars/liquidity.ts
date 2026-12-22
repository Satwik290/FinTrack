import type { Facts, Pillar, Rules, Status } from '../health.types';
import { fmt, months } from './format';
import { bucketTotal, isSorted } from '../derive/buckets';

const base = { id: 'liquidity', name: 'Saving and liquidity', advisor: 'CFA' } as const;

export function checkLiquidity(f: Facts, r: Rules): Pillar {
  if (f.thin || f.avgExpense <= 0) {
    return {
      ...base,
      status: 'nodata',
      headline: 'Not enough history to judge yet',
      metrics: [],
      note: 'Keep logging your expenses so I can work out your monthly needs.',
      dataNeeded: ['Expense transactions for two full months', 'Savings and cash accounts under Wealth'],
    };
  }

  if (f.liquid <= 0) {
    return {
      ...base,
      status: 'nodata',
      headline: 'No savings or cash recorded yet',
      metrics: [],
      note: 'Add your savings and cash accounts under Wealth so I can count your months of cover.',
      dataNeeded: ['Savings or cash accounts under Wealth'],
    };
  }

  const useNeeds = isSorted(f.buckets) && f.needsExpense > 0;
  const monthly = useNeeds ? f.needsExpense : f.avgExpense;
  const covered = f.liquid / monthly;
  const status: Status =
    covered >= r.emergencyMonthsTarget ? 'good' : covered >= r.emergencyMonthsMin ? 'watch' : 'act';

  const basis = useNeeds
    ? 'Counted against your essential spending (needs) only.'
    : bucketTotal(f.buckets) > 0
      ? 'Counted against all your spending because most categories are not sorted yet.'
      : undefined;
  const short = f.goals.filter((g) => g.monthsLeft !== null && g.monthsLeft <= r.shortGoalMonths);
  return {
    ...base,
    status,
    headline: `About ${months(covered)} months of expenses covered`,
    metrics: [
      { label: 'Months covered (estimate)', value: months(covered) },
      { label: 'Cash estimate', value: fmt(f.liquid) },
      { label: 'Target', value: `${r.emergencyMonthsTarget} months` },
    ],
    note:
      [
        short.length > 0
          ? `Keep money for these goals out of market risk: ${short.map((g) => `${g.name} (${g.monthsLeft} months)`).join(', ')}.`
          : undefined,
        basis,
      ]
        .filter(Boolean)
        .join(' ') || undefined,
    next:
      status === 'good'
        ? undefined
        : { label: 'Build your emergency fund', kind: 'open', target: '/goals' },
  };
}
