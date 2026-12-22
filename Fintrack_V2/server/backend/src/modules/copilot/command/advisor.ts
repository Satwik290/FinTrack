import type { Facts, Rules } from '../../health/health.types';
import type { TaxRules } from '../../health/rules/tax/types';
import { advanceTaxPlan } from '../../health/maths/advance-tax';
import { estimateBusinessTax, TAX_PAYMENT } from '../../health/maths/business';
import { expenseRule } from '../../health/maths/expense-rules';
import { compareRegimes, deductionHeadroom, regimeTax, taxableFor } from '../../health/maths/regime';
import { targetEquity } from '../../health/derive/allocation';
import { parseAmount } from './parser';

/** Rule-based CA and CFA answers. Pure: facts and rules in, a card out. No model. */
export type AdvisorId = 'ca' | 'cfa';
export type Filing = 'salaried' | 'self' | 'business';
export interface Card {
  tag: string; big: string; sub: string;
  cols?: { h: string; v: string; s: string; best?: boolean }[];
  bar?: { n: number; l: string; tone: number }[];
  rows: { k: string; v: string }[];
  note: string;
}
export interface Answer { kind: 'answer'; advisor: AdvisorId; steps: string[]; card: Card }
export interface Retake { kind: 'retake'; reply: string }
export interface AskMore { kind: 'clarify'; missing: 'amount'; reply: string; advisor: AdvisorId }
export type AdviceResult = Answer | AskMore | Retake;

export interface TaxCtx {
  rules: TaxRules | null;
  gate?: 'region' | 'expired' | 'unreviewed';
  filing: Filing;
  facts: Facts;
  now: Date;
  currency: string;
  fillAmount?: number;
}

const SYM: Record<string, string> = { INR: '₹', USD: '$', EUR: '€', GBP: '£' };
export const money = (n: number, cur: string) =>
  `${SYM[cur] ?? cur + ' '}${Math.round(Number.isFinite(n) ? n : 0).toLocaleString(cur === 'INR' ? 'en-IN' : 'en-US')}`;
const FILING_LABEL: Record<Filing, string> = { salaried: 'salaried employee', self: 'self-employed', business: 'business owner' };
const disclaimer = (r: TaxRules) => `Illustrative figures from the FY ${r.fy} rules table. Confirm with your CA before filing. Nothing is filed or paid for you.`;
const GATE_TEXT = { region: 'Tax checks are not available for your region yet.', expired: 'Tax rules for this year are out of date, so I am not guessing.', unreviewed: 'Tax checks are being reviewed by a CA, so I am holding the numbers back for now.' };

export type Topic = 'regime' | 'advance' | 'expense' | 'portfolio';

/** Which advisor topic a sentence is about, or null for ordinary Q&A. */
export function adviceTopic(text: string): Topic | null {
  const t = text.toLowerCase();
  if (/portfolio|rebalanc|asset allocation|balanced|\bmy (holdings|investments)\b/.test(t)) return 'portfolio';
  if (/advance tax/.test(t)) return 'advance';
  if (/\b(claim|deduct\w*|write off|expense for the business)\b.*\b(business|office|laptop|computer|vehicle|software|rent|travel|phone|internet|furniture|training|course|marketing|ads?)\b|\bcan i claim\b/.test(t)) return 'expense';
  if (/regime|old or new|new or old|which is cheaper|save tax/.test(t)) return 'regime';
  return null;
}

export const isQuestion = (text: string) => /\?\s*$/.test(text) || /^\s*(is|are|do|does|can|should|which|how|what|old or new|new or old)\b/i.test(text);

