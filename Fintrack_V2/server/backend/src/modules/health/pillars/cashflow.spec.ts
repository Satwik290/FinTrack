import { checkCashflow } from './cashflow';
import { baseFacts, noBadNumbers } from './fixture';
import { IN } from '../rules/IN';

describe('checkCashflow', () => {
  it('is good at 25% savings rate', () => {
    const p = checkCashflow(baseFacts({ avgExpense: 75000 }), IN);
    expect(p.status).toBe('good');
    expect(p.advisor).toBe('CA');
    expect(p.id).toBe('cashflow');
    expect(p.metrics.find((m) => m.label === 'Savings rate')?.value).toBe('25%');
  });

  it('is watch at 12% savings rate', () => {
    expect(checkCashflow(baseFacts({ avgExpense: 88000 }), IN).status).toBe('watch');
  });

  it('is act at 3% savings rate', () => {
    expect(checkCashflow(baseFacts({ avgExpense: 97000 }), IN).status).toBe('act');
  });

  it('is nodata when history is thin', () => {
    const p = checkCashflow(baseFacts({ thin: true, completedMonths: 0 }), IN);
    expect(p.status).toBe('nodata');
    expect(p.note).toMatch(/keep logging/i);
  });

  it('is nodata when income is zero, with no NaN anywhere', () => {
    const p = checkCashflow(baseFacts({ avgIncome: 0, avgExpense: 5000 }), IN);
    expect(p.status).toBe('nodata');
    expect(p.dataNeeded?.length).toBeGreaterThan(0);
    expect(noBadNumbers(p)).toBe(true);
  });

  it('is watch when a budget is overspent even at 30% savings', () => {
    const p = checkCashflow(
      baseFacts({
        avgExpense: 70000,
        budgets: [{ category: 'Food', monthlyLimit: 5000 }],
        currentMonth: { key: '2026-12', income: 0, expense: 6000, byCategory: { Food: 6000 } },
      }),
      IN,
    );
    expect(p.status).toBe('watch');
    expect(p.metrics.find((m) => m.label === 'Budgets over limit')?.value).toBe('1');
  });

  it('names a leak category growing 30% over its 3-month average', () => {
    const p = checkCashflow(
      baseFacts({
        categoryAvg3m: { Dining: 2000 },
        currentMonth: { key: '2026-12', income: 0, expense: 3000, byCategory: { Dining: 3000 } },
      }),
      IN,
    );
    expect(p.note).toContain('Dining');
  });
});

describe('checkCashflow capture additions', () => {
  const sorted = { need: 55000, want: 28000, saving: 17000, unsorted: 0 };
  it('adds a needs / wants / savings metric as shares of income', () => {
    const p = checkCashflow(baseFacts({ avgExpense: 75000, buckets: sorted }), IN);
    expect(p.metrics.find((m) => m.label === 'Needs / wants / savings')?.value).toBe('55 / 28 / 17');
  });
  it('needs share above 60% caps status at watch even at 25% savings', () => {
    const p = checkCashflow(baseFacts({ avgExpense: 75000, buckets: { need: 65000, want: 5000, saving: 5000, unsorted: 0 } }), IN);
    expect(p.status).toBe('watch');
  });
  it('reports passive share of income when above zero', () => {
    const p = checkCashflow(baseFacts({ avgExpense: 75000, passiveIncomeAvg: 10000 }), IN);
    expect(p.metrics.find((m) => m.label === 'Passive income')?.value).toBe('10%');
  });
  it('lists subscriptions with a yearly total in the note', () => {
    const p = checkCashflow(baseFacts({ avgExpense: 75000, subscriptions: [{ merchant: 'netflix', monthly: 500, months: 3 }] }), IN);
    expect(p.note).toMatch(/subscriptions/i);
    expect(p.note).toMatch(/6,000/);
  });
  it('adds the lifestyle note when the gap is at least 5 points', () => {
    expect(checkCashflow(baseFacts({ avgExpense: 75000, lifestyleGap: 15 }), IN).note).toMatch(/spending has grown faster/i);
    expect(checkCashflow(baseFacts({ avgExpense: 75000, lifestyleGap: 2 }), IN).note ?? '').not.toMatch(/faster/i);
  });
  it('says so when more than 30% of spending is unsorted, without changing status', () => {
    const p = checkCashflow(baseFacts({ avgExpense: 75000, buckets: { need: 10000, want: 0, saving: 0, unsorted: 65000 } }), IN);
    expect(p.note).toMatch(/not sorted/i);
    expect(p.status).toBe('good');
  });
});
