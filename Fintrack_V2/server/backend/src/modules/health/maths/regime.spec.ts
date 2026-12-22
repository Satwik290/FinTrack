import { regimeTax, taxableFor, compareRegimes, deductionHeadroom } from './regime';
import { FIXTURE_RULES as F } from '../rules/tax/fixture';

// Fixture: slabs 0-100k 0%, 100-200k 10%, above 20%; rebate 5000 up to 150k; cess 0; old std 10k, new std 20k.
const old = F.regimes.old;
describe('regimeTax', () => {
  it('zero income is zero tax', () => expect(regimeTax(old, 0).total).toBe(0));
  it('income exactly on a slab edge uses the lower rate for that rupee', () => {
    expect(regimeTax({ ...old, rebate: null }, 200000).tax).toBe(10000);
  });
  it('one unit above the edge adds the next rate on that unit only', () => {
    expect(regimeTax({ ...old, rebate: null }, 200001).tax).toBeCloseTo(10000.2);
  });
  it('income exactly at the rebate limit pays nothing and one unit above pays tax', () => {
    expect(regimeTax(old, 150000).total).toBe(0); // 5000 tax, 5000 rebate
    expect(regimeTax(old, 150001).total).toBeCloseTo(5000.1);
  });
  it('negative taxable income becomes zero', () => {
    expect(regimeTax(old, -5).total).toBe(0);
    expect(taxableFor('old', F, 5000, {})).toBe(0);
  });
  it('applies surcharge then cess', () => {
    const r = { ...old, rebate: null, surcharge: [{ above: 300000, rate: 0.1 }], cess: 0.04 };
    expect(regimeTax(r, 300001).total).toBeCloseTo((10000 + 20000.2) * 1.1 * 1.04, 1);
  });
});
describe('taxableFor / compare / headroom', () => {
  it('deductions above the limit are capped', () => {
    expect(taxableFor('old', F, 300000, { A: 999999, B: 5000 })).toBe(300000 - 10000 - 50000 - 5000);
  });
  it('new regime ignores declared deductions', () => {
    expect(taxableFor('new', F, 300000, { A: 50000 })).toBe(280000);
  });
  it('compareRegimes names the cheaper regime and the saving equals the difference', () => {
    const c = compareRegimes(F, 300000, { A: 50000, B: 20000 });
    expect(c.best).toBe('old');
    expect(c.saving).toBeCloseTo(c.new - c.old);
  });
  it('headroom shows left = limit - used, never negative', () => {
    const h = deductionHeadroom(F, { A: 70000, B: 5000 });
    expect(h.find((x) => x.section === 'A')).toMatchObject({ used: 50000, left: 0 });
    expect(h.find((x) => x.section === 'B')).toMatchObject({ used: 5000, left: 15000 });
  });
  it('no NaN with undefined deductions', () => {
    const c = compareRegimes(F, 300000, undefined);
    expect(Number.isFinite(c.old) && Number.isFinite(c.new)).toBe(true);
    expect(deductionHeadroom(F)[0].left).toBe(50000);
  });
});

describe('rebate marginal relief', () => {
  const mr = { ...F.regimes.new, rebate: { incomeUpTo: 150000, maxRebate: 5000, marginalRelief: true } };
  it('just above the limit tax never exceeds the income above the limit', () => {
    expect(regimeTax(mr, 150500).total).toBe(500);
  });
  it('far above the limit the relief no longer applies', () => {
    expect(regimeTax(mr, 190000).total).toBe(9000);
  });
  it('without the flag there is no relief (old regime)', () => {
    expect(regimeTax(F.regimes.old, 150500).total).toBeCloseTo(5050);
  });
});
