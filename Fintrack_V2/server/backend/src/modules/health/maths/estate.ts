import type { TaxRules } from '../rules/tax/types';

export function estateScore(
  items: { kind: string; hasNominee: boolean; lastReviewed: Date | null }[],
  now: Date,
  rules: TaxRules['estate'],
): { total: number; withNominee: number; hasWill: boolean; stale: number; pct: number } {
  const accounts = items.filter((i) => i.kind !== 'will');
  const cutoff = new Date(now);
  cutoff.setMonth(cutoff.getMonth() - rules.reviewMonths);
  const withNominee = accounts.filter((i) => i.hasNominee).length;
  return {
    total: accounts.length,
    withNominee,
    hasWill: items.some((i) => i.kind === 'will'),
    stale: items.filter((i) => !i.lastReviewed || i.lastReviewed < cutoff).length,
    pct: accounts.length ? Math.round((withNominee / accounts.length) * 100) : 0,
  };
}
