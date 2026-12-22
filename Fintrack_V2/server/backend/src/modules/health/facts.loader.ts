import type { PrismaService } from '../../prisma/prisma.service';
import type { RawData } from './health.types';

/** Last 12 completed months plus the current one, as a 'YYYY-MM-01' string for date compares. */
const windowStart = (now: Date): string => {
  const d = new Date(now.getFullYear(), now.getMonth() - 12, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-01`;
};

export async function loadRaw(prisma: PrismaService, userId: string, now = new Date()): Promise<RawData> {
  const [transactions, budgets, goals, assets, liabilities, stocks, funds, insurance] = await Promise.all([
    prisma.transaction.findMany({ where: { userId, date: { gte: windowStart(now) } } }),
    prisma.budget.findMany({ where: { userId } }),
    prisma.goal.findMany({ where: { userId } }),
    prisma.asset.findMany({ where: { userId } }),
    prisma.liability.findMany({ where: { userId } }),
    prisma.stockHolding.findMany({ where: { userId } }),
    prisma.mutualFundHolding.findMany({ where: { userId } }),
    prisma.insurance.findMany({ where: { userId, isActive: true } }),
  ]);
  return { transactions, budgets, goals, assets, liabilities, stocks, funds, insurance };
}
