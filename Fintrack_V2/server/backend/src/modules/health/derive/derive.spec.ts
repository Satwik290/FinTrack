import { splitBuckets, passiveIncomeAverage } from './buckets';
import { detectSubscriptions } from './subscriptions';
import { lifestyleGap } from './lifestyle';
import { targetEquity, allocationDrift } from './allocation';
import { IN } from '../rules/IN';

const t = (date: string, type: 'income' | 'expense', amount: number, category = 'Food', merchant = 'm', stream?: string) => ({ date, type, amount, category, merchant, stream });

describe('splitBuckets', () => {
  it('averages need/want/saving/unsorted per month', () => {
    const tx = [
      t('2026-10-02', 'expense', 100, 'Groceries'),
      t('2026-10-03', 'expense', 50, 'Dining'),
      t('2026-11-02', 'expense', 300, 'Groceries'),
      t('2026-11-03', 'expense', 40, 'Investment'),
      t('2026-11-04', 'expense', 10, 'Other'),
    ];
    expect(splitBuckets(tx, ['2026-10', '2026-11'])).toEqual({ need: 200, want: 25, saving: 20, unsorted: 5 });
  });
});

describe('passiveIncomeAverage', () => {
  it('stream passive wins, Dividend category counts', () => {
    const tx = [
      t('2026-10-02', 'income', 100, 'Gift', 'x', 'passive'),
      t('2026-11-02', 'income', 60, 'Dividend'),
      t('2026-11-03', 'income', 999, 'Salary', 'x', 'active'),
    ];
    expect(passiveIncomeAverage(tx, ['2026-10', '2026-11'])).toBe(80);
  });
});

describe('detectSubscriptions', () => {
  const now = new Date(2026, 11, 22);
  const rows = (months: string[], amt: (i: number) => number, merchant = 'Netflix') =>
    months.map((m, i) => t(`${m}-05`, 'expense', amt(i), 'Entertainment', merchant));
  it('finds three consecutive months within tolerance', () => {
    const s = detectSubscriptions(rows(['2026-10', '2026-11', '2026-12'], (i) => 500 + i * 5), now, IN);
    expect(s).toEqual([{ merchant: 'netflix', monthly: 505, months: 3 }]);
  });
  it('a missed month breaks the run', () => {
    expect(detectSubscriptions(rows(['2026-09', '2026-10', '2026-12'], () => 500), now, IN)).toEqual([]);
  });
  it('an 11% price change is not matched', () => {
    expect(detectSubscriptions(rows(['2026-10', '2026-11', '2026-12'], (i) => [500, 500, 560][i]), now, IN)).toEqual([]);
  });
  it('same merchant in different case is one group', () => {
    const r = [...rows(['2026-10'], () => 500, 'NETFLIX'), ...rows(['2026-11'], () => 500, ' netflix'), ...rows(['2026-12'], () => 500, 'Netflix')];
    expect(detectSubscriptions(r, now, IN)).toHaveLength(1);
  });
  it('two months is not enough', () => {
    expect(detectSubscriptions(rows(['2026-11', '2026-12'], () => 500), now, IN)).toEqual([]);
  });
});

describe('lifestyleGap', () => {
  const months = ['2026-01', '2026-02', '2026-03', '2026-04', '2026-05', '2026-06'];
  it('expense growth minus income growth in points', () => {
    const tx = months.flatMap((m, i) => [
      t(`${m}-01`, 'income', i < 2 ? 100 : i >= 4 ? 105 : 102),
      t(`${m}-02`, 'expense', i < 2 ? 100 : i >= 4 ? 120 : 110),
    ]);
    expect(lifestyleGap(tx, months)).toBeCloseTo(15);
  });
  it('null with under six months', () => {
    expect(lifestyleGap([], months.slice(0, 5))).toBeNull();
  });
});

describe('targetEquity', () => {
  it('age 30 balanced = 70', () => expect(targetEquity(30, 'balanced', IN)).toBe(70));
  it('age 30 growth clamps to 80', () => expect(targetEquity(30, 'growth', IN)).toBe(80));
  it('age 60 conservative = 25', () => expect(targetEquity(60, 'conservative', IN)).toBe(25));
  it('age 95 conservative clamps to 20', () => expect(targetEquity(95, 'conservative', IN)).toBe(20));
  it('null age or risk returns null', () => {
    expect(targetEquity(null, 'balanced', IN)).toBeNull();
    expect(targetEquity(30, null, IN)).toBeNull();
  });
  it('drift is actual minus target', () => expect(allocationDrift(85, 70)).toBe(15));
});

describe('equityShare ignores homes and cars', () => {
  it('measures over stocks and funds only', () => {
    const { equityShare } = require('./allocation');
    const h = [
      { name: 'House', type: 'manual', value: 10_000_000, assetClass: 'other' },
      { name: 'F', type: 'fund', value: 1_000_000, assetClass: 'equity' },
    ];
    expect(equityShare(h)).toBe(100);
  });
});
