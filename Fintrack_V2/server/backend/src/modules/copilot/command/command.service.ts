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
import { adviceTopic, isQuestion, portfolioAnswer, taxAnswer, type AdviceResult, type AdvisorId, type Filing } from './advisor';
import { billAction, holdingsAnswer, taxDocAnswer } from './documents';
import { loadRaw } from '../../health/facts.loader';
import { buildFacts } from '../../health/facts';
import { getRules } from '../../health/rules';
import { getTaxRules } from '../../health/rules/tax';

export type CommandResult = (ParseResult & { advisor?: AdvisorId }) | AdviceResult;
const ACTION_ADVISOR = { add_transaction: 'ca', set_budget: 'ca', create_goal: 'cfa' } as const;
const FILING_OF: Record<string, Filing> = { salaried: 'salaried', 'self-employed': 'self', self: 'self', business: 'business' };

export const commandBody = z.object({
  text: z.string().max(500),
  locale: z.string().max(20).optional(),
  currency: z.string().max(3).optional(),
  filing: z.enum(['salaried', 'self', 'business']).optional(),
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
export const documentBody = z.object({
  kind: z.enum(['bill', 'tax', 'portfolio']),
  text: z.string().max(20000),
  currency: z.string().max(3).optional(),
  fill: z.object({ category: z.string().max(60).optional() }).optional(),
});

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
  async parse(userId: string, raw: unknown): Promise<CommandResult> {
    const body = this.check(commandBody, raw);
    const topic = adviceTopic(body.text);
    if (topic && isQuestion(body.text)) return this.advise(userId, topic, body);
    const rows = await this.prisma.transaction
      .groupBy({ by: ['category'], where: { userId }, _count: { category: true }, orderBy: { _count: { category: 'desc' } }, take: 8 })
      .catch(() => []);
    const parsed = parseCommand(body.text, {
      now: new Date(),
      locale: body.locale,
      currency: body.currency,
      fill: body.fill,
      categories: rows.map((r) => r.category),
    });
    if (parsed.kind === 'none' && topic) return this.advise(userId, topic, body);
    if (parsed.kind === 'action') return { ...parsed, advisor: ACTION_ADVISOR[parsed.action.type] };
    return parsed;
  }

  /** Text that the user's device already read from a photo. Same preview-then-confirm rules as typed commands. */
  async document(userId: string, raw: unknown): Promise<CommandResult> {
    const body = this.check(documentBody, raw);
    const { facts, taxRules, gate, currency, now } = await this.context(userId, body.currency);
    if (body.kind === 'bill') {
      const r = billAction(body.text, now, currency, body.fill?.category);
      return r.kind === 'action' ? { ...r, advisor: 'ca' } : r;
    }
    if (body.kind === 'tax') return taxDocAnswer(body.text, taxRules, gate, now, currency);
    void facts;
    return holdingsAnswer(body.text, currency);
  }

  private async context(userId: string, cur?: string) {
    const now = new Date();
    const raw = await loadRaw(this.prisma, userId, now);
    const region = raw.profile?.region ?? 'IN';
    const facts = buildFacts(raw, now, region);
    const got = getTaxRules(region, now);
    const currency = cur ?? (raw.profile as { currency?: string } | null)?.currency ?? 'INR';
    const gate = 'reason' in got ? ({ region: 'Tax checks are not available for your region yet.', expired: 'Tax rules for this year are out of date, so I am not guessing.', unreviewed: 'Tax checks are being reviewed by a CA, so the numbers are held back for now.' }[got.reason]) : '';
    return { now, region, facts, currency, taxRules: 'rules' in got ? got.rules : null, gateReason: 'reason' in got ? got.reason : undefined, gate };
  }

  private async advise(userId: string, topic: NonNullable<ReturnType<typeof adviceTopic>>, body: z.infer<typeof commandBody>): Promise<CommandResult> {
    const c = await this.context(userId, body.currency);
    if (topic === 'portfolio') return portfolioAnswer(c.facts, getRules(c.region), c.currency);
    const filing = body.filing ?? FILING_OF[c.facts.profile?.incomeType ?? ''] ?? 'salaried';
    return taxAnswer(topic, body.text, { rules: c.taxRules, gate: c.gateReason, filing, facts: c.facts, now: c.now, currency: c.currency, fillAmount: body.fill?.amount });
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
