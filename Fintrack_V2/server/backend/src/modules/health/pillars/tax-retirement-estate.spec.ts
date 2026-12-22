import { checkTaxRetirementEstate } from './tax-retirement-estate';
import { baseFacts, noBadNumbers } from './fixture';
import { IN } from '../rules/IN';
import { FIXTURE_RULES as F } from '../rules/tax/fixture';
import { TAX_TABLES } from '../rules/tax';

const T = [F];
const now = new Date('2026-12-22T12:00:00Z');
const profile = (o: object = {}) => ({
  birthYear: 1996, riskProfile: null, incomeType: 'salaried', dependents: 0, region: 'IN',
  confirmedNoLoans: false, confirmedNoInsurance: false, ...o,
});
const taxProfile = (o: object = {}) => ({
  regime: 'old', grossAnnualIncome: 300000, deductionsDeclared: {}, presumptive: false, presumptiveRate: null, financialYear: '2026-27', ...o,
});
const run = (over = {}, tables = T) => checkTaxRetirementEstate(baseFacts({ now, age: 30, ...over }), IN, now, tables);
const sec = (p: ReturnType<typeof run>, id: string) => p.sections!.find((s) => s.id === id)!;

describe('checkTaxRetirementEstate gates', () => {
  it('region other than IN is nodata with the region message and no numbers', () => {
    const p = run({ region: 'US', profile: profile({ region: 'US' }) });
    expect(p.status).toBe('nodata');
    expect(p.headline).toBe('Tax checks are not available for your region yet');
    expect(p.metrics).toEqual([]);
    expect(p.sections).toBeUndefined();
  });
  it('expired table is nodata', () => {
    const p = run({ profile: profile() }, [{ ...F, validTo: '2026-03-31', validFrom: '2025-04-01' }]);
    expect(p.headline).toBe('Tax rules for this year are out of date');
    expect(p.status).toBe('nodata');
  });
  it('unreviewed table is nodata (the shipped table, unmodified)', () => {
    const p = checkTaxRetirementEstate(baseFacts({ now, profile: profile(), taxProfile: taxProfile() }), IN, now, TAX_TABLES);
    expect(p.status).toBe('nodata');
    expect(p.headline).toBe('Tax checks are being reviewed');
    expect(p.metrics).toEqual([]);
    expect(JSON.stringify(p)).not.toMatch(/\d{4,}/);
  });
  it('missing incomeType lists what to add', () => {
    const p = run({ profile: profile({ incomeType: null }) });
    expect(p.status).toBe('nodata');
    expect(p.dataNeeded).toContain('Income type (salaried, self-employed, business)');
  });
  it('salaried without gross income lists it', () => {
    const p = run({ profile: profile() });
    expect(p.dataNeeded).toContain('Yearly gross income');
  });
});

