import type { Facts, Metric, Pillar, Rules, Section, Status } from '../health.types';
import { getTaxRules } from '../rules/tax';
import type { GainClass, TaxRules } from '../rules/tax/types';
import { advanceTaxPlan } from '../maths/advance-tax';
import { estimateBusinessTax, TAX_PAYMENT } from '../maths/business';
import { portfolioGainTax } from '../maths/capital-gains';
import { estateScore } from '../maths/estate';
import { compareRegimes, deductionHeadroom } from '../maths/regime';
import { retirementPlan } from '../maths/retirement';
import { fmt, pct } from './format';

const BASE = { id: 'tax-retirement-estate' as const, name: 'Tax, retirement and estate', advisor: 'CA' as const };
const gate = (headline: string, dataNeeded?: string[], next?: Pillar['next']): Pillar => ({
  ...BASE, status: 'nodata', headline, metrics: [], dataNeeded, next,
});
const SETTINGS = (tab: string, label: string) => ({ label, kind: 'open' as const, target: `/settings?tab=${tab}` });
const estimate = (fy: string) => `Estimate for FY ${fy}, confirm with your CA before filing.`;
const RANK: Record<Status, number> = { nodata: 0, good: 1, watch: 2, act: 3 };

const toClass = (h: Facts['holdings'][number]): GainClass | null =>
  h.type === 'stock' ? 'listedEquity' : h.type === 'fund' ? (h.assetClass === 'equity' ? 'equityFund' : h.assetClass === 'debt' ? 'debtFund' : 'other') : null;

function taxSection(f: Facts, rules: TaxRules, now: Date): Section {
  const tp = f.taxProfile;
  const base = { id: 'tax' as const, title: 'Tax' };
  const note = estimate(rules.fy);
  const metrics: Metric[] = [];
  const gains = portfolioGainTax(
    rules,
    f.holdings.flatMap((h) => {
      const cls = toClass(h);
      return cls && h.listed !== false && h.cost != null ? [{ cost: h.cost, value: h.value, cls, acquiredAt: h.acquiredAt ?? null }] : [];
    }),
    now,
  );
  if (gains.items.length > 0) metrics.push({ label: 'Tax if you sold everything today', value: fmt(gains.total) });

  if (f.profile?.incomeType === 'salaried') {
    const gross = tp?.grossAnnualIncome ?? 0;
    const declared = (tp?.deductionsDeclared ?? {}) as Record<string, number>;
    const c = compareRegimes(rules, gross, declared);
    metrics.push({ label: 'Old regime', value: fmt(c.old) }, { label: 'New regime', value: fmt(c.new) });
    for (const h of deductionHeadroom(rules, declared).filter((x) => x.left > 0).slice(0, 2)) {
      metrics.push({ label: `${h.section} room left`, value: fmt(h.left) });
    }
    const mine = tp?.regime === 'old' || tp?.regime === 'new' ? tp.regime : null;
    if (!mine) {
      return { ...base, status: 'watch', headline: `Choose a regime: the ${c.best} regime costs ${fmt(c.saving)} less`, metrics, note, next: SETTINGS('tax', 'Record your regime') };
    }
    const mineTax = c[mine];
    if (mine !== c.best && c.saving > mineTax * 0.1) {
      return { ...base, status: 'act', headline: `The ${c.best} regime would save about ${fmt(c.saving)}`, metrics, note, next: SETTINGS('tax', 'Review your regime') };
    }
    if (mine !== c.best) return { ...base, status: 'watch', headline: `The ${c.best} regime is slightly cheaper (about ${fmt(c.saving)})`, metrics, note, next: SETTINGS('tax', 'Review your regime') };
    return { ...base, status: 'good', headline: `Your ${mine} regime is the cheaper one`, metrics, note };
  }

  // self-employed and business
  const presumptive = !!tp?.presumptive;
  const regime = tp?.regime === 'old' ? 'old' : 'new';
  const est = estimateBusinessTax(f.txns, now, rules, regime, presumptive ? tp?.presumptiveRate ?? null : null);
  if (!est) {
    return { ...base, status: 'nodata', headline: 'Needs about three months of income and expenses', metrics, dataNeeded: ['Three months of income and expense transactions'], next: { label: 'Add transactions', kind: 'open', target: '/transactions' } };
  }
  const fyStart = now.getUTCMonth() >= 3 ? now.getUTCFullYear() : now.getUTCFullYear() - 1;
  const paid = f.txns
    .filter((t) => t.type === 'expense' && TAX_PAYMENT.test(t.category) && t.date >= `${fyStart}-04-01`)
    .reduce((s, t) => s + t.amount, 0);
  const plan = advanceTaxPlan(rules, est.tax, paid, now, presumptive);
  metrics.push({ label: 'Yearly profit (estimate)', value: fmt(est.annualProfit) }, { label: 'Tax (estimate)', value: fmt(est.tax) });
  if (plan.overdue) {
    // We only see payments recorded under a tax category; with none recorded, say "may be", not "is".
    return paid > 0
      ? { ...base, status: 'act', headline: `An advance-tax instalment is overdue: about ${fmt(plan.overdue.amount)}`, metrics, note, next: SETTINGS('tax', 'Review your tax details') }
      : { ...base, status: 'watch', headline: `An advance-tax instalment may be overdue: about ${fmt(plan.overdue.amount)}, unless you have already paid it`, metrics, note: `${note} Record tax payments under a category named "Advance tax" so this check can see them.` };
  }
  if (plan.next) metrics.push({ label: `Next instalment (${plan.next.due})`, value: fmt(plan.next.amount) });
  return { ...base, status: plan.applicable ? 'watch' : 'good', headline: plan.applicable ? 'Advance tax applies: stay ahead of each date' : 'No advance tax due at this level', metrics, note };
}

