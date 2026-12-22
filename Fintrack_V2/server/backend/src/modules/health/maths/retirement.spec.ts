import { retirementPlan } from './retirement';

const R = { defaultAge: 60, inflation: 0.06, returnRate: 0.1, corpusMultiple: 25 };
// Literals recorded from client/src/lib/calculators/retirement.ts `retirement.compute`
// with returnPct 10, inflationPct 6, withdrawalPct 4 (corpusMultiple 25).
const CLIENT: [number, number, number, number, number, number, number, number][] = [
  // age, retireAge, monthlySpend, saved, monthlySaving, needed, projected, gap
  [30, 60, 50000, 0, 10000, 86152367.59369887, 22604879.24796061, 28112.28834653981],
  [40, 60, 80000, 500000, 20000, 76971251.33310835, 18851413.536424067, 76537.0331808726],
  [25, 55, 30000, 100000, 5000, 51691420.556219324, 13286179.561310355, 16989.80143783509],
  [50, 65, 100000, 2000000, 0, 71896745.79299074, 8907839.103463983, 151974.4591279892],
  [35, 60, 60000, 0, 0, 77253672.9553828, 0, 58224.094141120804],
];
describe('retirementPlan', () => {
  it('matches the client calculator on the five recorded inputs', () => {
    for (const [age, retireAge, spend, saved, ms, needed, projected, gap] of CLIENT) {
      const p = retirementPlan({ age, retireAge, annualExpense: spend * 12, currentCorpus: saved, monthlySaving: ms }, R)!;
      expect(Math.abs(p.targetCorpus - needed)).toBeLessThan(0.5);
      expect(Math.abs(p.projectedCorpus - projected)).toBeLessThan(0.5);
      expect(Math.abs(p.monthlyGap - gap)).toBeLessThan(0.5);
    }
  });
  it('already past retirement age gives yearsLeft 0 and no NaN', () => {
    const p = retirementPlan({ age: 70, retireAge: 60, annualExpense: 600000, currentCorpus: 1e6, monthlySaving: 0 }, R)!;
    expect(p.yearsLeft).toBe(0);
    expect(Object.values(p).every(Number.isFinite)).toBe(true);
    expect(p.monthlyGap).toBe(0);
  });
  it('age null returns null', () => {
    expect(retirementPlan({ age: null, retireAge: null, annualExpense: 1, currentCorpus: 0, monthlySaving: 0 }, R)).toBeNull();
  });
  it('zero expenses returns null', () => {
    expect(retirementPlan({ age: 30, retireAge: null, annualExpense: 0, currentCorpus: 0, monthlySaving: 0 }, R)).toBeNull();
  });
  it('no savings and no corpus gives paceRatio 0 and a positive gap', () => {
    const p = retirementPlan({ age: 30, retireAge: null, annualExpense: 600000, currentCorpus: 0, monthlySaving: 0 }, R)!;
    expect(p.paceRatio).toBe(0);
    expect(p.monthlyGap).toBeGreaterThan(0);
  });
});
