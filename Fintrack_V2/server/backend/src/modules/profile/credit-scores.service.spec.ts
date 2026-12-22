import { CreditScoresService } from './credit-scores.service';

const mk = () => {
  const prisma: any = {
    userProfile: { findUnique: jest.fn().mockResolvedValue(null) },
    creditScoreEntry: { findMany: jest.fn(), create: jest.fn((a) => a) },
  };
  return { prisma, svc: new CreditScoresService(prisma) };
};

describe('CreditScoresService', () => {
  it('rejects 250 and 950', async () => {
    const { svc } = mk();
    await expect(svc.add('u', { score: 250 })).rejects.toThrow();
    await expect(svc.add('u', { score: 950 })).rejects.toThrow();
  });
  it('accepts 750', async () => {
    const { prisma, svc } = mk();
    await svc.add('u', { score: 750 });
    expect(prisma.creditScoreEntry.create.mock.calls[0][0].data.userId).toBe('u');
  });
  it('lists newest first for the caller only', async () => {
    const { prisma, svc } = mk();
    await svc.list('u');
    expect(prisma.creditScoreEntry.findMany).toHaveBeenCalledWith({ where: { userId: 'u' }, orderBy: { recordedAt: 'desc' } });
  });
});
