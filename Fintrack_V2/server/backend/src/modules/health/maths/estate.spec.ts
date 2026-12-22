import { estateScore } from './estate';
import { FIXTURE_RULES as F } from '../rules/tax/fixture';

const now = new Date('2026-12-22T00:00:00Z');
const fresh = new Date('2026-06-01T00:00:00Z');
const it_ = (kind: string, hasNominee: boolean, lastReviewed: Date | null = fresh) => ({ kind, hasNominee, lastReviewed });
describe('estateScore', () => {
  it('empty list gives pct 0 and hasWill false', () => {
    expect(estateScore([], now, F.estate)).toMatchObject({ total: 0, pct: 0, hasWill: false, stale: 0 });
  });
  it('three of four with nominee is 75', () => {
    const r = estateScore([it_('bank', true), it_('demat', true), it_('epf', true), it_('insurance', false)], now, F.estate);
    expect(r).toMatchObject({ total: 4, withNominee: 3, pct: 75 });
  });
  it('a will item sets hasWill and is not counted in the nominee share', () => {
    const r = estateScore([it_('will', false), it_('bank', true)], now, F.estate);
    expect(r).toMatchObject({ hasWill: true, total: 1, pct: 100 });
  });
  it('review older than 24 months is stale', () => {
    expect(estateScore([it_('bank', true, new Date('2024-06-01'))], now, F.estate).stale).toBe(1);
  });
  it('never reviewed is stale', () => {
    expect(estateScore([it_('bank', true, null)], now, F.estate).stale).toBe(1);
  });
});
