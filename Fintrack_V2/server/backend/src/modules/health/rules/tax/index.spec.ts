import { getTaxRules } from './index';
import { FIXTURE_RULES as F } from './fixture';
import type { TaxRules } from './types';

const next: TaxRules = { ...F, fy: '2027-28', validFrom: '2027-04-01', validTo: '2028-03-31' };
const d = (s: string) => new Date(`${s}T12:00:00Z`);

describe('getTaxRules', () => {
  it('picks the table whose window contains the date', () => {
    const r = getTaxRules('IN', d('2027-06-01'), [F, next]);
    expect('rules' in r && r.rules.fy).toBe('2027-28');
  });
  it('the last day of validTo still counts', () => {
    expect('rules' in getTaxRules('IN', d('2027-03-31'), [F])).toBe(true);
  });
  it('the day after validTo is expired', () => {
    expect(getTaxRules('IN', d('2027-04-01'), [F])).toEqual({ reason: 'expired' });
  });
  it('a gap between two tables is expired', () => {
    const late: TaxRules = { ...next, validFrom: '2027-06-01' };
    expect(getTaxRules('IN', d('2027-05-01'), [F, late])).toEqual({ reason: 'expired' });
  });
  it('non-IN region returns region', () => {
    expect(getTaxRules('US', d('2026-06-01'), [F])).toEqual({ reason: 'region' });
  });
  it('unreviewed table returns unreviewed', () => {
    expect(getTaxRules('IN', d('2026-06-01'), [{ ...F, reviewed: false }])).toEqual({ reason: 'unreviewed' });
  });
});
