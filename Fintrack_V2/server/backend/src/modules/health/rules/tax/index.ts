import type { RulesResult, TaxRules } from './types';

export const TAX_TABLES: TaxRules[] = [];

export function getTaxRules(region: string, on: Date, tables: TaxRules[] = TAX_TABLES): RulesResult {
  const mine = tables.filter((t) => t.region === region);
  if (!mine.length) return { reason: 'region' };
  const day = on.toISOString().slice(0, 10);
  const hit = mine.find((t) => t.validFrom <= day && day <= t.validTo);
  if (!hit) return { reason: 'expired' };
  return hit.reviewed ? { rules: hit } : { reason: 'unreviewed' };
}
