import { checkInvesting } from './investing';
import { baseFacts, noBadNumbers } from './fixture';
import { IN } from '../rules/IN';
import type { Facts } from '../health.types';

const h = (name: string, type: 'stock' | 'fund' | 'manual', value: number): Facts['holdings'][number] => ({
  name,
  type,
  value,
});

describe('checkInvesting', () => {
  it('is nodata with no holdings', () => {
    const p = checkInvesting(baseFacts(), IN);
    expect(p.status).toBe('nodata');
    expect(p.advisor).toBe('CFA');
    expect(p.id).toBe('investing');
    expect(p.dataNeeded?.length).toBeGreaterThan(0);
  });

  it('is nodata when holdings are worth zero, with no NaN', () => {
    const p = checkInvesting(baseFacts({ holdings: [h('X', 'stock', 0)] }), IN);
    expect(p.status).toBe('nodata');
    expect(noBadNumbers(p)).toBe(true);
  });

  it('is good with four even holdings', () => {
    const holdings = [h('A', 'stock', 1000), h('B', 'fund', 1000), h('C', 'fund', 1000), h('D', 'manual', 1000)];
    expect(checkInvesting(baseFacts({ holdings }), IN).status).toBe('good');
  });

  it('is watch when one holding is 40%', () => {
    const holdings = [h('Big', 'stock', 400), h('B', 'fund', 200), h('C', 'fund', 200), h('D', 'fund', 200)];
    const p = checkInvesting(baseFacts({ holdings }), IN);
    expect(p.status).toBe('watch');
    expect(p.headline).toContain('Big');
  });

  it('is watch with fewer than three holdings', () => {
    const holdings = [h('A', 'stock', 500), h('B', 'fund', 500)];
    expect(checkInvesting(baseFacts({ holdings }), IN).status).toBe('watch');
  });

  it('never returns act', () => {
    const cases: Facts['holdings'][] = [
      [h('A', 'stock', 1)],
      [h('A', 'stock', 990), h('B', 'fund', 5), h('C', 'fund', 5)],
      [h('A', 'manual', 100)],
    ];
    for (const holdings of cases) {
      expect(checkInvesting(baseFacts({ holdings }), IN).status).not.toBe('act');
    }
  });

  it('counts SIPs and totals the monthly amount', () => {
    const holdings = [h('A', 'fund', 1000), h('B', 'fund', 1000), h('C', 'fund', 1000)];
    const p = checkInvesting(baseFacts({ holdings, sipCount: 2, sipMonthly: 7000 }), IN);
    const sip = p.metrics.find((m) => m.label === 'SIPs')?.value ?? '';
    expect(sip).toContain('2');
    expect(sip).toContain('7,000');
  });

  it('allocation percentages sum to 100', () => {
    const holdings = [h('A', 'stock', 500), h('B', 'fund', 300), h('C', 'manual', 200)];
    const p = checkInvesting(baseFacts({ holdings }), IN);
    const get = (l: string) => parseInt(p.metrics.find((m) => m.label === l)?.value ?? '0', 10);
    expect(get('Stocks') + get('Funds') + get('Other')).toBe(100);
  });
});

describe('checkInvesting target allocation', () => {
  const eq = (name: string, value: number): Facts['holdings'][number] => ({ name, type: 'fund', value, assetClass: 'equity' });
  const db = (name: string, value: number): Facts['holdings'][number] => ({ name, type: 'fund', value, assetClass: 'debt' });
  const profile = (risk: string) => ({ birthYear: 1996, riskProfile: risk, incomeType: null, dependents: null, region: 'IN', confirmedNoLoans: false, confirmedNoInsurance: false });
  const spread = (e: number, d: number) => [eq('A', e / 2), eq('B', e / 2), db('C', d / 2), db('D', d / 2)];

  it('reports target equity and drift when age and risk are known', () => {
    const p = checkInvesting(baseFacts({ age: 30, profile: profile('balanced'), holdings: spread(70, 30) }), IN);
    expect(p.metrics.find((m) => m.label === 'Target equity')?.value).toBe('70%');
    expect(p.metrics.find((m) => m.label === 'Your equity')?.value).toBe('70%');
  });
  it('drift 15 above target says direct new SIPs to debt, not sell', () => {
    const p = checkInvesting(baseFacts({ age: 30, profile: profile('balanced'), holdings: spread(85, 15) }), IN);
    expect(p.status).toBe('watch');
    expect(p.note).toMatch(/new (SIPs|money).*debt/i);
    expect(p.note).not.toMatch(/\bsell\b/i);
  });
  it('drift 15 below target says direct new SIPs to equity', () => {
    const p = checkInvesting(baseFacts({ age: 30, profile: profile('balanced'), holdings: spread(55, 45) }), IN);
    expect(p.note).toMatch(/new (SIPs|money).*equity/i);
  });
  it('missing age or risk asks for the profile, no NaN', () => {
    const p = checkInvesting(baseFacts({ holdings: spread(70, 30) }), IN);
    expect(p.note).toMatch(/profile/i);
    expect(p.next?.target).toBe('/settings?tab=profile');
    expect(noBadNumbers(p)).toBe(true);
  });
  it('never returns act', () => {
    const p = checkInvesting(baseFacts({ age: 30, profile: profile('conservative'), holdings: spread(100, 0) }), IN);
    expect(p.status).not.toBe('act');
  });
});
