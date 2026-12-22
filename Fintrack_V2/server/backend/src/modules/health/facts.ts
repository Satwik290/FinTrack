import type { Facts, RawData } from './health.types';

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

  const holdings: Facts['holdings'] = [
    ...raw.stocks.map((s) => ({ name: s.companyName, type: 'stock' as const, value: s.quantity * s.currentPrice })),
    ...raw.funds.map((f) => ({ name: f.schemeName, type: 'fund' as const, value: f.units * f.currentNAV })),
    ...raw.assets.map((a) => ({ name: a.name, type: 'manual' as const, value: a.currentValueInCents / 100 })),
  ];
  const sips = raw.funds.filter((f) => f.isSIP);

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
    liquid: raw.assets.filter((a) => a.type === 'Manual').reduce((s, a) => s + a.currentValueInCents / 100, 0),
    liabilities: raw.liabilities.map((l) => ({
      name: l.loanName,
      category: l.category,
      balance: l.remainingBalanceInCents / 100,
      emi: (l.emiInCents ?? 0) / 100,
      rate: l.interestRate,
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
  };
}
