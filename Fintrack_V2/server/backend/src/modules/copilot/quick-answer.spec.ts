import { quickAnswer } from './quick-answer';
import { parseCommand } from './command/parser';

describe('number questions', () => {
  const facts = () =>
    Promise.resolve({
      netWorth: { totalINR: 500000, totalAssetsINR: 800000, totalLiabilitiesINR: 300000 },
      thisMonthCashflow: { expenseINR: 1200 },
      lastMonthCashflow: { expenseINR: 900 },
    });

  it('answers net worth and monthly spending', async () => {
    expect(await quickAnswer('What is my net worth?', facts)).toContain('₹5,00,000');
    expect(await quickAnswer('How much did I spend this month?', facts)).toBe('You spent ₹1,200 this month.');
    expect(quickAnswer('Where is my net worth snapshot?', facts)).toBeNull();
  });

  it('is not mistaken for a payment to record', () => {
    expect(parseCommand('How much did I spend this month?', { now: new Date() }).kind).toBe('none');
    expect(parseCommand('spent 200 on coffee', { now: new Date() }).kind).toBe('action');
  });
});
