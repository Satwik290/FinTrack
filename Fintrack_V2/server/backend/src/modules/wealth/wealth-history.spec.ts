import { WealthService } from './wealth.service';

describe('WealthService.getHistory', () => {
  const findMany = jest.fn();
  const stocks = jest.fn();
  const funds = jest.fn();
  const prisma = {
    netWorthSnapshot: { findMany },
    stockHolding: { count: stocks },
    mutualFundHolding: { count: funds },
  } as never;
  const svc = new WealthService(prisma, {} as never, {} as never);

  beforeEach(() => {
    findMany.mockReset();
    stocks.mockResolvedValue(0);
    funds.mockResolvedValue(0);
  });

  it.each([
    ['a stock', 1, 0],
    ['a fund', 0, 1],
  ])('shows only complete months to someone with %s', async (_n, s, f) => {
    stocks.mockResolvedValue(s);
    funds.mockResolvedValue(f);
    findMany.mockResolvedValue([]);
    await svc.getHistory('u1', 'ALL');
    expect(findMany).toHaveBeenCalledWith({
      where: { userId: 'u1', includesInvestments: true },
      orderBy: { timestamp: 'asc' },
    });
  });

  it('turns database bigints into plain numbers', async () => {
    findMany.mockResolvedValue([
      {
        timestamp: new Date('2026-12-01'),
        netWorthInCents: 300000000000n,
        totalAssetsInCents: 310000000000n,
        totalLiabsInCents: 10000000000n,
      },
    ]);
    const [p] = await svc.getHistory('u1', 'ALL');
    expect(p).toMatchObject({ netWorth: 3e9, totalAssets: 3.1e9, totalLiabilities: 1e8 });
  });

  it('filters 3M from now, converts cents to rupees, sorts ascending', async () => {
    findMany.mockResolvedValue([
      {
        timestamp: new Date('2026-11-01'),
        netWorthInCents: 43000000,
        totalAssetsInCents: 57986500,
        totalLiabsInCents: 15000000,
      },
    ]);
    const out = await svc.getHistory('u1', '3M', new Date('2026-12-16T00:00:00Z'));
    expect(findMany).toHaveBeenCalledWith({
      where: { userId: 'u1', timestamp: { gte: new Date('2026-09-17T00:00:00Z') } },
      orderBy: { timestamp: 'asc' },
    });
    expect(out).toEqual([
      {
        timestamp: '2026-11-01T00:00:00.000Z',
        netWorth: 430000,
        totalAssets: 579865,
        totalLiabilities: 150000,
      },
    ]);
  });

  it('ALL has no lower bound', async () => {
    findMany.mockResolvedValue([]);
    await svc.getHistory('u1', 'ALL');
    expect(findMany).toHaveBeenCalledWith({
      where: { userId: 'u1' },
      orderBy: { timestamp: 'asc' },
    });
  });

  it('negative net worth passes through', async () => {
    findMany.mockResolvedValue([
      {
        timestamp: new Date('2026-12-01'),
        netWorthInCents: -1500000,
        totalAssetsInCents: 0,
        totalLiabsInCents: 1500000,
      },
    ]);
    expect((await svc.getHistory('u1', '1Y'))[0].netWorth).toBe(-15000);
  });
});

describe('WealthService.snapshotTotals', () => {
  const make = (stockPortfolio: () => Promise<unknown>) =>
    new WealthService(
      {
        asset: { findMany: () => Promise.resolve([{ currentValueInCents: 100000000 }]) },
        liability: { findMany: () => Promise.resolve([{ remainingBalanceInCents: 30000000 }]) },
      } as never,
      { getPortfolio: () => Promise.resolve({ summary: { totalCurrent: 500000 } }) } as never,
      { getPortfolio: stockPortfolio } as never,
    );

  it('adds stocks and funds to manual assets', async () => {
    const svc = make(() => Promise.resolve({ summary: { totalCurrent: 100000 } }));
    expect(await svc.snapshotTotals('u1')).toEqual({ assetsInCents: 160000000, liabsInCents: 30000000 });
  });

  it('fails instead of returning a partial total', async () => {
    const svc = make(() => Promise.reject(new Error('stocks down')));
    await expect(svc.snapshotTotals('u1')).rejects.toThrow('stocks down');
  });
});
