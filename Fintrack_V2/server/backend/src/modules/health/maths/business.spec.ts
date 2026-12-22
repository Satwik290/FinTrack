import { estimateBusinessTax } from './business';
import { FIXTURE_RULES as F } from '../rules/tax/fixture';

const T = new Date('2026-12-22T00:00:00Z');
const m = (mm: string, inc: number, exp: number) => [
  { type: 'income', amount: inc, date: `2026-${mm}-05` },
  { type: 'expense', amount: exp, date: `2026-${mm}-10` },
];
describe('estimateBusinessTax', () => {
  it('fewer than 3 months returns null', () => {
    expect(estimateBusinessTax([...m('01', 1, 0), ...m('02', 1, 0)], T, F, 'new', null)).toBeNull();
  });
  it('6 months of data is doubled to a year', () => {
    const rows = ['01', '02', '03', '04', '05', '06'].flatMap((x) => m(x, 50000, 20000));
    expect(estimateBusinessTax(rows, T, F, 'new', null)?.annualProfit).toBe(360000);
  });
  it('presumptive 8% of income', () => {
    const rows = ['01', '02', '03'].flatMap((x) => m(x, 100000, 0));
    const r = estimateBusinessTax(rows, T, F, 'new', 8);
    expect(r).toMatchObject({ annualProfit: 96000, tax: 0, basis: 'presumptive' });
  });
  it('expenses above income give profit 0 tax 0', () => {
    const rows = ['01', '02', '03'].flatMap((x) => m(x, 1000, 5000));
    expect(estimateBusinessTax(rows, T, F, 'old', null)).toMatchObject({ annualProfit: 0, tax: 0 });
  });
});
