import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { GoogleGenerativeAI } from '@google/generative-ai';
import { ConfigService } from '@nestjs/config';
import { HealthService } from '../health/health.service';
import { answerFrom, greetingFrom } from '../health/copy';
import { quickAnswer } from './quick-answer';
import type { HealthReport } from '../health/health.types';
import { minimise } from './minimise';
import type {
  Goal,
  Insurance,
  Asset,
  Liability,
  Budget,
  Transaction,
  MutualFundHolding,
  StockHolding,
} from '@prisma/client';

function fmtShort(n: number): string {
  const abs = Math.abs(n);
  const sign = n < 0 ? '-' : '';
  if (abs >= 10_000_000)
    return `${sign}₹${(abs / 10_000_000).toFixed(2)} Crore`;
  if (abs >= 100_000) return `${sign}₹${(abs / 100_000).toFixed(2)} Lakh`;
  if (abs >= 1_000) return `${sign}₹${(abs / 1_000).toFixed(1)}k`;
  return `${sign}₹${Math.round(abs)}`;
}

// Free ids on OpenRouter, checked against its model list on 2026-12-22 and tried in order. Override with OPENROUTER_MODELS.
// Reasoning models spend tokens thinking first, hence the larger max_tokens below.
const DEFAULT_OPENROUTER_MODELS = 'nvidia/nemotron-3-ultra-550b-a55b:free,google/gemma-4-31b-it:free,openrouter/free';
const clean = (t: string) => t.replace(/<(thought|think)>[\s\S]*?<\/\1>/gi, '').replace(/\*+/g, '').trim();

@Injectable()
export class CopilotService {
  private readonly logger = new Logger(CopilotService.name);
  private genAI?: GoogleGenerativeAI;
  private readonly openRouterKey?: string;
  private readonly openRouterModels: string[];

  constructor(
    private readonly prisma: PrismaService,
    private readonly configService: ConfigService,
    private readonly health: HealthService,
  ) {
    const apiKey = this.configService.get<string>('GEMINI_API_KEY');
    if (apiKey) this.genAI = new GoogleGenerativeAI(apiKey);
    this.openRouterKey = this.configService.get<string>('OPENROUTER_API_KEY') || undefined;
    // Free models come and go: set OPENROUTER_MODELS (comma separated, tried in order) to change them without a deploy.
    this.openRouterModels = (this.configService.get<string>('OPENROUTER_MODELS') || DEFAULT_OPENROUTER_MODELS)
      .split(',').map((m) => m.trim()).filter(Boolean);
    if (!this.openRouterKey && !apiKey) this.logger.warn('No OPENROUTER_API_KEY or GEMINI_API_KEY set: open questions fall back to Money Health answers.');
  }

  /** Proactive line for the panel. Rules only, so it works when the model quota is out. */
  async greeting(userId: string): Promise<string> {
    return greetingFrom(await this.health.getReport(userId));
  }

  private async fallback(transcript: string, report: HealthReport | null): Promise<string> {
    return (
      (report && answerFrom(transcript, report)) ||
      "I can answer questions about your budget, savings, debt, investments and insurance. Try asking about one of those."
    );
  }

