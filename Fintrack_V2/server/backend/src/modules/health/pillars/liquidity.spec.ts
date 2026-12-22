import { checkLiquidity } from './liquidity';
import { baseFacts, noBadNumbers } from './fixture';
import { IN } from '../rules/IN';

describe('checkLiquidity', () => {
  it('is good at 7 months', () => {
    const p = checkLiquidity(baseFacts({ avgExpense: 50000, liquid: 350000 }), IN);
    expect(p.status).toBe('good');
    expect(p.advisor).toBe('CFA');
    expect(p.id).toBe('liquidity');
  });

  it('is watch at 4 months', () => {
    expect(checkLiquidity(baseFacts({ avgExpense: 50000, liquid: 200000 }), IN).status).toBe('watch');
  });

  it('is act at 1 month', () => {
    expect(checkLiquidity(baseFacts({ avgExpense: 50000, liquid: 50000 }), IN).status).toBe('act');
  });

  it('is nodata when expenses are zero', () => {
    const p = checkLiquidity(baseFacts({ avgExpense: 0, liquid: 10000 }), IN);
    expect(p.status).toBe('nodata');
    expect(noBadNumbers(p)).toBe(true);
  });

  it('is nodata when no savings or cash is recorded, not "0 months"', () => {
    const p = checkLiquidity(baseFacts({ avgExpense: 50000, liquid: 0 }), IN);
    expect(p.status).toBe('nodata');
    expect(JSON.stringify(p)).not.toMatch(/About 0 months/);
    expect(p.dataNeeded?.join(' ')).toMatch(/savings/i);
  });

  it('is nodata when history is thin', () => {
    expect(checkLiquidity(baseFacts({ thin: true }), IN).status).toBe('nodata');
  });

  it('lists goals due within 24 months as keep-out-of-market-risk', () => {
    const p = checkLiquidity(
      baseFacts({
        avgExpense: 50000,
        liquid: 350000,
        goals: [
          { name: 'Trip', targetAmount: 50000, currentAmount: 0, monthsLeft: 10 },
          { name: 'Retire', targetAmount: 9e6, currentAmount: 0, monthsLeft: 200 },
          { name: 'Undated', targetAmount: 1000, currentAmount: 0, monthsLeft: null },
        ],
      }),
      IN,
    );
    expect(p.note).toContain('Trip');
    expect(p.note).not.toContain('Retire');
    expect(p.note).not.toContain('Undated');
  });

  it('labels the cash figure as an estimate', () => {
    const p = checkLiquidity(baseFacts({ avgExpense: 50000, liquid: 350000 }), IN);
    expect(p.metrics.some((m) => /estimate/i.test(m.label))).toBe(true);
  });
});

describe('checkLiquidity needs-only', () => {
  const sorted = { need: 35000, want: 25000, saving: 10000, unsorted: 0 };
  it('uses needs-only expenses when buckets are sorted', () => {
    const p = checkLiquidity(baseFacts({ avgExpense: 70000, needsExpense: 35000, buckets: sorted, liquid: 210000 }), IN);
    expect(p.status).toBe('good'); // 6 months of needs, only 3 of all spend
    expect(p.note ?? '').toMatch(/essential/i);
  });
  it('falls back to all expenses and says so when nothing is sorted', () => {
    const p = checkLiquidity(baseFacts({ avgExpense: 70000, liquid: 210000, buckets: { need: 0, want: 0, saving: 0, unsorted: 70000 } }), IN);
    expect(p.status).toBe('watch');
    expect(p.note ?? '').toMatch(/all your spending/i);
  });
});
