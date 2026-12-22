import type { PrismaService } from '../../prisma/prisma.service';
import type { RawData } from './health.types';

/** Last 12 completed months plus the current one, as a 'YYYY-MM-01' string for date compares. */
const windowStart = (now: Date): string => {
  const d = new Date(now.getFullYear(), now.getMonth() - 12, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-01`;
};

export async function loadRaw(prisma: PrismaService, userId: string, now = new Date()): Promise<RawData> {
  const [transactions, budgets, goals, assets, liabilities, stocks, funds, insurance, profile, creditScores, documentNotes, snapshot, taxProfile, retirementAccounts, estateItems] = await Promise.all([
    prisma.transaction.findMany({ where: { userId, date: { gte: windowStart(now) } } }),
    prisma.budget.findMany({ where: { userId } }),
    prisma.goal.findMany({ where: { userId } }),
    prisma.asset.findMany({ where: { userId } }),
    prisma.liability.findMany({ where: { userId } }),
    prisma.stockHolding.findMany({ where: { userId } }),
    prisma.mutualFundHolding.findMany({ where: { userId } }),
    prisma.insurance.findMany({ where: { userId, isActive: true } }),
    prisma.userProfile.findUnique({ where: { userId } }),
    prisma.creditScoreEntry.findMany({ where: { userId }, orderBy: { recordedAt: 'desc' }, take: 12 }),
    prisma.documentNote.findMany({ where: { userId }, select: { kind: true } }),
    prisma.netWorthSnapshot.findFirst({ where: { userId }, orderBy: { timestamp: 'desc' } }),
    prisma.taxProfile.findUnique({ where: { userId } }),
    prisma.retirementAccount.findMany({ where: { userId } }),
    prisma.estateItem.findMany({ where: { userId } }),
  ]);
  return {
    transactions, budgets, goals, assets, liabilities, stocks, funds, insurance,
    profile, creditScores, documentNotes,
    snapshotAt: snapshot?.timestamp ?? null,
    taxProfile, retirementAccounts, estateItems,
  };
}
