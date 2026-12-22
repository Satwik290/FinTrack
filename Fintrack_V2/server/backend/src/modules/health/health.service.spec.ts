import { HealthService, buildReport } from './health.service';
import type { Pillar, Status } from './health.types';

const pillar = (id: Pillar['id'], status: Status): Pillar => ({
  id,
  name: id,
  advisor: 'CA',
  status,
  headline: 'h',
  metrics: [],
});

const fakePrisma = (insuranceRows: unknown[] = []) => {
  const none = { findMany: jest.fn().mockResolvedValue([]) };
  return {
    transaction: none,
    budget: none,
    goal: none,
    asset: none,
    liability: none,
    stockHolding: none,
    mutualFundHolding: none,
    insurance: { findMany: jest.fn().mockResolvedValue(insuranceRows) },
    userProfile: { findUnique: jest.fn().mockResolvedValue(null) },
    creditScoreEntry: none,
    documentNote: none,
    taxProfile: { findUnique: jest.fn().mockResolvedValue(null) },
    retirementAccount: none,
    estateItem: none,
    netWorthSnapshot: { findFirst: jest.fn().mockResolvedValue(null) },
  } as never;
};

describe('buildReport', () => {
  it('score is the mean of non-nodata pillar points', () => {
    const r = buildReport(
      [pillar('cashflow', 'good'), pillar('liquidity', 'good'), pillar('debt', 'act'), pillar('investing', 'nodata')],
      'IN',
    );
    expect(r.score).toBe(Math.round((100 + 100 + 25) / 3));
  });

  it('covered counts pillars that have data', () => {
    const r = buildReport([pillar('cashflow', 'watch'), pillar('debt', 'nodata'), pillar('insurance', 'act')], 'IN');
    expect(r.covered).toBe(2);
    expect(r.total).toBe(7);
  });

  it('covered counts habits when it has data', () => {
    const r = buildReport([pillar('habits', 'good'), pillar('debt', 'nodata')], 'IN');
    expect(r.covered).toBe(1);
  });

  it('watch scores 60', () => {
    expect(buildReport([pillar('cashflow', 'watch')], 'IN').score).toBe(60);
  });
});

describe('HealthService.getReport', () => {
  it('empty account returns seven nodata, score null, covered 0', async () => {
    const r = await new HealthService(fakePrisma()).getReport('u1', new Date(2026, 11, 22));
    expect(r.pillars).toHaveLength(7);
    expect(r.pillars.every((p) => p.status === 'nodata')).toBe(true);
    expect(r.score).toBeNull();
    expect(r.covered).toBe(0);
  });

  it('is JSON-serialisable even with bigint insurance rows', async () => {
    const rows = [
      {
        type: 'HEALTH',
        sumInsured: 50_000_000n,
        premiumAmount: 1_000_000n,
        frequency: 'Yearly',
        nextDueDate: new Date(2027, 5, 1),
        isActive: true,
      },
    ];
    const r = await new HealthService(fakePrisma(rows)).getReport('u1', new Date(2026, 11, 22));
    expect(() => JSON.stringify(r)).not.toThrow();
  });
});
