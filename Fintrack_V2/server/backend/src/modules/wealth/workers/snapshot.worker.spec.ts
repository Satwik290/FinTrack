import { Logger } from '@nestjs/common';
import { SnapshotWorker } from './snapshot.worker';

describe('SnapshotWorker', () => {
  const create = jest.fn();
  const totals = jest.fn();
  const prisma = {
    user: { findMany: () => Promise.resolve([{ id: 'u1' }, { id: 'u2' }]) },
    netWorthSnapshot: { create },
  };
  const worker = new SnapshotWorker(prisma as never, { snapshotTotals: totals } as never);

  beforeEach(() => {
    create.mockReset();
    totals.mockReset();
    jest.spyOn(Logger.prototype, 'error').mockImplementation();
  });

  it('saves totals above the old 32-bit limit and marks them complete', async () => {
    totals.mockResolvedValue({ assetsInCents: 300000000000, liabsInCents: 100000000000 });
    await worker.takeMonthlySnapshot();
    expect(create).toHaveBeenCalledWith({
      data: {
        userId: 'u1',
        totalAssetsInCents: 300000000000n,
        totalLiabsInCents: 100000000000n,
        netWorthInCents: 200000000000n,
        includesInvestments: true,
      },
    });
  });

  it('skips a user it cannot read and still saves the next one', async () => {
    totals.mockRejectedValueOnce(new Error('stocks down')).mockResolvedValueOnce({ assetsInCents: 100, liabsInCents: 0 });
    await worker.takeMonthlySnapshot();
    expect(create.mock.calls.map(([a]) => a.data.userId)).toEqual(['u2']);
  });
});
