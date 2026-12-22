import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { buildFacts } from './facts';
import { loadRaw } from './facts.loader';
import { getRules } from './rules';
import type { HealthReport, Pillar, RawData, Status } from './health.types';
import { checkCashflow } from './pillars/cashflow';
import { checkLiquidity } from './pillars/liquidity';
import { checkDebt } from './pillars/debt';
import { checkInvesting } from './pillars/investing';
import { checkInsurance } from './pillars/insurance';
import { checkHabits } from './pillars/habits';
import { checkTaxRetirementEstate } from './pillars/tax-retirement-estate';

const POINTS: Record<Exclude<Status, 'nodata'>, number> = { good: 100, watch: 60, act: 25 };

/** Equal weights; pillars without data are left out and the caller shows how many were covered. */
export function buildReport(pillars: Pillar[], region: string): HealthReport {
  const scored = pillars.filter((p) => p.status !== 'nodata');
  const score =
    scored.length === 0
      ? null
      : Math.round(scored.reduce((s, p) => s + POINTS[p.status as Exclude<Status, 'nodata'>], 0) / scored.length);
  return { score, covered: scored.length, total: 7, region, pillars };
}

// Only the money tables decide emptiness; profile, scores and notes alone are not money data.
const MONEY_TABLES = ['transactions', 'budgets', 'goals', 'assets', 'liabilities', 'stocks', 'funds', 'insurance'] as const;
const isEmptyAccount = (raw: RawData): boolean => MONEY_TABLES.every((k) => raw[k].length === 0);

/** A brand-new account gets an honest "nothing to check" instead of verdicts on absence. */
const asNoData = (p: Pillar): Pillar => ({
  id: p.id,
  name: p.name,
  advisor: p.advisor,
  status: 'nodata',
  headline: 'Nothing to check yet',
  metrics: [],
  dataNeeded: p.dataNeeded ?? ['Add a few transactions, investments, loans or policies'],
});

@Injectable()
export class HealthService {
  constructor(private readonly prisma: PrismaService) {}

  async getReport(userId: string, now: Date = new Date()): Promise<HealthReport> {
    const raw = await loadRaw(this.prisma, userId, now);
    const region = raw.profile?.region ?? 'IN';
    const facts = buildFacts(raw, now, region);
    const rules = getRules(region);
    const pillars = [
      checkCashflow(facts, rules),
      checkLiquidity(facts, rules),
      checkDebt(facts, rules),
      checkInvesting(facts, rules),
      checkInsurance(facts, rules),
      checkTaxRetirementEstate(facts, rules),
      checkHabits(facts, rules),
    ];
    return buildReport(isEmptyAccount(raw) ? pillars.map(asNoData) : pillars, region);
  }
}