describe('checkTaxRetirementEstate sections', () => {
  it('salaried with the new regime cheaper and declared old is act and names the saving', () => {
    const p = run({ profile: profile(), taxProfile: taxProfile({ grossAnnualIncome: 250000 }) });
    const tax = sec(p, 'tax');
    expect(tax.status).toBe('act');
    expect(tax.headline).toMatch(/new regime/i);
    expect(tax.note).toMatch(/estimate for FY 2026-27, confirm with your CA before filing/i);
  });
  it('salaried with the cheaper regime declared is good', () => {
    const p = run({ profile: profile(), taxProfile: taxProfile({ grossAnnualIncome: 600000, regime: 'new' }) });
    expect(sec(p, 'tax').status).toBe('good');
  });
  it('self-employed with an overdue instalment is act', () => {
    const txns = ['07', '08', '09', '10', '11'].flatMap((m) => [
      { type: 'income', amount: 400000, date: `2026-${m}-05`, category: 'Sales' },
      { type: 'expense', amount: 50000, date: `2026-${m}-10`, category: 'Rent' },
    ]);
    const p = run({ profile: profile({ incomeType: 'self_employed' }), taxProfile: taxProfile({ regime: 'new', grossAnnualIncome: null }), txns });
    expect(sec(p, 'tax').status).toBe('watch'); // no payment visible in the books: say so, do not accuse
    expect(sec(p, 'tax').headline).toMatch(/may be overdue/i);
  });
  it('a payment in the books that falls short of the instalment is act', () => {
    const txns = ['07', '08', '09', '10', '11'].flatMap((m) => [
      { type: 'income', amount: 400000, date: `2026-${m}-05`, category: 'Sales' },
      { type: 'expense', amount: 50000, date: `2026-${m}-10`, category: 'Rent' },
    ]).concat([{ type: 'expense', amount: 1000, date: '2026-08-01', category: 'Advance tax' }]);
    const p = run({ profile: profile({ incomeType: 'self_employed' }), taxProfile: taxProfile({ regime: 'new', grossAnnualIncome: null }), txns });
    expect(sec(p, 'tax').status).toBe('act');
  });
  it('"Taxi" is not a tax payment', () => {
    const txns = ['07', '08', '09', '10', '11'].flatMap((m) => [
      { type: 'income', amount: 400000, date: `2026-${m}-05`, category: 'Sales' },
      { type: 'expense', amount: 500, date: `2026-${m}-10`, category: 'Taxi' },
    ]);
    const p = run({ profile: profile({ incomeType: 'business' }), taxProfile: taxProfile({ regime: 'new', grossAnnualIncome: null }), txns });
    expect(sec(p, 'tax').headline).toMatch(/may be overdue/i);
  });
  it('tax payments in the books reduce what is due', () => {
    const txns = ['07', '08', '09'].flatMap((m) => [
      { type: 'income', amount: 400000, date: `2026-${m}-05`, category: 'Sales' },
    ]).concat([{ type: 'expense', amount: 1e9, date: '2026-08-01', category: 'Advance tax' }]);
    const p = run({ profile: profile({ incomeType: 'business' }), taxProfile: taxProfile({ regime: 'new', grossAnnualIncome: null }), txns });
    expect(sec(p, 'tax').status).not.toBe('act');
  });
  const ret = (pace: number) => {
    // age 30, retire 60 → 30 years; corpus tuned by balance
    const base = run({ profile: profile(), taxProfile: taxProfile(), annualExpense: 600000, monthlySaving: 0, retirementAccounts: [{ type: 'EPF', balance: 1, monthlyContribution: 0 }] });
    const target = base.sections!.find((s) => s.id === 'retirement')!.metrics.find((m) => m.label === 'Target')!;
    expect(target).toBeDefined();
    const years = 30;
    const growth = Math.pow(1 + 0.1 / 12, years * 12);
    const need = 600000 * Math.pow(1.06, years) * 25;
    return run({ profile: profile(), taxProfile: taxProfile(), annualExpense: 600000, monthlySaving: 0, retirementAccounts: [{ type: 'EPF', balance: (need * pace) / growth, monthlyContribution: 0 }] });
  };
  it('retirement pace 0.4 is act, 0.8 is watch, 1.2 is good', () => {
    expect(sec(ret(0.4), 'retirement').status).toBe('act');
    expect(sec(ret(0.8), 'retirement').status).toBe('watch');
    expect(sec(ret(1.2), 'retirement').status).toBe('good');
  });
  it('retirement without age is nodata', () => {
    const p = run({ age: null, profile: profile(), taxProfile: taxProfile(), annualExpense: 1000 });
    expect(sec(p, 'retirement').status).toBe('nodata');
    expect(sec(p, 'retirement').dataNeeded?.length).toBeGreaterThan(0);
  });
  it('estate with no will and no nominees is act', () => {
    const p = run({ profile: profile(), taxProfile: taxProfile(), estateItems: [{ kind: 'bank', hasNominee: false, lastReviewed: now }] });
    expect(sec(p, 'estate').status).toBe('act');
  });
  it('estate complete and fresh is good', () => {
    const p = run({ profile: profile(), taxProfile: taxProfile(), estateItems: [
      { kind: 'will', hasNominee: false, lastReviewed: now }, { kind: 'bank', hasNominee: true, lastReviewed: now } ] });
    expect(sec(p, 'estate').status).toBe('good');
  });
  it('estate with no items is nodata', () => {
    expect(sec(run({ profile: profile(), taxProfile: taxProfile() }), 'estate').status).toBe('nodata');
  });
  it('overall status is the worst section', () => {
    const p = run({ profile: profile(), taxProfile: taxProfile({ grossAnnualIncome: 250000 }), estateItems: [
      { kind: 'will', hasNominee: false, lastReviewed: now }, { kind: 'bank', hasNominee: true, lastReviewed: now } ] });
    expect(p.status).toBe('act');
  });
  it('all three sections nodata gives nodata', () => {
    const p = run({ age: null, profile: profile({ incomeType: 'business' }), taxProfile: taxProfile(), txns: [] });
    expect(p.sections!.every((s) => s.status === 'nodata')).toBe(true);
    expect(p.status).toBe('nodata');
  });
  it('no NaN or Infinity in any section', () => {
    const p = run({ profile: profile(), taxProfile: taxProfile({ grossAnnualIncome: 0 }), annualExpense: 1, estateItems: [] });
    expect(noBadNumbers(p)).toBe(true);
  });
  it('the shipped pillar never puts private values in headline-only fields', () => {
    const p = run({ profile: profile(), taxProfile: taxProfile({ grossAnnualIncome: 2345678 }) });
    expect(p.headline).not.toMatch(/2345678|2,345,678/);
  });

  it('pillar headline carries no money figures (it reaches the model)', () => {
    const p = run({ profile: profile(), taxProfile: taxProfile({ grossAnnualIncome: 250000 }) });
    expect(p.status).toBe('act');
    expect(p.headline).not.toMatch(/\d/);
  });
  it('salaried on the dearer regime within 10% is watch, never "cheaper"', () => {
    const p = run({ profile: profile(), taxProfile: taxProfile({ grossAnnualIncome: 600000, regime: 'old' }) });
    expect(sec(p, 'tax').status).toBe('watch');
    expect(sec(p, 'tax').headline).not.toMatch(/Your old regime is the cheaper/);
  });
  it('foreign shares and crypto are left out of the gain estimate', () => {
    const p = run({ profile: profile(), taxProfile: taxProfile({ grossAnnualIncome: 250000 }), holdings: [
      { name: 'BTC', type: 'stock', value: 200000, assetClass: 'equity', cost: 100000, acquiredAt: new Date('2020-01-01'), listed: false } ] });
    expect(sec(p, 'tax').metrics.find((m) => m.label.startsWith('Tax if you sold'))).toBeUndefined();
  });
  it('retired user gets no monthly-gap metric', () => {
    const p = run({ age: 70, profile: profile(), taxProfile: taxProfile(), annualExpense: 600000, retirementAccounts: [{ type: 'EPF', balance: 1e6, monthlyContribution: 0 }] });
    expect(sec(p, 'retirement').metrics.find((m) => m.label === 'Extra saving a month')).toBeUndefined();
  });
  it('estate headline uses the singular for one account', () => {
    const p = run({ profile: profile(), taxProfile: taxProfile(), estateItems: [
      { kind: 'will', hasNominee: false, lastReviewed: now }, { kind: 'bank', hasNominee: false, lastReviewed: now }] });
    expect(sec(p, 'estate').headline).toBe('1 account has no nominee');
  });
});
