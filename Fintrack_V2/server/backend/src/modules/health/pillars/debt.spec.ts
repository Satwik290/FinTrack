import { checkDebt } from './debt';
import { baseFacts, noBadNumbers } from './fixture';
import { IN } from '../rules/IN';

const loan = (name: string, balance: number, emi: number, rate: number) => ({
  name,
  category: 'Other',
  balance,
  emi,
  rate,
});

describe('checkDebt', () => {
  it('no loans recorded is good, with a note to add loans', () => {
    const p = checkDebt(baseFacts(), IN);
    expect(p.status).toBe('good');
    expect(p.advisor).toBe('CA');
    expect(p.id).toBe('debt');
    expect(p.note).toMatch(/add them/i);
  });

  it('is good at 15% EMI-to-income', () => {
    const p = checkDebt(baseFacts({ liabilities: [loan('Home', 2_000_000, 15000, 8.5)] }), IN);
    expect(p.status).toBe('good');
    expect(p.metrics.find((m) => m.label === 'EMI-to-income')?.value).toBe('15%');
  });

  it('is watch at 35%', () => {
    expect(checkDebt(baseFacts({ liabilities: [loan('Car', 500_000, 35000, 9)] }), IN).status).toBe('watch');
  });

  it('is act at 45%', () => {
    expect(checkDebt(baseFacts({ liabilities: [loan('Car', 500_000, 45000, 9)] }), IN).status).toBe('act');
  });

  it('a high-interest balance makes it at least watch', () => {
    const p = checkDebt(baseFacts({ liabilities: [loan('Card', 80000, 10000, 18)] }), IN);
    expect(p.status).toBe('watch');
  });

  it('lists payoff order highest rate first and names the smallest-balance alternative', () => {
    const p = checkDebt(
      baseFacts({ liabilities: [loan('A', 100000, 5000, 10), loan('B', 50000, 4000, 20)] }),
      IN,
    );
    expect(p.note).toMatch(/B \(20%\).*A \(10%\)/);
    expect(p.note).toMatch(/smallest balance first would start with B/i);
  });

  it('zero income falls back to the rate check with no NaN', () => {
    const p = checkDebt(baseFacts({ avgIncome: 0, liabilities: [loan('Card', 80000, 3000, 18)] }), IN);
    expect(p.status).toBe('watch');
    expect(noBadNumbers(p)).toBe(true);
  });
});
