import type { GainClass, TaxRules } from '../rules/tax/types';

const DAY = 86400000;
export interface GainHolding { cost: number; value: number; cls: GainClass; acquiredAt: Date | null }
export interface GainResult { gain: number; tax: number; exemptionApplied: number; term: 'short' | 'long' | 'unknown' }

export function holdingPeriod(acquiredAt: Date | null, cls: GainClass, today: Date, rules: TaxRules) {
  if (!acquiredAt) return { known: false, days: 0, isLongTerm: false, daysToLongTerm: 0 };
  const days = Math.max(0, Math.floor((today.getTime() - acquiredAt.getTime()) / DAY));
  const need = rules.capitalGains[cls].longTermAfterDays;
  return { known: true, days, isLongTerm: days > need, daysToLongTerm: Math.max(0, need + 1 - days) };
}

/** `exemptionLeft` is what remains of the class's annual exemption; pass it in so a portfolio uses it once. */
export function indicativeGainTax(
  rules: TaxRules,
  h: GainHolding,
  today: Date,
  exemptionLeft = rules.capitalGains[h.cls].annualExemption,
): GainResult {
  const gain = (h.value || 0) - (h.cost || 0);
  const p = holdingPeriod(h.acquiredAt, h.cls, today, rules);
  const term = !p.known ? 'unknown' : p.isLongTerm ? 'long' : 'short';
  if (gain <= 0) return { gain, tax: 0, exemptionApplied: 0, term };
  const c = rules.capitalGains[h.cls];
  // Unknown purchase date: use the short rate, the cautious (higher) estimate for equity.
  const long = term === 'long';
  const exemptionApplied = long ? Math.min(gain, Math.max(0, exemptionLeft)) : 0;
  const tax = (gain - exemptionApplied) * (long ? c.longRate : c.shortRate);
  return { gain, tax, exemptionApplied, term };
}

export function portfolioGainTax(rules: TaxRules, holdings: GainHolding[], today: Date) {
  const left: Record<string, number> = {};
  const items: GainResult[] = [];
  let total = 0;
  for (const h of holdings) {
    // Listed equity and equity funds share one exemption.
    const key = h.cls === 'equityFund' ? 'listedEquity' : h.cls;
    left[key] ??= rules.capitalGains[key].annualExemption;
    const r = indicativeGainTax(rules, h, today, left[key]);
    left[key] -= r.exemptionApplied;
    total += r.tax;
    items.push(r);
  }
  return { total, items };
}
