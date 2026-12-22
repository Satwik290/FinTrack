import { advanceTaxPlan } from './advance-tax';
import { FIXTURE_RULES as F } from '../rules/tax/fixture';

const d = (s: string) => new Date(`${s}T12:00:00Z`);
describe('advanceTaxPlan', () => {
  it('below the minimum liability is not applicable', () => {
    expect(advanceTaxPlan(F, 9999, 0, d('2026-10-01'), false).applicable).toBe(false);
  });
  it('on a due date that has passed with nothing paid it is overdue', () => {
    const p = advanceTaxPlan(F, 100000, 0, d('2026-10-01'), false);
    expect(p.overdue).toEqual({ due: '09-15', amount: 50000 });
  });
  it('next shows the cumulative target minus paid', () => {
    const p = advanceTaxPlan(F, 100000, 50000, d('2026-10-01'), false);
    expect(p.overdue).toBeNull();
    expect(p.next).toEqual({ due: '12-15', amount: 30000 });
  });
  it('paid more than the target means no amount due', () => {
    const p = advanceTaxPlan(F, 100000, 200000, d('2026-10-01'), false);
    expect(p.overdue).toBeNull();
    expect(p.next).toEqual({ due: '12-15', amount: 0 });
  });
  it('presumptive uses the single-instalment schedule', () => {
    const p = advanceTaxPlan(F, 100000, 0, d('2026-10-01'), true);
    expect(p.schedule).toHaveLength(1);
    expect(p.next).toEqual({ due: '03-15', amount: 100000 });
  });
  it('a January date belongs to the financial year that started the previous April', () => {
    const p = advanceTaxPlan(F, 100000, 0, d('2027-01-10'), false);
    expect(p.overdue).toEqual({ due: '12-15', amount: 80000 });
    expect(p.next?.due).toBe('03-15');
  });
});
