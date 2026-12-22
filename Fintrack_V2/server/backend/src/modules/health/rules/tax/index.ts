import type { RulesResult, TaxRules } from './types';
import { IN_FY2026_27 } from './IN-FY2026-27';

export const TAX_TABLES: TaxRules[] = [IN_FY2026_27];

export function getTaxRules(region: string, on: Date, tables: TaxRules[] = TAX_TABLES): RulesResult {
  const mine = tables.filter((t) => t.region === region);
  if (!mine.length) return { reason: 'region' };
  const day = on.toISOString().slice(0, 10);
  const hit = mine.find((t) => t.validFrom <= day && day <= t.validTo);
  if (!hit) return { reason: 'expired' };
  return hit.reviewed ? { rules: hit } : { reason: 'unreviewed' };
}
