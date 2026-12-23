import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { canonicalCategory } from '../../common/categories';
import { localIso } from '../../common/dates';
import { CreateBudgetDto } from './dto/create-budget.dto';
import { UpdateBudgetDto } from './dto/update-budget.dto';

export interface BudgetWithSpent {
  id: string;
  userId: string;
  category: string;
  limit: number;
  spent: number;
  period: string;
  createdAt: Date;
  updatedAt: Date;
}

@Injectable()
export class BudgetsService {
  constructor(private prisma: PrismaService) {}

  async create(
    userId: string,
    data: CreateBudgetDto,
  ): Promise<BudgetWithSpent> {
    // One budget per category: adding it again changes the limit.
    const same = (await this.prisma.budget.findMany({ where: { userId } })).find(
      (b) => canonicalCategory(b.category) === canonicalCategory(data.category),
    );
    const budget = same
      ? await this.prisma.budget.update({ where: { id: same.id }, data })
      : await this.prisma.budget.create({ data: { ...data, userId } });
    return { ...budget, spent: 0 };
  }

  async findAll(userId: string): Promise<BudgetWithSpent[]> {
    const budgets = await this.prisma.budget.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
    });

    // Get current month boundaries
    const now = new Date();
    const monthStart = localIso(new Date(now.getFullYear(), now.getMonth(), 1));
    const monthEnd = localIso(new Date(now.getFullYear(), now.getMonth() + 1, 0));

    // Compute spent for each budget category from transactions this month
    const spentByCategory = await this.prisma.transaction.groupBy({
      by: ['category'],
      where: {
        userId,
        type: 'expense',
        date: { gte: monthStart, lte: monthEnd },
      },
      _sum: { amount: true },
    });

    const spentMap: Record<string, number> = {};
    for (const row of spentByCategory) {
      const name = canonicalCategory(row.category);
      spentMap[name] = (spentMap[name] ?? 0) + (row._sum.amount ?? 0);
    }

    return budgets.map((b) => ({
      ...b,
      category: canonicalCategory(b.category),
      spent: spentMap[canonicalCategory(b.category)] ?? 0,
    }));
  }

  async findOne(userId: string, id: string): Promise<BudgetWithSpent> {
    const budget = await this.prisma.budget.findFirst({
      where: { id, userId },
    });

    if (!budget) {
      throw new NotFoundException(`Budget with ID ${id} not found.`);
    }

    return { ...budget, spent: 0 };
  }

  async update(
    userId: string,
    id: string,
    data: UpdateBudgetDto,
  ): Promise<BudgetWithSpent> {
    await this.findOne(userId, id);
    const updated = await this.prisma.budget.update({ where: { id }, data });
    return { ...updated, spent: 0 };
  }

  async remove(userId: string, id: string): Promise<BudgetWithSpent> {
    await this.findOne(userId, id);
    const deleted = await this.prisma.budget.delete({ where: { id } });
    return { ...deleted, spent: 0 };
  }
}
