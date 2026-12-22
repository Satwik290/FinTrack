import { expenseRule } from './expense-rules';
import { FIXTURE_RULES as F } from '../rules/tax/fixture';

describe('expenseRule', () => {
  it('"laptop" finds the computer entry and uses the fixture depreciation rate', () => {
    expect(expenseRule('laptop', F)).toMatchObject({ item: 'Computer or laptop', rate: 0.4 });
  });
  it('"coffee machine for the office" returns null', () => {
    expect(expenseRule('coffee machine for the office', F)).toBeNull();
  });
  it('case-insensitive match', () => {
    expect(expenseRule('NEW LAPTOP', F)?.item).toBe('Computer or laptop');
  });
  it('every note ends with the CA line', () => {
    expect(expenseRule('rent', F)?.note.endsWith('Confirm with your CA before claiming.')).toBe(true);
  });
});
