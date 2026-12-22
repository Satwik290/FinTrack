import { CopilotService } from './copilot.service';
import type { HealthReport } from '../health/health.types';

const report: HealthReport = {
  score: 60,
  covered: 1,
  total: 6,
  region: 'IN',
  pillars: [
    {
      id: 'liquidity',
      name: 'Saving and liquidity',
      advisor: 'CFA',
      status: 'watch',
      headline: 'About 4 months of expenses covered',
      metrics: [],
      next: { label: 'Build your emergency fund', kind: 'open', target: '/goals' },
    },
  ],
};

// Every Prisma model answers findMany with no rows, so the snapshot builds on an empty account.
const prisma = new Proxy({}, { get: () => ({ findMany: async () => [], findFirst: async () => null }) }) as never;
const health = { getReport: async () => report } as never;
const config = (key?: string) => ({ get: () => key }) as never;

describe('CopilotService without a model key', () => {
  it('answers a covered question from Money Health instead of failing', async () => {
    const svc = new CopilotService(prisma, config(undefined), health);
    const out = await svc.processQuery('u1', 'how many months of emergency fund do I have');
    expect(out).toContain('About 4 months of expenses covered');
  });

  it('keeps a plain message for a question Money Health cannot answer', async () => {
    const svc = new CopilotService(prisma, config(undefined), health);
    const out = await svc.processQuery('u1', 'what is the capital of France');
    expect(out).not.toMatch(/GEMINI_API_KEY/);
    expect(out.length).toBeGreaterThan(10);
  });

  it('greeting comes from the report with no model call', async () => {
    const svc = new CopilotService(prisma, config(undefined), health);
    expect(await svc.greeting('u1')).toContain('About 4 months of expenses covered');
  });
});
