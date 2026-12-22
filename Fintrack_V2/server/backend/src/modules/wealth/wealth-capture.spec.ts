import { WealthService } from './wealth.service';

describe('WealthService capture fields', () => {
  const mk = () => {
    const prisma: any = { asset: { create: jest.fn((a) => a) }, liability: { create: jest.fn((a) => a) } };
    const svc = new (WealthService as any)(prisma);
    return { prisma, svc };
  };
  it('passes isLiquid to prisma.asset.create', async () => {
    const { prisma, svc } = mk();
    await svc.addAsset('u', { name: 'Savings', type: 'Manual', currentValueInCents: 100, isLiquid: true });
    expect(prisma.asset.create.mock.calls[0][0].data.isLiquid).toBe(true);
  });
  it('passes creditLimitInCents to prisma.liability.create', async () => {
    const { prisma, svc } = mk();
    await svc.addLiability('u', { loanName: 'Card', category: 'Other', totalPrincipalInCents: 1, interestRate: 3, remainingBalanceInCents: 1, creditLimitInCents: 500000 });
    expect(prisma.liability.create.mock.calls[0][0].data.creditLimitInCents).toBe(500000);
  });
});
