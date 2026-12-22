type Obj = Record<string, unknown>;
const without = (o: Obj, ...keys: string[]): Obj => Object.fromEntries(Object.entries(o).filter(([k]) => !keys.includes(k)));
const list = (v: unknown): Obj[] => (Array.isArray(v) ? (v as Obj[]) : []);
const group = (g: unknown): Obj => {
  const o = (g ?? {}) as Obj;
  return { ...o, holdings: list(o.holdings).map((h) => without(h, 'schemeName', 'companyName', 'ticker')) };
};

/** What a third-party model may see: totals, ratios and categories. No names of merchants, funds, companies,
 *  lenders, insurers or goals, and no dates of individual transactions or due dates. */
export function minimise(s: Obj): Obj {
  const inv = (s.investments ?? {}) as Obj;
  const insurance = (s.insurance ?? {}) as Obj;
  return {
    ...without(s, 'recentTransactions'),
    investments: {
      mutualFunds: group(inv.mutualFunds),
      stocks: group(inv.stocks),
      manualAssets: { totalValueINR: ((inv.manualAssets ?? {}) as Obj).totalValueINR },
      bestPerformer: inv.bestPerformer ? { pnlPct: (inv.bestPerformer as Obj).pnlPct } : null,
      worstPerformer: inv.worstPerformer ? { pnlPct: (inv.worstPerformer as Obj).pnlPct } : null,
    },
    liabilities: list(s.liabilities).map((l) => without(l, 'name')),
    insurance: { ...without(insurance, 'policies'), policies: list(insurance.policies).map((p) => without(p, 'policyName', 'provider', 'nextDueDateISO')) },
    goals: list(s.goals).map((g, i) => ({ label: `Goal ${i + 1}`, ...without(g, 'name') })),
  };
}
