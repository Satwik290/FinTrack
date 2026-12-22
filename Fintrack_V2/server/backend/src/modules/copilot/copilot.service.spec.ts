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

describe('CopilotService privacy', () => {
  it('sensitive profile data never reaches the model prompt', async () => {
    const sensitive: HealthReport = {
      ...report,
      pillars: [
        { id: 'debt', name: 'Debt and credit', advisor: 'CA', status: 'good', headline: 'No loans, nothing to pay down',
          metrics: [{ label: 'Credit score', value: '812' }, { label: 'Target equity', value: '64%' }] },
        { id: 'habits', name: 'Habits and hygiene', advisor: 'CA', status: 'watch', headline: 'A few habits to tidy',
          metrics: [{ label: 'Key papers noted', value: '1 of 3' }], note: 'Note where your will papers are kept: locker 4.' },
      ],
    };
    let seen = '';
    const svc = new CopilotService(prisma, config('k'), { getReport: async () => sensitive } as never);
    (svc as any).genAI = {
      getGenerativeModel: () => ({ generateContent: async (p: string) => { seen = p; return { response: { text: () => 'ok' } }; } }),
    };
    await svc.processQuery('u1', 'how am I doing');
    expect(seen).not.toContain('812');
    expect(seen).not.toContain('64%');
    expect(seen).not.toContain('locker 4');
    expect(seen).toContain('No loans, nothing to pay down'); // headlines still go through
  });
});