  /** `aiConsent`: the user agreed to send a names-free summary of their numbers to a third-party model. Without it only rules answer. */
  async processQuery(userId: string, transcript: string, aiConsent = false): Promise<string> {
    const quick = quickAnswer(transcript, () => this.buildFullSnapshot(userId));
    if (quick) return quick;
    const report = await this.health.getReport(userId).catch((): HealthReport | null => null);
    if (!aiConsent || (!this.openRouterKey && !this.genAI)) return this.fallback(transcript, report);
    const snapshot = {
      ...minimise(await this.buildFullSnapshot(userId)),
      // Headlines only: metrics can carry credit score, age-derived targets or other private details.
      health: (report?.pillars ?? []).map(({ id, status, headline }) => ({ id, status, headline })),
    };

    const systemPrompt = `
You are the AI Wealth Copilot for FinTrack, an Indian personal finance app.
CRITICAL RULES — follow these always:
1. ALL monetary values are in Indian Rupees (₹ / INR). NEVER mention dollars or USD.
2. Use Indian number system: Lakh (1,00,000), Crore (1,00,00,000). E.g. "₹4.3 Lakh" not "₹430,000".
3. Be conversational, concise (2-4 sentences), and speak directly to the user as "you".
4. You have TWO personas — activate the right one:
   - CA (Chartered Accountant): budget defense, overspending, tax, daily money management
   - CFA (Chartered Financial Analyst): investments, wealth growth, portfolio, long-term goals
5. Respond ONLY with the final spoken text. No markdown, no asterisks, no bullet points.
6. When the user asks about net worth, investments, or portfolio — use EXACT numbers from the snapshot.
7. If data shows 0 or missing, say "I don't see any data for that yet" — don't invent numbers.

USER'S COMPLETE FINANCIAL SNAPSHOT (all values in Indian Rupees ₹):
${JSON.stringify(snapshot, null, 2)}

User query: "${transcript}"

Respond naturally, like a trusted financial advisor who knows all their numbers.
`.trim();

    // Order: OpenRouter free models, then Gemini free tier, then the rules-based answer. Never blocks the user.
    const answer = (await this.askOpenRouter(systemPrompt)) ?? (await this.askGemini(systemPrompt));
    return answer ?? (await this.fallback(transcript, report));
  }

  private async askOpenRouter(prompt: string): Promise<string | null> {
    if (!this.openRouterKey) return null;
    for (const model of this.openRouterModels) {
      try {
        const res = await fetch('https://openrouter.ai/api/v1/chat/completions', {
          method: 'POST',
          headers: { Authorization: `Bearer ${this.openRouterKey}`, 'Content-Type': 'application/json', 'X-Title': 'Copilot' },
          body: JSON.stringify({ model, messages: [{ role: 'user', content: prompt }], max_tokens: 1200, temperature: 0.4 }),
          signal: AbortSignal.timeout(15_000),
        });
        if (!res.ok) { this.logger.warn(`OpenRouter ${model}: HTTP ${res.status}`); continue; }
        const body = (await res.json()) as { choices?: { message?: { content?: string } }[] };
        const out = clean(body.choices?.[0]?.message?.content ?? '');
        if (out) return out;
      } catch (e) {
        this.logger.warn(`OpenRouter ${model}: ${(e as Error).message}`);
      }
    }
    return null;
  }

  private async askGemini(prompt: string): Promise<string | null> {
    if (!this.genAI) return null;
    try {
      const result = await this.genAI.getGenerativeModel({ model: 'gemini-2.5-flash' }).generateContent(prompt);
      return clean(result.response.text()) || null;
    } catch (error) {
      this.logger.warn('Gemini error: ' + (error as Error).message);
      return null;
    }
  }

