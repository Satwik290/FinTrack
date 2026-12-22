import type { Facts, Rules } from '../health.types';

/** Equity share we would suggest: 100 − age, shifted by risk, clamped. Null without age or risk. */
export function targetEquity(age: number | null, risk: string | null, rules: Rules): number | null {
  if (age == null || !risk || !(risk in rules.riskAdjustment)) return null;
  const a = Math.min(100, Math.max(18, age));
  return Math.min(rules.equityMax, Math.max(rules.equityMin, 100 - a + rules.riskAdjustment[risk]));
}

/** Share of stocks and funds that is equity. Homes, cars and gold are not part of a market mix. */
export function equityShare(all: Facts['holdings']): number {
  const holdings = all.filter((h) => h.type !== 'manual');
  const total = holdings.reduce((s, h) => s + h.value, 0);
  return total > 0 ? (holdings.filter((h) => h.assetClass === 'equity').reduce((s, h) => s + h.value, 0) / total) * 100 : 0;
}

export const allocationDrift = (actual: number, target: number): number => actual - target;