/* ── CA: tax ───────────────────────────────────── */
export function taxAnswer(topic: Exclude<Topic, 'portfolio'>, text: string, c: TaxCtx): AdviceResult {
  const cur = c.currency;
  if (!c.rules) {
    return { kind: 'answer', advisor: 'ca', steps: ['Looked up the tax rules for your region'], card: { tag: 'Tax check', big: 'Not yet', sub: GATE_TEXT[c.gate ?? 'region'], rows: [], note: 'Your own numbers (budgets, spending, goals) are still available.' } };
  }
  const r = c.rules;
  const typed = parseAmount(text.toLowerCase()).amount;
  const amount = c.fillAmount ?? (typed && typed >= 50000 ? typed : undefined);
  const tp = c.facts.taxProfile;
  const profileStep = `Profile: ${FILING_LABEL[c.filing]}`;

  if (topic === 'regime') {
    const gross = amount ?? tp?.grossAnnualIncome ?? undefined;
    if (!gross) return { kind: 'clarify', missing: 'amount', advisor: 'ca', reply: 'What is your yearly gross salary? Type it, for example 14 lakh.' };
    const declared = (tp?.deductionsDeclared && typeof tp.deductionsDeclared === 'object' ? tp.deductionsDeclared : {}) as Record<string, number>;
    const cmp = compareRegimes(r, gross, declared);
    const used = deductionHeadroom(r, declared).reduce((s, d) => s + d.used, 0);
    const cheaper = cmp.best === 'new' ? 'New' : 'Old';
    return {
      kind: 'answer', advisor: 'ca',
      steps: [profileStep, `Read salary ${money(gross, cur)}`, 'Compared both regimes with your declared deductions'],
      card: {
        tag: 'Tax regime',
        big: cmp.saving > 0 ? `Save ${money(cmp.saving, cur)}` : 'No difference',
        sub: cmp.saving > 0 ? `${cheaper} regime is cheaper on ${money(gross, cur)} salary` : `Both regimes cost the same on ${money(gross, cur)}`,
        cols: [
          { h: 'Old regime', v: money(cmp.old, cur), s: used > 0 ? `with ${money(used, cur)} of deductions` : 'no deductions declared', best: cmp.best === 'old' && cmp.saving > 0 },
          { h: 'New regime', v: money(cmp.new, cur), s: 'no deductions needed', best: cmp.best === 'new' && cmp.saving > 0 },
        ],
        rows: [
          { k: 'Standard deduction (new)', v: money(r.regimes.new.standardDeduction, cur) },
          { k: 'Cess', v: `${Math.round(r.regimes.new.cess * 100)}% included` },
        ],
        note: disclaimer(r),
      },
    };
  }

  if (topic === 'advance') {
    const regime = tp?.regime === 'old' ? 'old' : 'new';
    const presumptive = !!tp?.presumptive;
    let est: number | null = null;
    if (amount) est = regimeTax(r.regimes[regime], taxableFor(regime, r, amount)).total;
    else {
      est = estimateBusinessTax(c.facts.txns, c.now, r, regime, presumptive ? tp?.presumptiveRate ?? null : null)?.tax ?? null;
      if (est == null && tp?.grossAnnualIncome) est = regimeTax(r.regimes[regime], taxableFor(regime, r, tp.grossAnnualIncome)).total;
    }
    if (est == null) return { kind: 'clarify', missing: 'amount', advisor: 'ca', reply: 'What profit do you expect from your work this year? Type it, for example 12 lakh.' };
    const fyStart = c.now.getMonth() >= 3 ? c.now.getFullYear() : c.now.getFullYear() - 1;
    const paid = c.facts.txns.filter((t) => t.type === 'expense' && TAX_PAYMENT.test(t.category) && t.date >= `${fyStart}-04-01`).reduce((s, t) => s + t.amount, 0);
    const plan = advanceTaxPlan(r, est, paid, c.now, presumptive);
    const rows = [{ k: 'Estimated tax for the year', v: money(est, cur) }, { k: 'Paid so far', v: money(paid, cur) }];
    const due = plan.overdue ? { label: 'Missed instalment', ...plan.overdue } : plan.next ? { label: 'Next instalment', ...plan.next } : null;
    if (due) rows.push({ k: `${due.label} (by ${due.due.split('-').reverse().join('/')})`, v: money(due.amount, cur) });
    return {
      kind: 'answer', advisor: 'ca',
      steps: [profileStep, `Estimated tax: ${money(est, cur)}`, 'Checked the advance tax calendar'],
      card: {
        tag: 'Advance tax',
        big: plan.applicable ? 'Yes, plan for it' : 'Not needed',
        sub: plan.applicable ? `Tax after TDS is above ${money(r.advanceTax.minimumLiability, cur)}` : `Estimated tax is below ${money(r.advanceTax.minimumLiability, cur)}`,
        rows,
        note: `${presumptive ? 'Presumptive schemes pay once, by the last instalment date. ' : ''}${disclaimer(r)}`,
      },
    };
  }

  // expense
  const rule = expenseRule(text, r);
  if (!rule) return { kind: 'answer', advisor: 'ca', steps: [profileStep, 'Looked up the expense rules'], card: { tag: 'Expense check', big: 'Ask your CA', sub: 'I do not have a rule for this item', rows: [], note: disclaimer(r) } };
  const rows: Card['rows'] = [];
  if (rule.rate != null) {
    rows.push({ k: 'Depreciation rate', v: `${Math.round(rule.rate * 100)}% a year` });
    if (amount ?? parseAmount(text.toLowerCase()).amount) rows.push({ k: 'Year one at the full rate', v: money((amount ?? parseAmount(text.toLowerCase()).amount!) * rule.rate, cur) });
  }
  return {
    kind: 'answer', advisor: 'ca',
    steps: [profileStep, `Item: ${rule.item.toLowerCase()}`, 'Looked up the asset rule'],
    card: { tag: 'Expense check', big: rule.item, sub: rule.treatment, rows, note: `${rule.note} ${disclaimer(r)}` },
  };
}