  /* ══════════════════════════════════════════════════
   * FULL WEALTH SNAPSHOT
   * All queries have typed .catch() returns so
   * TypeScript never infers never[].
   * ══════════════════════════════════════════════════ */
  private async buildFullSnapshot(userId: string) {
    const now = new Date();
    const thisMonthPrefix = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
    const lastMonthPrefix = (() => {
      const d = new Date(now.getFullYear(), now.getMonth() - 1, 1);
      return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    })();
    const threeMonthsAgo = (() => {
      const d = new Date(now.getFullYear(), now.getMonth() - 3, 1);
      return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-01`;
    })();

    const [
      assets,
      liabilities,
      budgets,
      allTxns,
      mfHoldings,
      stockHoldings,
      insurancePolicies,
      goals,
    ] = await Promise.all([
      this.prisma.asset
        .findMany({ where: { userId } })
        .catch((): Asset[] => []),
      this.prisma.liability
        .findMany({ where: { userId } })
        .catch((): Liability[] => []),
      this.prisma.budget
        .findMany({ where: { userId } })
        .catch((): Budget[] => []),
      this.prisma.transaction
        .findMany({ where: { userId }, orderBy: { date: 'desc' }, take: 200 })
        .catch((): Transaction[] => []),
      this.prisma.mutualFundHolding
        .findMany({ where: { userId } })
        .catch((): MutualFundHolding[] => []),
      this.prisma.stockHolding
        .findMany({ where: { userId } })
        .catch((): StockHolding[] => []),
      this.prisma.insurance
        .findMany({ where: { userId, isActive: true } })
        .catch((): Insurance[] => []),
      this.prisma.goal.findMany({ where: { userId } }).catch((): Goal[] => []),
    ]);

    /* ── Transaction helpers ── */
    const thisMoTxns = allTxns.filter((t) =>
      t.date.startsWith(thisMonthPrefix),
    );
    const lastMoTxns = allTxns.filter((t) =>
      t.date.startsWith(lastMonthPrefix),
    );
    const last3MoTxns = allTxns.filter((t) => t.date >= threeMonthsAgo);

    const sumTxns = (txns: typeof allTxns, type: string) =>
      txns
        .filter((t) => t.type === type)
        .reduce((s: number, t) => s + t.amount, 0);

    const thisIncome = sumTxns(thisMoTxns, 'income');
    const thisExpense = sumTxns(thisMoTxns, 'expense');
    const lastIncome = sumTxns(lastMoTxns, 'income');
    const lastExpense = sumTxns(lastMoTxns, 'expense');

    const categorySpend: Record<string, number> = {};
    for (const t of thisMoTxns.filter((t) => t.type === 'expense')) {
      categorySpend[t.category] = (categorySpend[t.category] ?? 0) + t.amount;
    }

    /* ── Budget health ── */
    const budgetHealth = budgets.map((b) => ({
      category: b.category,
      limitINR: b.limit,
      spentINR: categorySpend[b.category] ?? 0,
      pctUsed:
        b.limit > 0
          ? Math.round(((categorySpend[b.category] ?? 0) / b.limit) * 100)
          : 0,
      status:
        (categorySpend[b.category] ?? 0) >= b.limit
          ? 'EXCEEDED'
          : (categorySpend[b.category] ?? 0) >= b.limit * 0.8
            ? 'WARNING'
            : 'OK',
    }));

    /* ── MF portfolio ── */
    const mfPortfolio = mfHoldings.map((h) => {
      const invested = h.isSIP
        ? (h.sipAmount ?? 0) * h.totalSipInstallments
        : h.units * h.avgNAV;
      const current = h.units * h.currentNAV;
      const pnl = current - invested;
      const pnlPct = invested > 0 ? (pnl / invested) * 100 : 0;
      return {
        schemeName: h.schemeName,
        category: h.category,
        investedINR: Math.round(invested),
        currentValueINR: Math.round(current),
        pnlINR: Math.round(pnl),
        pnlPct: Math.round(pnlPct * 100) / 100,
        isSIP: h.isSIP,
        sipAmountINR: h.sipAmount,
      };
    });
    const mfTotalInvested = mfPortfolio.reduce(
      (s: number, h) => s + h.investedINR,
      0,
    );
    const mfTotalCurrent = mfPortfolio.reduce(
      (s: number, h) => s + h.currentValueINR,
      0,
    );

    /* ── Stock portfolio ── */
    const stockPortfolio = stockHoldings.map((h) => {
      const invested = h.quantity * h.avgBuyPrice;
      const current = h.quantity * h.currentPrice;
      const pnl = current - invested;
      const pnlPct = invested > 0 ? (pnl / invested) * 100 : 0;
      return {
        companyName: h.companyName,
        ticker: h.ticker,
        exchange: h.exchange,
        quantity: h.quantity,
        avgBuyPriceINR: h.avgBuyPrice,
        currentPriceINR: h.currentPrice,
        investedINR: Math.round(invested),
        currentValueINR: Math.round(current),
        pnlINR: Math.round(pnl),
        pnlPct: Math.round(pnlPct * 100) / 100,
      };
    });
    const stockTotalInvested = stockPortfolio.reduce(
      (s: number, h) => s + h.investedINR,
      0,
    );
    const stockTotalCurrent = stockPortfolio.reduce(
      (s: number, h) => s + h.currentValueINR,
      0,
    );

    /* ── Manual assets ── */
    const manualAssets = assets.map((a) => ({
      name: a.name,
      type: a.type,
      currentValueINR: Math.round(a.currentValueInCents / 100),
    }));
    const manualAssetsTotal = manualAssets.reduce(
      (s: number, a) => s + a.currentValueINR,
      0,
    );

    /* ── Net worth ── */
    const totalAssetsINR =
      mfTotalCurrent + stockTotalCurrent + manualAssetsTotal;
    const totalLiabilitiesINR = liabilities.reduce(
      (s: number, l) => s + Number(l.remainingBalanceInCents) / 100,
      0,
    );
    const totalPrincipalINR = liabilities.reduce(
      (s: number, l) => s + Number(l.totalPrincipalInCents) / 100,
      0,
    );
    const netWorthINR = totalAssetsINR - totalLiabilitiesINR;
    const totalInvestedINR = mfTotalInvested + stockTotalInvested;
    const totalPnlINR = mfTotalCurrent + stockTotalCurrent - totalInvestedINR;
    const totalPnlPct =
      totalInvestedINR > 0 ? (totalPnlINR / totalInvestedINR) * 100 : 0;
    const debtToAsset =
      totalAssetsINR > 0 ? (totalLiabilitiesINR / totalAssetsINR) * 100 : 0;
    const financialFreedomPct =
      totalPrincipalINR > 0
        ? Math.min(
            ((totalPrincipalINR - totalLiabilitiesINR) / totalPrincipalINR) *
              100,
            100,
          )
        : 100;

    /* ── Insurance ── */
    const insuranceDetail = insurancePolicies.map((p) => ({
      policyName: p.policyName,
      type: p.type,
      provider: p.provider,
      sumInsuredINR: Math.round(Number(p.sumInsured) / 100),
      premiumINR: Math.round(Number(p.premiumAmount) / 100),
      frequency: p.frequency,
      nextDueDateISO: p.nextDueDate,
    }));
    const totalCoverageINR = insuranceDetail.reduce(
      (s: number, p) => s + p.sumInsuredINR,
      0,
    );

    /* ── Goals ── */
    const goalsDetail = goals.map((g) => {
      const target = g.targetAmount ?? 0;
      const current = g.currentAmount ?? 0;
      return {
        name: g.name,
        targetAmountINR: target,
        currentAmountINR: current,
        progressPct: target > 0 ? Math.round((current / target) * 100) : 0,
        targetDate: g.targetDate ?? null,
        monthlyNeeded:
          g.targetDate && current < target
            ? Math.round(
                (target - current) /
                  Math.max(
                    Math.ceil(
                      (new Date(g.targetDate).getTime() - Date.now()) /
                        2_592_000_000,
                    ),
                    1,
                  ),
              )
            : 0,
      };
    });

    /* ── Spending trends ── */
    const spendingByCategory: Record<string, number> = {};
    for (const t of last3MoTxns.filter((t) => t.type === 'expense')) {
      spendingByCategory[t.category] =
        (spendingByCategory[t.category] ?? 0) + t.amount;
    }
    const topSpendingCategories = Object.entries(spendingByCategory)
      .sort(([, a], [, b]) => b - a)
      .slice(0, 5)
      .map(([cat, total]) => ({
        category: cat,
        totalLast3MonthsINR: Math.round(total),
        avgMonthlyINR: Math.round(total / 3),
      }));

    const recentTxns = allTxns.slice(0, 10).map((t) => ({
      date: t.date,
      type: t.type,
      merchant: t.merchant,
      category: t.category,
      amountINR: t.amount,
    }));

    const savingsRatePct =
      thisIncome > 0
        ? Math.round(((thisIncome - thisExpense) / thisIncome) * 100)
        : 0;

    const allHoldingsPnl = [...mfPortfolio, ...stockPortfolio].sort(
      (a, b) => b.pnlPct - a.pnlPct,
    );
    const bestPerformer = allHoldingsPnl[0];
    const worstPerformer = allHoldingsPnl[allHoldingsPnl.length - 1];

    return {
      currency: 'INR (Indian Rupees ₹)',
      snapshotDate: now.toISOString().split('T')[0],
      currentMonth: thisMonthPrefix,
      netWorth: {
        totalINR: Math.round(netWorthINR),
        formatted: fmtShort(netWorthINR),
        totalAssetsINR: Math.round(totalAssetsINR),
        totalLiabilitiesINR: Math.round(totalLiabilitiesINR),
        totalInvestedINR: Math.round(totalInvestedINR),
        totalPnlINR: Math.round(totalPnlINR),
        totalPnlPct: Math.round(totalPnlPct * 100) / 100,
        debtToAssetPct: Math.round(debtToAsset * 100) / 100,
        financialFreedomPct: Math.round(financialFreedomPct * 100) / 100,
      },
      thisMonthCashflow: {
        incomeINR: Math.round(thisIncome),
        expenseINR: Math.round(thisExpense),
        savedINR: Math.round(thisIncome - thisExpense),
        savingsRatePct,
        txnCount: thisMoTxns.length,
      },
      lastMonthCashflow: {
        incomeINR: Math.round(lastIncome),
        expenseINR: Math.round(lastExpense),
        savedINR: Math.round(lastIncome - lastExpense),
        savingsRatePct:
          lastIncome > 0
            ? Math.round(((lastIncome - lastExpense) / lastIncome) * 100)
            : 0,
      },
      budgets: budgetHealth,
      topSpendingCategories,
      recentTransactions: recentTxns,
      investments: {
        mutualFunds: {
          totalInvestedINR: mfTotalInvested,
          currentValueINR: mfTotalCurrent,
          pnlINR: Math.round(mfTotalCurrent - mfTotalInvested),
          holdingsCount: mfHoldings.length,
          holdings: mfPortfolio,
        },
        stocks: {
          totalInvestedINR: stockTotalInvested,
          currentValueINR: stockTotalCurrent,
          pnlINR: Math.round(stockTotalCurrent - stockTotalInvested),
          holdingsCount: stockHoldings.length,
          holdings: stockPortfolio,
        },
        manualAssets: { totalValueINR: manualAssetsTotal, items: manualAssets },
        bestPerformer: bestPerformer
          ? {
              name:
                (bestPerformer as any).schemeName ??
                (bestPerformer as any).companyName,
              pnlPct: bestPerformer.pnlPct,
            }
          : null,
        worstPerformer: worstPerformer
          ? {
              name:
                (worstPerformer as any).schemeName ??
                (worstPerformer as any).companyName,
              pnlPct: worstPerformer.pnlPct,
            }
          : null,
      },
      liabilities: liabilities.map((l) => ({
        name: l.loanName,
        category: l.category,
        totalPrincipalINR: Math.round(Number(l.totalPrincipalInCents) / 100),
        remainingINR: Math.round(Number(l.remainingBalanceInCents) / 100),
        interestRatePct: l.interestRate,
        emiINR: l.emiInCents ? Math.round(Number(l.emiInCents) / 100) : null,
        repaidPct:
          Number(l.totalPrincipalInCents) > 0
            ? Math.round(
                ((Number(l.totalPrincipalInCents) -
                  Number(l.remainingBalanceInCents)) /
                  Number(l.totalPrincipalInCents)) *
                  100,
              )
            : 0,
      })),
      insurance: {
        totalCoverageINR,
        policiesCount: insurancePolicies.length,
        policies: insuranceDetail,
      },
      goals: goalsDetail,
    };
  }
}
