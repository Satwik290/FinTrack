import { createTransactionSchema } from './transaction.schema';

const base = { amount: 10, category: 'Salary', type: 'income', merchant: 'Acme', date: '2026-12-01' };

describe('createTransactionSchema stream', () => {
  it('accepts active and passive', () => {
    expect(createTransactionSchema.safeParse({ ...base, stream: 'active' }).success).toBe(true);
    expect(createTransactionSchema.safeParse({ ...base, stream: 'passive' }).success).toBe(true);
  });
  it('rejects an unknown stream', () => {
    expect(createTransactionSchema.safeParse({ ...base, stream: 'side' }).success).toBe(false);
  });
  it('validates without stream', () => {
    expect(createTransactionSchema.safeParse(base).success).toBe(true);
  });
});
