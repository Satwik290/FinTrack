import type { WealthSummary } from '../../hooks/usewealth.ts';

/** Life cover only (spec §8.3). Never use the server's hlvMetrics.gap: it subtracts every policy type. */
export function lifeCover(s: Pick<WealthSummary, 'insurancePolicies' | 'hlvMetrics'>): { have: number; need: number; gap: number } | null {
  const life = (s.insurancePolicies ?? []).filter((p) => p.type === 'TERM_LIFE' && p.isActive);
  if (!life.length) return null;
  const have = life.reduce((t, p) => t + p.sumInsured, 0);
  const need = s.hlvMetrics?.requiredCoverage ?? 0;
  return { have, need, gap: Math.max(0, need - have) };
}
