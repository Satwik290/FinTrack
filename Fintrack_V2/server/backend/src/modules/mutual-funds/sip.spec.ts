import { sipDates, sipUnits } from './sip';

describe('SIP instalments', () => {
  const now = new Date(2026, 2, 10);

  it('counts only instalments that have fallen due', () => {
    expect(sipDates('2026-01-01', 5, now)).toEqual(['2026-01-05', '2026-02-05', '2026-03-05']);
    expect(sipDates('2026-01-20', 15, now)).toEqual(['2026-02-15']);
    expect(sipDates('2026-04-01', 5, now)).toEqual([]);
  });

  it('buys units at the NAV of each date', () => {
    const history = [{ date: '01-01-2026', nav: 10 }, { date: '06-02-2026', nav: 20 }];
    expect(sipUnits(['2026-01-01', '2026-02-05'], 100, history)).toBe(15);
    expect(sipUnits(['2025-01-05'], 100, history)).toBeNull();
    expect(sipUnits(['2026-01-05'], 100, [])).toBeNull();
  });
});
