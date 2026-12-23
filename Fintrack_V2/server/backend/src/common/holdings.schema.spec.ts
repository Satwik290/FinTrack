import { assetSchema, liabilitySchema, sipSchema, stockSchema } from './holdings.schema';

describe('investment and loan input', () => {
  const stock = { ticker: 'AAPL', exchange: 'US', companyName: 'Apple', quantity: 5, avgBuyPrice: 100 };

  it('rejects a negative quantity or price, and an empty body', () => {
    expect(stockSchema.safeParse(stock).success).toBe(true);
    expect(stockSchema.safeParse({ ...stock, quantity: -5 }).success).toBe(false);
    expect(stockSchema.safeParse({ ...stock, avgBuyPrice: -1 }).success).toBe(false);
    expect(stockSchema.safeParse({}).success).toBe(false);
    expect(sipSchema.safeParse({}).success).toBe(false);
  });

  it('rejects amounts the database cannot hold', () => {
    expect(assetSchema.safeParse({ name: 'Flat', type: 'Property', currentValueInCents: 3e9 }).success).toBe(false);
  });

  it('keeps a loan balance within its principal, except on cards', () => {
    const loan = { loanName: 'Car', category: 'Car Loan', totalPrincipalInCents: 100, interestRate: 8, remainingBalanceInCents: 125 };
    expect(liabilitySchema.safeParse(loan).success).toBe(false);
    expect(liabilitySchema.safeParse({ ...loan, category: 'Credit Card' }).success).toBe(true);
  });
});
