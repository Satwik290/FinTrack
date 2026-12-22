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
  it('no loans recorded is nodata, not a verdict on absence', () => {
    const p = checkDebt(baseFacts(), IN);
    expect(p.status).toBe('nodata');
    expect(p.advisor).toBe('CA');
    expect(p.id).toBe('debt');
    expect(p.dataNeeded?.length).toBeGreaterThan(0);
  });

  it('thin history: no EMI-to-income verdict from a partial month', () => {
    const p = checkDebt(
      baseFacts({ thin: true, completedMonths: 0, avgIncome: 5000, liabilities: [loan('Car', 500_000, 30000, 9)] }),
      IN,
    );
    expect(p.status).toBe('good');
    expect(JSON.stringify(p)).not.toMatch(/600%/);
    expect(p.metrics.find((m) => m.label === 'EMI-to-income')?.value).toBe('n/a');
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

describe('checkDebt capture additions', () => {
  const profile = (over = {}) => ({ birthYear: null, riskProfile: null, incomeType: null, dependents: null, region: 'IN', confirmedNoLoans: false, confirmedNoInsurance: false, ...over });
  const small = [loan('Car', 100_000, 5000, 9)];

  it('confirmedNoLoans with no loans is good', () => {
    const p = checkDebt(baseFacts({ profile: profile({ confirmedNoLoans: true }) }), IN);
    expect(p.status).toBe('good');
  });
  it('score bands: 780 good, 720 watch, 650 act', () => {
    const at = (latest: number) => checkDebt(baseFacts({ liabilities: small, creditScore: { latest, bureau: 'CIBIL' } }), IN).status;
    expect(at(780)).toBe('good');
    expect(at(720)).toBe('watch');
    expect(at(650)).toBe('act');
  });
  it('card utilisation of 45% is at least watch', () => {
    const p = checkDebt(baseFacts({ liabilities: small, cardUtilisation: 0.45 }), IN);
    expect(p.status).toBe('watch');
    expect(p.metrics.find((m) => m.label === 'Card utilisation')?.value).toBe('45%');
  });
  it('no score recorded adds an add-your-score action, not a verdict', () => {
    const p = checkDebt(baseFacts({ liabilities: small }), IN);
    expect(p.status).toBe('good');
    expect(p.next?.label).toMatch(/credit score/i);
    expect(p.metrics.find((m) => m.label === 'Credit score')?.value).toBe('Not added');
  });
});
