import { holdingPeriod, indicativeGainTax, portfolioGainTax } from './capital-gains';
import { FIXTURE_RULES as F } from '../rules/tax/fixture';

const today = new Date('2026-12-22T00:00:00Z');
const ago = (days: number) => new Date(today.getTime() - days * 86400000);
const h = (o: Partial<Parameters<typeof indicativeGainTax>[1]> = {}) => ({ cost: 100000, value: 150000, cls: 'listedEquity' as const, acquiredAt: ago(400), ...o });

describe('capital gains', () => {
  it('exactly at the threshold is still short-term (law says more than 12 months)', () => {
    expect(holdingPeriod(ago(365), 'listedEquity', today, F)).toMatchObject({ isLongTerm: false, daysToLongTerm: 1 });
  });
  it('one day past the threshold is long-term', () => {
    expect(holdingPeriod(ago(366), 'listedEquity', today, F)).toMatchObject({ isLongTerm: true, daysToLongTerm: 0 });
  });
  it('no purchase date returns known false and term unknown', () => {
    expect(holdingPeriod(null, 'listedEquity', today, F).known).toBe(false);
    expect(indicativeGainTax(F, h({ acquiredAt: null }), today).term).toBe('unknown');
  });
  it('a loss pays no tax', () => {
    expect(indicativeGainTax(F, h({ value: 50000 }), today)).toMatchObject({ gain: -50000, tax: 0 });
  });
  it('short-term uses the short rate', () => {
    expect(indicativeGainTax(F, h({ acquiredAt: ago(100) }), today).tax).toBe(10000); // 50000 x 20%
  });
  it('long-term applies the exemption then the long rate', () => {
    expect(indicativeGainTax(F, h(), today)).toMatchObject({ exemptionApplied: 10000, tax: 4000 });
  });
  it('the annual exemption reduces long-term gain once across holdings of one class', () => {
    const r = portfolioGainTax(F, [h(), h()], today);
    expect(r.items.map((i) => i.exemptionApplied)).toEqual([10000, 0]);
    expect(r.total).toBe(4000 + 5000);
  });
  it('listed equity and equity funds share one annual exemption', () => {
    const r = portfolioGainTax(F, [h(), h({ cls: 'equityFund' })], today);
    expect(r.items.map((i) => i.exemptionApplied)).toEqual([10000, 0]);
  });
});
