import { checkInsurance } from './insurance';
import { baseFacts, noBadNumbers } from './fixture';
import { IN } from '../rules/IN';
import type { Facts } from '../health.types';

const NOW = new Date(2026, 11, 22);
const pol = (type: string, sumInsured: number, daysToDue = 200): Facts['insurance'][number] => ({
  type,
  sumInsured,
  premium: 12000,
  nextDueDate: new Date(NOW.getTime() + daysToDue * 86_400_000),
});

describe('checkInsurance', () => {
  // avgIncome 100000 a month → annual 1,200,000 → 10x target = 12,000,000
  it('is good with health and term cover at or above 10x annual income', () => {
    const p = checkInsurance(baseFacts({ insurance: [pol('HEALTH', 500000), pol('TERM_LIFE', 15_000_000)] }), IN);
    expect(p.status).toBe('good');
    expect(p.advisor).toBe('CA');
    expect(p.id).toBe('insurance');
  });

  it('is watch when term cover is below 10x', () => {
    const p = checkInsurance(baseFacts({ insurance: [pol('HEALTH', 500000), pol('TERM_LIFE', 5_000_000)] }), IN);
    expect(p.status).toBe('watch');
    expect(p.note).toMatch(/term/i);
  });

  it('is act when health exists but term is missing', () => {
    expect(checkInsurance(baseFacts({ insurance: [pol('HEALTH', 500000)] }), IN).status).toBe('act');
  });

  it('is act when term exists but health is missing', () => {
    expect(checkInsurance(baseFacts({ insurance: [pol('TERM_LIFE', 15_000_000)] }), IN).status).toBe('act');
  });

  it('is nodata with a prompt to add policies when none are recorded', () => {
    const p = checkInsurance(baseFacts(), IN);
    expect(p.status).toBe('nodata');
    expect(p.dataNeeded?.join(' ')).toMatch(/polic/i);
  });

  it('thin history: does not judge cover size from a partial month of income', () => {
    const p = checkInsurance(
      baseFacts({ thin: true, completedMonths: 0, avgIncome: 5000, insurance: [pol('HEALTH', 500000), pol('TERM_LIFE', 1_000_000)] }),
      IN,
    );
    expect(p.status).toBe('watch');
    expect(p.note).toMatch(/income/i);
  });

  it('reports premiums due within 30 days', () => {
    const p = checkInsurance(
      baseFacts({ insurance: [pol('HEALTH', 500000, 10), pol('TERM_LIFE', 15_000_000, 200)] }),
      IN,
    );
    expect(p.metrics.find((m) => m.label === 'Premiums due in 30 days')?.value).toContain('1');
  });

  it('skips the cover multiple and says why when income is unknown', () => {
    const p = checkInsurance(
      baseFacts({ avgIncome: 0, insurance: [pol('HEALTH', 500000), pol('TERM_LIFE', 1_000_000)] }),
      IN,
    );
    expect(p.note).toMatch(/income/i);
    expect(noBadNumbers(p)).toBe(true);
  });
});
