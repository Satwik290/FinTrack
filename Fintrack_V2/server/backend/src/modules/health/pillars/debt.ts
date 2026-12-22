import type { Facts, Pillar, Rules, Status } from '../health.types';
import { fmt, pct } from './format';

const base = { id: 'debt', name: 'Debt and credit', advisor: 'CA' } as const;

export function checkDebt(f: Facts, r: Rules): Pillar {
  if (f.liabilities.length === 0) {
    // No rows can mean "no debt" or "not entered yet". I cannot tell, so I do not judge.
    return {
      ...base,
      status: 'nodata',
      headline: 'No loans recorded yet',
      metrics: [],
      note: 'If you have loans or card balances, add them under Wealth. If you have none, there is nothing to do here.',
      dataNeeded: ['Loans or card balances under Wealth, if you have any'],
    };
  }

  const totalEmi = f.liabilities.reduce((s, l) => s + l.emi, 0);
  const totalBal = f.liabilities.reduce((s, l) => s + l.balance, 0);
  const highBal = f.liabilities.filter((l) => l.rate >= r.highInterestRate).reduce((s, l) => s + l.balance, 0);
  const highShare = totalBal > 0 ? highBal / totalBal : 0;
  // A partial month of income would make the ratio meaningless, so thin history uses the rate check only.
  const ratio = f.avgIncome > 0 && !f.thin ? totalEmi / f.avgIncome : null;

  let status: Status = 'good';
  if (ratio !== null) {
    status = ratio > r.emiToIncomeLimit ? 'act' : ratio > r.emiToIncomeWatch ? 'watch' : 'good';
  }
  if (highBal > 0 && status === 'good') status = 'watch';

  const order = [...f.liabilities].sort((a, b) => b.rate - a.rate || a.balance - b.balance);
  const smallest = [...f.liabilities].sort((a, b) => a.balance - b.balance)[0];
  const note =
    f.liabilities.length > 1
      ? `Pay extra on loans in this order: ${order.map((l) => `${l.name} (${l.rate}%)`).join(', ')}. ` +
        `Smallest balance first would start with ${smallest.name}.`
      : undefined;

  return {
    ...base,
    status,
    headline: ratio !== null ? `Loan payments take ${pct(ratio)} of your income` : `You owe ${fmt(totalBal)} in total`,
    metrics: [
      { label: 'EMI-to-income', value: ratio !== null ? pct(ratio) : 'n/a' },
      { label: 'High-interest balance', value: pct(highShare) },
      { label: 'Total owed', value: fmt(totalBal) },
    ],
    note,
    next:
      status === 'good'
        ? undefined
        : { label: 'See your payoff order', kind: 'ask', target: 'Which loan should I pay off first?' },
  };
}