function retirementSection(f: Facts, rules: TaxRules): Section {
  const base = { id: 'retirement' as const, title: 'Retirement' };
  const plan = retirementPlan(
    {
      age: f.age,
      retireAge: f.retirementAge,
      annualExpense: f.annualExpense,
      currentCorpus: f.retirementAccounts.reduce((s, a) => s + a.balance, 0),
      monthlySaving: f.monthlySaving + f.retirementAccounts.reduce((s, a) => s + a.monthlyContribution, 0),
    },
    rules.retirement,
  );
  if (!plan) {
    const needed = [
      ...(f.age == null ? ['Your birth year'] : []),
      ...(!(f.annualExpense > 0) ? ['A few months of expenses'] : []),
    ];
    return { ...base, status: 'nodata', headline: 'Needs your age and your spending', metrics: [], dataNeeded: needed, next: SETTINGS('retirement', 'Add your details') };
  }
  const status: Status = plan.paceRatio >= 1 ? 'good' : plan.paceRatio >= 0.5 ? 'watch' : 'act';
  return {
    ...base,
    status,
    headline: status === 'good' ? 'You are on track for retirement' : `You are at ${pct(plan.paceRatio)} of the pace you need`,
    metrics: [
      { label: 'Years left', value: String(plan.yearsLeft) },
      { label: 'Target', value: fmt(plan.targetCorpus) },
      { label: 'Projected', value: fmt(plan.projectedCorpus) },
      ...(plan.monthlyGap > 0 ? [{ label: 'Extra saving a month', value: fmt(plan.monthlyGap) }] : []),
    ],
    note: `${estimate(rules.fy)} Assumes ${pct(rules.retirement.returnRate)} return and ${pct(rules.retirement.inflation)} inflation.`,
    next: status === 'good' ? undefined : SETTINGS('retirement', 'Add retirement accounts'),
  };
}

function estateSection(f: Facts, rules: TaxRules, now: Date): Section {
  const base = { id: 'estate' as const, title: 'Estate' };
  if (f.estateItems.length === 0) {
    return { ...base, status: 'nodata', headline: 'No accounts or will recorded yet', metrics: [], dataNeeded: ['Your accounts and whether each has a nominee', 'Whether you have a will'], next: SETTINGS('estate', 'Add your details') };
  }
  const e = estateScore(f.estateItems, now, rules.estate);
  const status: Status = e.hasWill && e.total === e.withNominee && e.stale === 0 ? 'good' : !e.hasWill && e.pct < 50 ? 'act' : 'watch';
  return {
    ...base,
    status,
    headline: status === 'good' ? 'Nominees, will and reviews are in order' : !e.hasWill ? 'No will recorded' : (e.total - e.withNominee) === 1 ? '1 account has no nominee' : `${e.total - e.withNominee} accounts have no nominee`,
    metrics: [
      { label: 'Accounts with a nominee', value: `${e.withNominee} of ${e.total}` },
      { label: 'Will', value: e.hasWill ? 'Recorded' : 'Not recorded' },
      { label: 'Not reviewed in ' + rules.estate.reviewMonths + ' months', value: String(e.stale) },
    ],
    note: 'Laws on wills and nominees differ by person and asset, confirm with your CA or a lawyer.',
    next: status === 'good' ? undefined : SETTINGS('estate', 'Update your checklist'),
  };
}

export function checkTaxRetirementEstate(f: Facts, _r: Rules, now: Date = f.now, tables?: TaxRules[]): Pillar {
  if (f.region !== 'IN') return gate('Tax checks are not available for your region yet');
  const got = getTaxRules(f.region, now, tables);
  if ('reason' in got) {
    if (got.reason === 'expired') return gate('Tax rules for this year are out of date');
    if (got.reason === 'unreviewed') return gate('Tax checks are being reviewed');
    return gate('Tax checks are not available for your region yet');
  }
  const rules = got.rules;
  const type = f.profile?.incomeType;
  const need = [
    ...(!type ? ['Income type (salaried, self-employed, business)'] : []),
    ...(type === 'salaried' && !(f.taxProfile?.grossAnnualIncome != null && f.taxProfile.grossAnnualIncome >= 0) ? ['Yearly gross income'] : []),
  ];
  if (need.length) return gate('Add a few details to unlock these checks', need, SETTINGS('tax', 'Add your details'));

  const sections = [taxSection(f, rules, now), retirementSection(f, rules), estateSection(f, rules, now)];
  const worst = sections.reduce((w, s) => (RANK[s.status] > RANK[w.status] ? s : w), sections[0]);
  return {
    ...BASE,
    status: worst.status,
    // Numberless on purpose: pillar headlines go to the copilot model. Figures stay in the sections.
    headline: worst.status === 'nodata' ? 'Add details to see your tax, retirement and estate checks' : `${worst.title}: ${worst.status === 'act' ? 'needs action' : worst.status === 'watch' ? 'worth a look' : 'in good shape'}`,
    metrics: [],
    note: estimate(rules.fy),
    next: worst.next,
    dataNeeded: worst.status === 'nodata' ? sections.flatMap((s) => s.dataNeeded ?? []) : undefined,
    sections,
  };
}
