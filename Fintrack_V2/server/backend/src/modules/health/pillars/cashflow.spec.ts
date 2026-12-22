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
