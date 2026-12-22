import { BadRequestException, Injectable } from '@nestjs/common';
import { z } from 'zod';
import { PrismaService } from '../../../prisma/prisma.service';
import { TransactionsService } from '../../transactions/transactions.service';
import { BudgetsService } from '../../budgets/budgets.service';
import { GoalsService } from '../../goals/goal.service';
import { createTransactionSchema } from '../../transactions/transaction.schema';
import { CreateBudgetSchema } from '../../budgets/budget.schema';
import { CreateGoalSchema } from '../../goals/goal.schema';
import { parseCommand, type ParseResult } from './parser';

export const commandBody = z.object({
  text: z.string().max(500),
  locale: z.string().max(20).optional(),
  currency: z.string().max(3).optional(),
  fill: z
    .object({
      amount: z.number().positive().optional(),
      category: z.string().max(60).optional(),
      title: z.string().max(80).optional(),
      deadline: z.string().max(40).optional(),
      date: z.string().max(10).optional(),
    })
    .optional(),
});

const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

// Same schemas the REST endpoints use, plus the future-date rule the preview already applied.
export const confirmBody = z.object({
  action: z.discriminatedUnion('type', [
    z.object({
      type: z.literal('add_transaction'),
      data: createTransactionSchema.extend({
        date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine((d) => d <= today(), 'Date cannot be in the future'),
      }),
    }),
    z.object({ type: z.literal('set_budget'), data: CreateBudgetSchema }),
    z.object({ type: z.literal('create_goal'), data: CreateGoalSchema }),
  ]),
});

@Injectable()
export class CommandService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly transactions: TransactionsService,
    private readonly budgets: BudgetsService,
    private readonly goals: GoalsService,
  ) {}

  /** Parse only. Writes nothing. */
  async parse(userId: string, raw: unknown): Promise<ParseResult> {
    const body = this.check(commandBody, raw);
    const rows = await this.prisma.transaction
      .groupBy({ by: ['category'], where: { userId }, _count: { category: true }, orderBy: { _count: { category: 'desc' } }, take: 8 })
      .catch(() => []);
    return parseCommand(body.text, {
      now: new Date(),
      locale: body.locale,
      currency: body.currency,
      fill: body.fill,
      categories: rows.map((r) => r.category),
    });
  }

  /** Re-validates, then calls the same service the REST endpoint calls. */
  async confirm(userId: string, raw: unknown) {
    const { action } = this.check(confirmBody, raw);
    switch (action.type) {
      case 'add_transaction':
        return { ok: true, type: action.type, record: await this.transactions.create(userId, action.data as never), reply: 'Saved the transaction.' };
      case 'set_budget':
        return { ok: true, type: action.type, record: await this.budgets.create(userId, action.data as never), reply: 'Budget saved.' };
      case 'create_goal':
        return { ok: true, type: action.type, record: await this.goals.create(userId, action.data as never), reply: 'Goal created.' };
    }
  }

  private check<T extends z.ZodTypeAny>(schema: T, raw: unknown): z.infer<T> {
    const r = schema.safeParse(raw);
    if (!r.success) throw new BadRequestException(r.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('; '));
    return r.data;
  }
}