/* ── CFA: portfolio ────────────────────────────── */
export function portfolioAnswer(f: Facts, rules: Rules, currency: string): AdviceResult {
  const h = f.holdings.filter((x) => x.type !== 'manual');
  const total = h.reduce((s, x) => s + x.value, 0);
  if (!h.length || total <= 0) return { kind: 'answer', advisor: 'cfa', steps: ['Looked for your holdings'], card: { tag: 'Portfolio check', big: 'No holdings yet', sub: 'Add a stock or fund on the Wealth page and ask again', rows: [], note: 'Rule-based allocation check against your age and risk profile.' } };
  const share = (cls: string) => (h.filter((x) => (x.assetClass ?? 'other') === cls).reduce((s, x) => s + x.value, 0) / total) * 100;
  const eq = share('equity'), debt = share('debt'), other = share('other');
  const target = targetEquity(f.age, f.profile?.riskProfile ?? null, rules);
  const rows: Card['rows'] = [{ k: 'Holdings counted', v: String(h.length) }];
  let sub = 'Add your birth year and risk profile to get a target';
  if (target != null) {
    const drift = Math.round(eq - target);
    sub = `Your age and risk profile suggest about ${Math.round(target)}%`;
    rows.push({ k: 'Drift from target', v: `${drift > 0 ? '+' : ''}${drift} points` });
    rows.push({ k: 'Suggestion', v: drift > rules.driftWatch ? 'Direct new SIPs to debt' : drift < -rules.driftWatch ? 'Direct new SIPs to equity' : 'Mix is close to target' });
    if (drift > rules.driftWatch) rows.push({ k: 'Sell anything?', v: 'Not needed: new money first' });
  }
  const bar = [{ n: eq, l: `Equity ${Math.round(eq)}%`, tone: 0 }, { n: debt, l: `Debt ${Math.round(debt)}%`, tone: 1 }, { n: other, l: `Other ${Math.round(other)}%`, tone: 2 }].filter((b) => b.n > 0.5);
  return {
    kind: 'answer', advisor: 'cfa',
    steps: [`Read your ${h.length} holdings`, 'Grouped by asset type', target != null ? 'Compared with your target mix' : 'No target yet: age or risk profile missing'],
    card: { tag: 'Portfolio check', big: `${Math.round(eq)}% equity`, sub, bar, rows, note: `Worth about ${money(total, currency)}. Rule-based check, not a recommendation to buy or sell a specific security.` },
  };
}
