import { buildFacts } from './facts';
import type { RawData } from './health.types';

const NOW = new Date(2026, 11, 22); // 22 Dec 2026, local time
const empty = (): RawData => ({
  transactions: [],
  budgets: [],
  goals: [],
  assets: [],
  liabilities: [],
  stocks: [],
  funds: [],
  insurance: [],
});
const tx = (date: string, type: 'income' | 'expense', amount: number, category = 'Food') => ({
  date,
  type,
  amount,
  category,
});

describe('buildFacts', () => {
  it('converts cents and plain units to one unit', () => {
    const raw = empty();
    raw.transactions = [
      tx('2026-10-05', 'income', 12000),
      tx('2026-10-06', 'expense', 450),
      tx('2026-11-05', 'income', 12000),
      tx('2026-11-06', 'expense', 450),
    ];
    raw.assets = [{ name: 'Savings', type: 'Manual', currentValueInCents: 5_000_000 }];
    const f = buildFacts(raw, NOW, 'IN');
    expect(f.liquid).toBe(50000);
    expect(f.avgIncome).toBe(12000);
    expect(f.avgExpense).toBe(450);
    expect(f.thin).toBe(false);
    expect(f.completedMonths).toBe(2);
  });

  it('is thin when under two completed months', () => {
    const raw = empty();
    raw.transactions = [tx('2026-12-02', 'income', 8000), tx('2026-12-03', 'expense', 1000, 'Rent')];
    const f = buildFacts(raw, NOW, 'IN');
    expect(f.completedMonths).toBe(0);
    expect(f.thin).toBe(true);
    expect(f.avgIncome).toBe(8000);
    expect(f.currentMonth.byCategory.Rent).toBe(1000);
  });

  it('turns a yearly budget into a monthly limit', () => {
    const raw = empty();
    raw.budgets = [
      { category: 'Travel', limit: 12000, period: 'yearly' },
      { category: 'Food', limit: 8000, period: 'monthly' },
    ];
    const f = buildFacts(raw, NOW, 'IN');
    expect(f.budgets).toEqual([
      { category: 'Travel', monthlyLimit: 1000 },
      { category: 'Food', monthlyLimit: 8000 },
    ]);
  });

  it('tolerates nulls and bigint and stays JSON-safe', () => {
    const raw = empty();
    raw.liabilities = [
      { loanName: 'Friend', category: 'Personal', remainingBalanceInCents: 100_000, emiInCents: null, interestRate: 0 },
    ];
    raw.goals = [{ name: 'Trip', targetAmount: 50000, currentAmount: 1000, targetDate: null }];
    raw.insurance = [
      {
        type: 'TERM_LIFE',
        sumInsured: 100_000_000n,
        premiumAmount: 1_200_000n,
        frequency: 'Yearly',
        nextDueDate: new Date(2027, 0, 5),
        isActive: true,
      },
    ];
    const f = buildFacts(raw, NOW, 'IN');
    expect(f.liabilities[0].emi).toBe(0);
    expect(f.liabilities[0].balance).toBe(1000);
    expect(f.goals[0].monthsLeft).toBeNull();
    expect(f.insurance[0].sumInsured).toBe(1_000_000);
    expect(() => JSON.stringify(f)).not.toThrow();
  });

  it('excludes inactive insurance', () => {
    const raw = empty();
    raw.insurance = [
      {
        type: 'HEALTH',
        sumInsured: 50_000_000n,
        premiumAmount: 100_000n,
        frequency: 'Yearly',
        nextDueDate: new Date(2027, 5, 1),
        isActive: false,
      },
    ];
    expect(buildFacts(raw, NOW, 'IN').insurance).toEqual([]);
  });

  it('counts SIPs and ignores null SIP amounts', () => {
    const raw = empty();
    raw.funds = [
      { schemeName: 'A', units: 10, currentNAV: 100, isSIP: true, sipAmount: 5000 },
      { schemeName: 'B', units: 5, currentNAV: 200, isSIP: true, sipAmount: null },
      { schemeName: 'C', units: 1, currentNAV: 50, isSIP: false, sipAmount: null },
    ];
    const f = buildFacts(raw, NOW, 'IN');
    expect(f.sipCount).toBe(2);
    expect(f.sipMonthly).toBe(5000);
    expect(f.holdings.filter((h) => h.type === 'fund')).toHaveLength(3);
  });
});
