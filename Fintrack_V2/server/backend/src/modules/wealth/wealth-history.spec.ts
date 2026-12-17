import { WealthService } from './wealth.service';

describe('WealthService.getHistory', () => {
  const findMany = jest.fn();
  const prisma = { netWorthSnapshot: { findMany } } as never;
  const svc = new WealthService(prisma, {} as never, {} as never);

  beforeEach(() => findMany.mockReset());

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
