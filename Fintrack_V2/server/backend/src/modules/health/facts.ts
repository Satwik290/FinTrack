import type { Facts, RawData } from './health.types';
import { getRules } from './rules';
import { passiveIncomeAverage, splitBuckets } from './derive/buckets';
import { detectSubscriptions } from './derive/subscriptions';
import { lifestyleGap } from './derive/lifestyle';

const monthKey = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;

const monthsBetween = (from: Date, to: Date) =>
  (to.getFullYear() - from.getFullYear()) * 12 + (to.getMonth() - from.getMonth());

/**
 * Normalise raw rows into one unit (major currency). This is the only place
 * cents are divided by 100 and the only place BigInt becomes number.
 *
 * Inclusion rule mirrors WealthService: every Asset row counts as a manual asset
 * (it is separate from StockHolding and MutualFundHolding, so no double count).
 * Liquid estimate = Asset rows of type 'Manual' only, until a liquidity flag exists.
 */
export function buildFacts(raw: RawData, now: Date, region: string): Facts {
  const curKey = monthKey(now);
  const byMonth = new Map<string, { income: number; expense: number }>();
  const byCatMonth = new Map<string, Record<string, number>>();

  for (const t of raw.transactions) {
    const key = t.date.slice(0, 7);
    const m = byMonth.get(key) ?? { income: 0, expense: 0 };
    if (t.type === 'income') m.income += t.amount;
    else {
      m.expense += t.amount;
      const c = byCatMonth.get(key) ?? {};
      c[t.category] = (c[t.category] ?? 0) + t.amount;
      byCatMonth.set(key, c);
    }
    byMonth.set(key, m);
  }

  const completedKeys = [...byMonth.keys()].filter((k) => k < curKey).sort().slice(-12);
  const completedMonths = completedKeys.length;
  const cur = byMonth.get(curKey) ?? { income: 0, expense: 0 };
  const thin = completedMonths < 2;

  const sum = (keys: string[], f: 'income' | 'expense') =>
    keys.reduce((s, k) => s + (byMonth.get(k)?.[f] ?? 0), 0);
  const avgIncome = completedMonths > 0 ? sum(completedKeys, 'income') / completedMonths : cur.income;
  const avgExpense = completedMonths > 0 ? sum(completedKeys, 'expense') / completedMonths : cur.expense;

  const prev3 = completedKeys.slice(-3);
  const categoryAvg3m: Record<string, number> = {};
  for (const k of prev3) {
    for (const [c, v] of Object.entries(byCatMonth.get(k) ?? {})) {
      categoryAvg3m[c] = (categoryAvg3m[c] ?? 0) + v / prev3.length;
    }
  }

  const fundClass = (c = ''): 'equity' | 'debt' | 'other' => {
    const l = c.toLowerCase();
    return l.includes('equity') ? 'equity' : l.includes('debt') || l.includes('liquid') ? 'debt' : 'other';
  };
  // Per asset: an explicit flag wins; an unflagged asset follows A's rule (Manual = cash).
  const isCash = (a: RawData['assets'][number]) => a.isLiquid ?? a.type === 'Manual';
  const holdings: Facts['holdings'] = [
    ...raw.stocks.map((s) => ({
      name: s.companyName, type: 'stock' as const, value: s.quantity * s.currentPrice, assetClass: 'equity' as const,
      acquiredAt: s.createdAt ?? null, cost: s.quantity * (s.avgBuyPrice ?? s.currentPrice),
      listed: !s.exchange || ['NSE', 'BSE'].includes(s.exchange.toUpperCase()),
    })),
    ...raw.funds.map((f) => ({
      name: f.schemeName, type: 'fund' as const, value: f.units * f.currentNAV, assetClass: fundClass(f.category),
      acquiredAt: f.investedAt ? new Date(f.investedAt) : (f.createdAt ?? null), cost: f.units * (f.avgNAV ?? f.currentNAV),
    })),
    ...raw.assets
      .filter((a) => a.isLiquid !== true)
      .map((a) => ({ name: a.name, type: 'manual' as const, value: a.currentValueInCents / 100, assetClass: 'other' as const })),
  ];
  const age = raw.profile?.birthYear != null && raw.profile.birthYear <= now.getFullYear() ? now.getFullYear() - raw.profile.birthYear : null;
  const limited = raw.liabilities.filter((l) => (l.creditLimitInCents ?? 0) > 0);
  const limitSum = limited.reduce((s, l) => s + (l.creditLimitInCents ?? 0), 0);
  const latestScore = [...(raw.creditScores ?? [])].sort((a, b) => +b.recordedAt - +a.recordedAt)[0];
  const sips = raw.funds.filter((f) => f.isSIP);
  const keys = completedKeys.length > 0 ? completedKeys : [curKey];
  const buckets = splitBuckets(raw.transactions, keys);

  return {
    now,
    region,
    completedMonths,
    thin,
    avgIncome,
    avgExpense,
    currentMonth: {
      key: curKey,
      income: cur.income,
      expense: cur.expense,
      byCategory: byCatMonth.get(curKey) ?? {},
    },
    categoryAvg3m,
    budgets: raw.budgets.map((b) => ({
      category: b.category,
      monthlyLimit: b.period === 'yearly' ? b.limit / 12 : b.limit,
    })),
    goals: raw.goals.map((g) => ({
      name: g.name,
      targetAmount: g.targetAmount,
      currentAmount: g.currentAmount,
      monthsLeft: g.targetDate ? Math.max(0, monthsBetween(now, g.targetDate)) : null,
    })),
    liquid: raw.assets.filter(isCash).reduce((s, a) => s + a.currentValueInCents / 100, 0),
    liabilities: raw.liabilities.map((l) => ({
      name: l.loanName,
      category: l.category,
      balance: l.remainingBalanceInCents / 100,
      emi: (l.emiInCents ?? 0) / 100,
      rate: l.interestRate,
      limit: l.creditLimitInCents ? l.creditLimitInCents / 100 : null,
    })),
    holdings,
    sipCount: sips.length,
    sipMonthly: sips.reduce((s, f) => s + (f.sipAmount ?? 0), 0),
    insurance: raw.insurance
      .filter((i) => i.isActive)
      .map((i) => ({
        type: i.type,
        sumInsured: Number(i.sumInsured) / 100,
        premium: Number(i.premiumAmount) / 100,
        nextDueDate: i.nextDueDate,
      })),
    profile: raw.profile ?? null,
    age,
    creditScore: latestScore ? { latest: latestScore.score, bureau: latestScore.bureau } : null,
    cardUtilisation: limitSum > 0 ? limited.reduce((s, l) => s + l.remainingBalanceInCents, 0) / limitSum : null,
    documentKinds: [...new Set((raw.documentNotes ?? []).map((d) => d.kind))],
    snapshotAgeDays: raw.snapshotAt ? Math.floor((now.getTime() - raw.snapshotAt.getTime()) / 86_400_000) : null,
    needsExpense: buckets.need,
    buckets,
    passiveIncomeAvg: passiveIncomeAverage(raw.transactions, keys),
    subscriptions: detectSubscriptions(raw.transactions, now, getRules(region)),
    lifestyleGap: lifestyleGap(raw.transactions, completedKeys),
    taxProfile: raw.taxProfile ?? null,
    retirementAccounts: (raw.retirementAccounts ?? []).map((a) => ({ type: a.type, balance: a.balance, monthlyContribution: a.monthlyContribution ?? 0 })),
    estateItems: raw.estateItems ?? [],
    retirementAge: raw.profile?.retirementAge ?? null,
    annualExpense: avgExpense * 12,
    monthlySaving: Math.max(0, avgIncome - avgExpense),
    txns: raw.transactions.map((t) => ({ type: t.type, amount: t.amount, date: t.date, category: t.category })),
  };
}
