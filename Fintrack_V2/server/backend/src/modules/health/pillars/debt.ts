import type { Facts, Pillar, Rules, Status } from '../health.types';
import { fmt, pct } from './format';

const base = { id: 'debt', name: 'Debt and credit', advisor: 'CA' } as const;
const RANK: Record<Status, number> = { nodata: 0, good: 1, watch: 2, act: 3 };
const worse = (a: Status, b: Status): Status => (RANK[b] > RANK[a] ? b : a);

export function checkDebt(f: Facts, r: Rules): Pillar {
  const score = f.creditScore?.latest ?? null;
  const scoreStatus: Status =
    score === null ? 'good' : score >= r.scoreBands.good ? 'good' : score >= r.scoreBands.watch ? 'watch' : 'act';
  const scoreMetric = { label: 'Credit score', value: score === null ? 'Not added' : String(score) };
  const addScore = { label: 'Add your credit score', kind: 'open', target: '/settings?tab=records' } as const;

  if (f.liabilities.length === 0 && f.profile?.confirmedNoLoans) {
    return {
      ...base,
      status: scoreStatus,
      headline: 'No loans, nothing to pay down',
      metrics: [scoreMetric],
      next: score === null ? addScore : undefined,
    };
  }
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
  status = worse(status, scoreStatus);
  if (f.cardUtilisation !== null && f.cardUtilisation > r.utilisationWatch) status = worse(status, 'watch');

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
      scoreMetric,
      ...(f.cardUtilisation !== null ? [{ label: 'Card utilisation', value: pct(f.cardUtilisation) }] : []),
    ],
    note,
    next:
      status === 'good'
        ? score === null
          ? addScore
          : undefined
        : { label: 'See your payoff order', kind: 'ask', target: 'Which loan should I pay off first?' },
  };
}
